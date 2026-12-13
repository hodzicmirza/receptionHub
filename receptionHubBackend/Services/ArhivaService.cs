using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Services;

public class ArhivaService : IArhivaService
{
    private readonly ReceptionHubDbContext _baza;
    private readonly ILogService _logService;

    public ArhivaService(ReceptionHubDbContext baza, ILogService logService)
    {
        _baza = baza;
        _logService = logService;
    }

    // Rezervacije ostaju vidljive u aplikaciji još ovoliko dana nakon odlaska
    public const int ZadrziDana = 30;

    // AUTOMATSKO ARHIVIRANJE - pokreće se iz background servisa
    // Arhiviraju se samo ZAVRŠENE rezervacije (odjavljene, otkazane, no-show) starije od 30 dana.
    // Potvrđene/prijavljene rezervacije se nikad ne arhiviraju automatski - osoblje ih mora razriješiti.
    // Gosti se NE arhiviraju automatski - oni su historija hotela (pretraga povratnih gostiju).
    public async Task<int> ArhivirajZavrseneRezervacijeAsync()
    {
        var granica = HotelVrijeme.PocetakDanaUtc(HotelVrijeme.Danas.AddDays(-ZadrziDana));
        var arhivirano = 0;

        var zavrseneRezervacije = await _baza.Rezervacije
            .Where(r => r.DatumOdlaska < granica
                && (r.Status == StatusRezervacije.Odjavljena
                    || r.Status == StatusRezervacije.Otkazana
                    || r.Status == StatusRezervacije.NijeSePojavio))
            .Include(r => r.GostiURezervaciji)
            .Include(r => r.Soba)
            .Take(500)
            .ToListAsync();

        foreach (var rez in zavrseneRezervacije)
        {
            await ArhivirajRezervacijuAsync(rez);
            arhivirano++;
        }

        if (arhivirano > 0)
        {
            await _logService.LogInfoAsync($"Automatski arhivirano {arhivirano} završenih rezervacija", "ArhivaService");
        }

        return arhivirano;
    }

    // RUČNO ARHIVIRANJE - poziva recepcioner
    public async Task<bool> ArhivirajRezervacijuAsync(int rezervacijaId, int arhiviraoRecepcionerId)
    {
        var rezervacija = await _baza.Rezervacije
            .Include(r => r.GostiURezervaciji)
                .ThenInclude(rg => rg.Gost)
            .Include(r => r.Soba)
            .FirstOrDefaultAsync(r => r.IdRezervacije == rezervacijaId);

        if (rezervacija == null)
        {
            await _logService.LogUpozorenjeAsync($"Pokušaj arhiviranja nepostojeće rezervacije ID: {rezervacijaId}", "ArhivaService");
            return false;
        }

        await ArhivirajRezervacijuAsync(rezervacija, arhiviraoRecepcionerId);
        return true;
    }

    // RUČNO ARHIVIRANJE GOSTA
    public async Task<bool> ArhivirajGostaAsync(int gostId, int arhiviraoRecepcionerId)
    {
        var gost = await _baza.Gosti
            .Include(g => g.RezervacijeGosta)
            .FirstOrDefaultAsync(g => g.IdGosta == gostId);

        if (gost == null)
        {
            await _logService.LogUpozorenjeAsync($"Pokušaj arhiviranja nepostojećeg gosta ID: {gostId}", "ArhivaService");
            return false;
        }

        // Gost koji je vezan za bilo koju (nearhiviranu) rezervaciju se ne može arhivirati (FK)
        var aktivneRezervacije = await _baza.RezervacijaGosti.AnyAsync(rg => rg.GostId == gostId);

        if (aktivneRezervacije)
        {
            await _logService.LogUpozorenjeAsync(
                $"Gost ID: {gostId} ima aktivne rezervacije, ne može se arhivirati",
                "ArhivaService");
            return false;
        }

        // Arhiviraj gosta
        var arhiviraniGost = new ArhiviraniGost
        {
            OriginalniGostId = gost.IdGosta,
            Ime = gost.Ime,
            Prezime = gost.Prezime,
            TipGosta = gost.TipGosta,
            NazivFirme = gost.NazivFirme,
            KontaktOsoba = gost.KontaktOsoba,
            BrojTelefona = gost.BrojTelefona,
            Email = gost.Email,
            Drzava = gost.Drzava,
            TipDokumenta = gost.TipDokumenta,
            SlikaDokumenta = gost.SlikaDokumenta,
            VIPGost = gost.VIPGost,
            Dodatno = gost.Dodatno,
            OriginalniRecepcionerId = gost.RecepcionerId,
            OriginalnoVrijemeKreiranja = gost.VrijemeKreiranja,
            OriginalnoVrijemeAzuriranja = gost.VrijemeAzuriranja,
            DatumArhiviranja = DateTime.UtcNow,
            ArhiviraoRecepcionerId = arhiviraoRecepcionerId,
            RazlogArhiviranja = RazlogArhiviranjaGosta.ZavrsioBoravak
        };

        _baza.ArhiviraniGosti.Add(arhiviraniGost);
        _baza.Gosti.Remove(gost);
        await _baza.SaveChangesAsync();

        await _logService.LogAkcijuAsync(
            $"Gost arhiviran: {(gost.TipGosta == TipGosta.FizickoLice ? $"{gost.Ime} {gost.Prezime}" : gost.NazivFirme)}",
            arhiviraoRecepcionerId,
            gostId
        );

        return true;
    }

    // PRIVATNA METODA ZA ARHIVIRANJE REZERVACIJE
    private async Task ArhivirajRezervacijuAsync(Rezervacija rez, int? arhiviraoRecepcionerId = null)
    {
        var arhiviranaRez = new ArhiviranaRezervacija
        {
            OriginalnaRezervacijaId = rez.IdRezervacije,
            OriginalniGostId = rez.GostiURezervaciji?.OrderByDescending(g => g.JeGlavniGost).FirstOrDefault()?.GostId ?? 0,
            BrojRezervacije = rez.BrojRezervacije ?? "",
            SobaId = rez.SobaId,
            BrojSobe = rez.Soba?.BrojSobe ?? "Nepoznato",
            DatumDolaska = rez.DatumDolaska,
            DatumOdlaska = rez.DatumOdlaska,
            BrojNocenja = rez.BrojNocenja,
            BrojOdraslih = rez.BrojOdraslih,
            BrojDjece = rez.BrojDjece,
            UkupnoGostiju = rez.UkupnoGostiju,
            CijenaPoNoci = rez.CijenaPoNoci,
            Popust = rez.Popust,
            UkupnaCijena = rez.UkupnaCijena,
            NacinRezervacije = rez.NacinRezervacije,
            EksterniBrojRezervacije = rez.EksterniBrojRezervacije,
            Status = rez.Status,
            Zahtjevi = rez.Zahtjevi,
            Napomena = rez.Napomena,
            OriginalniRecepcionerId = rez.RecepcionerId,
            OriginalnoVrijemeKreiranja = rez.VrijemeKreiranja,
            OriginalnoVrijemeOtkazivanja = rez.VrijemeOtkazivanja,
            OriginalniRazlogOtkazivanja = rez.RazlogOtkazivanja,
            DatumArhiviranja = DateTime.UtcNow,
            ArhiviraoRecepcionerId = arhiviraoRecepcionerId ?? rez.RecepcionerId,
            RazlogArhiviranja = rez.Status switch
            {
                StatusRezervacije.Otkazana => RazlogArhiviranjaRezervacije.OtkazanaOdGosta,
                StatusRezervacije.NijeSePojavio => RazlogArhiviranjaRezervacije.NijeSePojavio,
                StatusRezervacije.Odjavljena => RazlogArhiviranjaRezervacije.UspjesnoZavrsena,
                _ => RazlogArhiviranjaRezervacije.PremjestenaUArhivu,
            }
        };

        _baza.ArhiviraneRezervacije.Add(arhiviranaRez);

        // Veze sa gostima (RezervacijaGost) se brišu kaskadno zajedno sa rezervacijom
        _baza.Rezervacije.Remove(rez);
        await _baza.SaveChangesAsync();

        await _logService.LogAkcijuAsync(
            $"Rezervacija {rez.BrojRezervacije} arhivirana",
            arhiviraoRecepcionerId ?? rez.RecepcionerId,
            null
        );
    }
}
