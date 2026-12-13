using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Services;

/// <summary>
/// Svakih 5 minuta:
///  1. automatski odjavljuje goste kojima je prošlo vrijeme odjave (11:00) - soba ide na čišćenje,
///  2. usklađuje status soba (Slobodna / Rezervisana) sa današnjim dolascima,
///  3. kreira dnevne notifikacije za dolaske i odlaske (bez duplikata).
/// </summary>
public class RoomStatusBackgroundService : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(5);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<RoomStatusBackgroundService> _logger;

    public RoomStatusBackgroundService(IServiceScopeFactory scopeFactory, ILogger<RoomStatusBackgroundService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("RoomStatusBackgroundService pokrenut");

        // Kratko sačekaj da se aplikacija pokrene
        await Task.Delay(TimeSpan.FromSeconds(10), stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<ReceptionHubDbContext>();
                var logService = scope.ServiceProvider.GetRequiredService<ILogService>();

                var odjavljeno = await AutomatskaOdjavaAsync(db, stoppingToken);
                var promijenjeneSobe = await UskladiSobeAsync(db, stoppingToken);
                await KreirajDnevneNotifikacijeAsync(db, stoppingToken);

                if (odjavljeno > 0 || promijenjeneSobe > 0)
                {
                    await logService.LogInfoAsync(
                        $"Automatsko ažuriranje: {odjavljeno} gostiju odjavljeno, {promijenjeneSobe} soba promijenilo status.",
                        "RoomStatusBackgroundService"
                    );
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Greška u RoomStatusBackgroundService");
            }

            await Task.Delay(Interval, stoppingToken);
        }
    }

    private static async Task<int> AutomatskaOdjavaAsync(ReceptionHubDbContext db, CancellationToken ct)
    {
        var sada = DateTime.UtcNow;
        var zaOdjavu = await db
            .Rezervacije.Include(r => r.Soba)
            .Where(r => r.Status == StatusRezervacije.Prijavljena && r.DatumOdlaska <= sada)
            .ToListAsync(ct);

        foreach (var rez in zaOdjavu)
        {
            rez.Status = StatusRezervacije.Odjavljena;
            rez.VrijemeAzuriranja = sada;
            if (rez.Soba != null && rez.Soba.Status != StatusSobe.Kvar)
            {
                rez.Soba.Status = StatusSobe.Ciscenje;
                rez.Soba.VrijemeAzuriranja = sada;
            }
        }

        if (zaOdjavu.Count > 0)
            await db.SaveChangesAsync(ct);
        return zaOdjavu.Count;
    }

    private static async Task<int> UskladiSobeAsync(ReceptionHubDbContext db, CancellationToken ct)
    {
        var sobe = await db
            .Sobe.Where(s => s.Status == StatusSobe.Slobodna || s.Status == StatusSobe.Rezervisana || s.Status == StatusSobe.Zauzeta)
            .ToListAsync(ct);

        var promijenjeno = 0;
        foreach (var soba in sobe)
        {
            var novi = await SobaStatusService.IzracunajStatusAsync(db, soba.IdSobe, soba.Status, ct);
            // Zauzetu sobu bez prijavljenog gosta ne vraćamo automatski na slobodnu
            // (gost je možda ručno smješten) - osim ako je bila zauzeta zbog stare rezervacije.
            if (soba.Status == StatusSobe.Zauzeta && novi != StatusSobe.Zauzeta)
                continue;
            if (novi != soba.Status)
            {
                soba.Status = novi;
                soba.VrijemeAzuriranja = DateTime.UtcNow;
                promijenjeno++;
            }
        }

        if (promijenjeno > 0)
            await db.SaveChangesAsync(ct);
        return promijenjeno;
    }

    private static async Task KreirajDnevneNotifikacijeAsync(ReceptionHubDbContext db, CancellationToken ct)
    {
        var danas = HotelVrijeme.Danas;
        var odUtc = HotelVrijeme.PocetakDanaUtc(danas);
        var doUtc = HotelVrijeme.PocetakDanaUtc(danas.AddDays(1));

        var dolasci = await db
            .Rezervacije.AsNoTracking()
            .Where(r => r.Status == StatusRezervacije.Potvrdjena && r.DatumDolaska >= odUtc && r.DatumDolaska < doUtc)
            .Select(r => new { r.SobaId, r.BrojRezervacije, BrojSobe = r.Soba!.BrojSobe })
            .ToListAsync(ct);

        var odlasci = await db
            .Rezervacije.AsNoTracking()
            .Where(r => r.Status == StatusRezervacije.Prijavljena && r.DatumOdlaska >= odUtc && r.DatumOdlaska < doUtc)
            .Select(r => new { r.SobaId, r.BrojRezervacije, BrojSobe = r.Soba!.BrojSobe })
            .ToListAsync(ct);

        var kandidati = dolasci
            .Select(r => new Notifikacija
            {
                Naslov = "Danas - Dolazak gosta",
                Poruka = $"Soba {r.BrojSobe} (Rezervacija {r.BrojRezervacije}) danas očekuje dolazak.",
                Tip = "Booking",
                PovezaniId = r.SobaId,
                PovezaniTip = "Soba",
            })
            .Concat(
                odlasci.Select(r => new Notifikacija
                {
                    Naslov = "Danas - Odlazak gosta",
                    Poruka = $"Soba {r.BrojSobe} (Rezervacija {r.BrojRezervacije}) se danas oslobađa (odjava do 11:00).",
                    Tip = "Booking",
                    PovezaniId = r.SobaId,
                    PovezaniTip = "Soba",
                })
            )
            .ToList();

        if (kandidati.Count == 0)
            return;

        var poruke = kandidati.Select(k => k.Poruka).ToList();
        var postojece = await db
            .Notifikacije.Where(n => n.DatumKreiranja >= odUtc && poruke.Contains(n.Poruka))
            .Select(n => n.Poruka)
            .ToListAsync(ct);

        var nove = kandidati.Where(k => !postojece.Contains(k.Poruka)).ToList();
        if (nove.Count == 0)
            return;

        foreach (var n in nove)
        {
            n.DatumKreiranja = DateTime.UtcNow;
            n.Procitana = false;
        }

        db.Notifikacije.AddRange(nove);
        await db.SaveChangesAsync(ct);
    }
}
