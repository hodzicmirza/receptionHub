using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Services;

/// <summary>
/// MOCK sinhronizacija sa Booking.com (simulacija). Uključuje se u Postavkama.
/// Kasnije se ovdje poziva pravi Booking/ChannelManager API.
/// </summary>
public class BookingSyncBackgroundService : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(2);

    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<BookingSyncBackgroundService> _logger;

    public BookingSyncBackgroundService(IServiceProvider serviceProvider, ILogger<BookingSyncBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("BookingSync Background Service je pokrenut.");

        while (!stoppingToken.IsCancellationRequested)
        {
            // BUG FIX: ranije je `continue` kada je sync isključen preskakao Task.Delay
            // i pravio beskonačnu petlju koja troši 100% CPU-a.
            if (Controllers.SistemskePostavke.BookingSyncEnabled)
            {
                try
                {
                    await SinhronizujAsync(stoppingToken);
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Greška prilikom sinhronizacije sa Booking.com");
                }
            }

            await Task.Delay(Interval, stoppingToken);
        }
    }

    private async Task SinhronizujAsync(CancellationToken ct)
    {
        using var scope = _serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ReceptionHubDbContext>();

        var bookingId = $"BKG-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(100, 999)}";
        if (await db.Rezervacije.AnyAsync(r => r.EksterniBrojRezervacije == bookingId, ct))
            return;

        var dolazak = HotelVrijeme.CheckInUtc(HotelVrijeme.Danas.AddDays(7));
        var odlazak = HotelVrijeme.CheckOutUtc(HotelVrijeme.Danas.AddDays(10));

        // Samo soba koja je zaista slobodna u tom periodu (ranije je mogla nastati dupla rezervacija)
        var soba = await db.Sobe.FirstOrDefaultAsync(
            s =>
                s.Status != StatusSobe.Kvar
                && s.MaksimalnoGostiju >= 2
                && !db.Rezervacije.Any(r =>
                    r.SobaId == s.IdSobe
                    && r.Status != StatusRezervacije.Otkazana
                    && r.Status != StatusRezervacije.NijeSePojavio
                    && r.Status != StatusRezervacije.Odjavljena
                    && r.DatumDolaska < odlazak
                    && r.DatumOdlaska > dolazak
                ),
            ct
        );
        var recepcioner = await db.Recepcioneri.FirstOrDefaultAsync(r => r.Aktivan, ct);

        if (soba == null || recepcioner == null)
        {
            _logger.LogInformation("Booking sync: nema slobodne sobe za simulirani termin.");
            return;
        }

        var rezervacija = new Rezervacija
        {
            BrojRezervacije = bookingId,
            EksterniBrojRezervacije = bookingId,
            NacinRezervacije = NacinRezervacije.BookingCom,
            DatumDolaska = dolazak,
            DatumOdlaska = odlazak,
            CijenaPoNoci = soba.CijenaPoNociBAM,
            UkupnaCijena = soba.CijenaPoNociBAM * 3,
            BookingProvizija = Math.Round(soba.CijenaPoNociBAM * 3 * 0.15m, 2),
            Napomena = "Simulirana rezervacija sa Booking.com",
            SobaId = soba.IdSobe,
            RecepcionerId = recepcioner.IdRecepcionera,
            BookingStatusNaplate = "Paid online",
            JezikGosta = "en-gb",
            JeGeniusClan = true,
            Status = StatusRezervacije.Potvrdjena,
            BrojOdraslih = 2,
            BrojDjece = 0,
        };

        db.Rezervacije.Add(rezervacija);
        db.Notifikacije.Add(
            new Notifikacija
            {
                Naslov = "Nova Booking Rezervacija!",
                Poruka =
                    $"Pristigla je nova rezervacija {bookingId} sa Booking.com za sobu {soba.BrojSobe}, "
                    + $"{HotelVrijeme.LokalniDatum(dolazak):dd.MM.yyyy} - {HotelVrijeme.LokalniDatum(odlazak):dd.MM.yyyy}.",
                Tip = "Booking",
                Procitana = false,
                PovezaniId = soba.IdSobe,
                PovezaniTip = "Soba",
            }
        );

        await db.SaveChangesAsync(ct);
        _logger.LogInformation("Uspješno spremljena nova Booking rezervacija: {BookingId}", bookingId);
    }
}
