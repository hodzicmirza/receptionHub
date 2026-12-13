using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using receptionHubBackend.Controllers.Dtos;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;
using receptionHubBackend.Services;

namespace receptionHubBackend.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class RezervacijaController : ControllerBase
{
    // Statusi koji NE blokiraju sobu (soba je slobodna za taj period)
    private static readonly StatusRezervacije[] NeblokirajuciStatusi =
    {
        StatusRezervacije.Otkazana,
        StatusRezervacije.NijeSePojavio,
        StatusRezervacije.Odjavljena,
    };

    private readonly ReceptionHubDbContext _baza;
    private readonly ILogService _logService;
    private readonly IPdfService _pdfService;
    private readonly ISobaStatusService _sobaStatus;

    public RezervacijaController(
        ReceptionHubDbContext baza,
        ILogService logService,
        IPdfService pdfService,
        ISobaStatusService sobaStatus
    )
    {
        _baza = baza;
        _logService = logService;
        _pdfService = pdfService;
        _sobaStatus = sobaStatus;
    }

    private int TrenutniKorisnikId =>
        int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : 0;

    private bool JeAdmin => User.IsInRole(nameof(TipPozicije.Admin));

    [HttpGet]
    public async Task<ActionResult<object>> DajRezervacije(
        [FromQuery] int stranica = 1,
        [FromQuery] int poStranici = 20,
        [FromQuery] DateTime? od = null,
        [FromQuery] DateTime? @do = null,
        [FromQuery] StatusRezervacije? status = null,
        [FromQuery] int? sobaId = null,
        [FromQuery] int? gostId = null
    )
    {
        stranica = Math.Max(1, stranica);
        poStranici = Math.Clamp(poStranici, 1, 500);

        var query = _baza.Rezervacije.AsNoTracking().AsQueryable();

        if (od.HasValue)
        {
            var odUtc = HotelVrijeme.PocetakDanaUtc(od.Value);
            query = query.Where(r => r.DatumOdlaska > odUtc);
        }

        if (@do.HasValue)
        {
            var doUtc = HotelVrijeme.PocetakDanaUtc(@do.Value.Date.AddDays(1));
            query = query.Where(r => r.DatumDolaska < doUtc);
        }

        if (status.HasValue)
            query = query.Where(r => r.Status == status.Value);

        if (sobaId.HasValue)
            query = query.Where(r => r.SobaId == sobaId.Value);

        if (gostId.HasValue)
            query = query.Where(r => r.GostiURezervaciji.Any(rg => rg.GostId == gostId.Value));

        var ukupno = await query.CountAsync();

        var rezervacije = await query
            .OrderByDescending(r => r.DatumDolaska)
            .Skip((stranica - 1) * poStranici)
            .Take(poStranici)
            .Select(r => new KratkiPregledRezervacijeDto
            {
                IdRezervacije = r.IdRezervacije,
                BrojRezervacije = r.BrojRezervacije,
                SobaId = r.SobaId,
                BrojSobe = r.Soba != null ? r.Soba.BrojSobe : null,
                DatumDolaska = r.DatumDolaska,
                DatumOdlaska = r.DatumOdlaska,
                UkupnoGostiju = r.BrojOdraslih + r.BrojDjece,
                UkupnaCijena = r.UkupnaCijena,
                Status = r.Status,
                NacinRezervacije = r.NacinRezervacije,
                ImeGlavnogGosta = r
                    .GostiURezervaciji.OrderByDescending(rg => rg.JeGlavniGost)
                    .Select(rg =>
                        rg.Gost!.TipGosta == TipGosta.FizickoLice
                            ? (rg.Gost.Ime + " " + (rg.Gost.Prezime ?? "")).Trim()
                            : rg.Gost.NazivFirme
                    )
                    .FirstOrDefault(),
            })
            .ToListAsync();

        foreach (var r in rezervacije)
        {
            r.BrojNocenja = HotelVrijeme.BrojNocenja(r.DatumDolaska, r.DatumOdlaska);
        }

        return Ok(
            new
            {
                podaci = rezervacije,
                ukupno,
                stranica,
                poStranici,
                ukupnoStranica = (int)Math.Ceiling(ukupno / (double)poStranici),
            }
        );
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RezervacijaDto>> DajRezervaciju(int id)
    {
        var dto = await UcitajDtoAsync(id);
        if (dto == null)
            return NotFound(new { poruka = "Rezervacija nije pronađena" });
        return Ok(dto);
    }

    private async Task<RezervacijaDto?> UcitajDtoAsync(int id)
    {
        var rezervacija = await _baza
            .Rezervacije.AsNoTracking()
            .Include(r => r.Soba)
            .Include(r => r.Recepcioner)
            .Include(r => r.GostiURezervaciji)
                .ThenInclude(rg => rg.Gost)
            .AsSplitQuery()
            .FirstOrDefaultAsync(r => r.IdRezervacije == id);

        if (rezervacija == null)
            return null;

        var gosti = rezervacija
            .GostiURezervaciji.OrderByDescending(rg => rg.JeGlavniGost)
            .Select(rg => new RezervacijaGostDto
            {
                Id = rg.Id,
                RezervacijaId = rg.RezervacijaId,
                GostId = rg.GostId,
                ImeGosta =
                    rg.Gost != null && rg.Gost.TipGosta == TipGosta.FizickoLice
                        ? $"{rg.Gost.Ime} {rg.Gost.Prezime}".Trim()
                        : null,
                PrezimeGosta = rg.Gost?.Prezime,
                NazivFirme =
                    rg.Gost != null && rg.Gost.TipGosta == TipGosta.PravnoLice ? rg.Gost.NazivFirme : null,
                JeGlavniGost = rg.JeGlavniGost,
                PosebneNapomene = rg.PosebneNapomene,
            })
            .ToList();

        return new RezervacijaDto
        {
            IdRezervacije = rezervacija.IdRezervacije,
            BrojRezervacije = rezervacija.BrojRezervacije,
            SobaId = rezervacija.SobaId,
            BrojSobe = rezervacija.Soba?.BrojSobe,
            RecepcionerId = rezervacija.RecepcionerId,
            ImeRecepcionera =
                rezervacija.Recepcioner != null
                    ? $"{rezervacija.Recepcioner.Ime} {rezervacija.Recepcioner.Prezime}"
                    : null,
            DatumDolaska = rezervacija.DatumDolaska,
            DatumOdlaska = rezervacija.DatumOdlaska,
            BrojNocenja = rezervacija.BrojNocenja,
            BrojOdraslih = rezervacija.BrojOdraslih,
            BrojDjece = rezervacija.BrojDjece,
            UkupnoGostiju = rezervacija.UkupnoGostiju,
            CijenaPoNoci = rezervacija.CijenaPoNoci,
            Popust = rezervacija.Popust,
            UkupnaCijena = rezervacija.UkupnaCijena,
            NacinRezervacije = rezervacija.NacinRezervacije,
            EksterniBrojRezervacije = rezervacija.EksterniBrojRezervacije,
            Status = rezervacija.Status,
            Zahtjevi = rezervacija.Zahtjevi,
            Napomena = rezervacija.Napomena,
            SlikaDokumenta = rezervacija.SlikaDokumenta,
            VrijemeKreiranja = rezervacija.VrijemeKreiranja,
            Gosti = gosti,
        };
    }

    [HttpGet("dostupnost")]
    public async Task<IActionResult> ProvjeriDostupnost([FromQuery] ProvjeraDostupnostiDto dto)
    {
        if (dto.DatumOdlaska.Date <= dto.DatumDolaska.Date)
            return BadRequest(new { poruka = "Datum odlaska mora biti nakon datuma dolaska" });

        var soba = await _baza.Sobe.AsNoTracking().FirstOrDefaultAsync(s => s.IdSobe == dto.SobaId);
        if (soba == null)
            return NotFound(new { poruka = "Soba nije pronađena" });

        var zauzeta = await PostojiPreklapanjeAsync(
            dto.SobaId,
            HotelVrijeme.CheckInUtc(dto.DatumDolaska),
            HotelVrijeme.CheckOutUtc(dto.DatumOdlaska),
            null
        );

        return Ok(
            new
            {
                dostupna = !zauzeta,
                sobaBroj = soba.BrojSobe,
                od = dto.DatumDolaska.ToString("dd.MM.yyyy"),
                @do = dto.DatumOdlaska.ToString("dd.MM.yyyy"),
            }
        );
    }

    /// <summary>
    /// Sobe slobodne za cijeli period (bez preklapanja sa aktivnim rezervacijama), koje nisu u kvaru
    /// i u koje stane traženi broj gostiju.
    /// </summary>
    [HttpGet("dostupne-sobe")]
    public async Task<IActionResult> DostupneSobe(
        [FromQuery] DateTime od,
        [FromQuery] DateTime @do,
        [FromQuery] int brojGostiju = 1,
        [FromQuery] int? iskljuciRezervacijuId = null
    )
    {
        if (@do.Date <= od.Date)
            return BadRequest(new { poruka = "Datum odlaska mora biti nakon datuma dolaska" });

        var odUtc = HotelVrijeme.CheckInUtc(od);
        var doUtc = HotelVrijeme.CheckOutUtc(@do);

        var sobe = await _baza
            .Sobe.AsNoTracking()
            .Where(s => s.Status != StatusSobe.Kvar)
            .Where(s => s.MaksimalnoGostiju + (s.ImaDodatniKrevet ? 1 : 0) >= brojGostiju)
            .Where(s =>
                !_baza.Rezervacije.Any(r =>
                    r.SobaId == s.IdSobe
                    && r.IdRezervacije != (iskljuciRezervacijuId ?? 0)
                    && !NeblokirajuciStatusi.Contains(r.Status)
                    && r.DatumDolaska < doUtc
                    && r.DatumOdlaska > odUtc
                )
            )
            .Select(s => new
            {
                s.IdSobe,
                s.BrojSobe,
                s.TipSobe,
                s.MaksimalnoGostiju,
                s.ImaDodatniKrevet,
                s.CijenaPoNociBAM,
                s.KratkiOpis,
                s.Opis,
                s.Status,
            })
            .ToListAsync();

        return Ok(sobe.OrderBy(s => int.TryParse(s.BrojSobe, out var n) ? n : int.MaxValue).ThenBy(s => s.BrojSobe));
    }

    [HttpPost]
    public async Task<ActionResult<RezervacijaDto>> KreirajRezervaciju([FromBody] KreirajRezervacijuDto kreirajDto)
    {
        if (kreirajDto == null || !ModelState.IsValid)
            return BadRequest(new { poruka = "Popunite sva obavezna polja", ModelState });

        var soba = await _baza.Sobe.FindAsync(kreirajDto.SobaId);
        if (soba == null)
            return NotFound(new { poruka = "Soba nije pronađena" });

        if (kreirajDto.DatumDolaska.Date < HotelVrijeme.Danas)
            return BadRequest(new { poruka = "Datum dolaska ne može biti u prošlosti" });

        var dtDolaska = HotelVrijeme.CheckInUtc(kreirajDto.DatumDolaska);
        var dtOdlaska = HotelVrijeme.CheckOutUtc(kreirajDto.DatumOdlaska);
        var brojNocenja = HotelVrijeme.BrojNocenja(dtDolaska, dtOdlaska);
        if (brojNocenja < 1)
            return BadRequest(new { poruka = "Datum odlaska mora biti nakon datuma dolaska" });

        var greskaKapaciteta = ProvjeriKapacitet(soba, kreirajDto.BrojOdraslih, kreirajDto.BrojDjece);
        if (greskaKapaciteta != null)
            return BadRequest(new { poruka = greskaKapaciteta });

        if (await PostojiPreklapanjeAsync(soba.IdSobe, dtDolaska, dtOdlaska, null))
            return Conflict(new { poruka = "Soba nije dostupna za odabrani period" });

        // Gosti - moraju postojati
        var gostIds = (kreirajDto.GostIds ?? new List<int>()).Distinct().ToList();
        if (gostIds.Count > 0)
        {
            var postojeci = await _baza.Gosti.CountAsync(g => gostIds.Contains(g.IdGosta));
            if (postojeci != gostIds.Count)
                return BadRequest(new { poruka = "Jedan ili više odabranih gostiju ne postoji" });
        }

        if (kreirajDto.GlavniGostId.HasValue && !gostIds.Contains(kreirajDto.GlavniGostId.Value))
            return BadRequest(new { poruka = "Glavni gost mora biti među gostima rezervacije" });

        var trenutniKorisnikId = TrenutniKorisnikId;
        var cijenaPoNoci = kreirajDto.CijenaPoNoci > 0 ? kreirajDto.CijenaPoNoci : soba.CijenaPoNociBAM;

        var novaRezervacija = new Rezervacija
        {
            BrojRezervacije = await GenerisiBrojRezervacijeAsync(),
            SobaId = soba.IdSobe,
            RecepcionerId = trenutniKorisnikId,
            DatumDolaska = dtDolaska,
            DatumOdlaska = dtOdlaska,
            BrojOdraslih = kreirajDto.BrojOdraslih,
            BrojDjece = kreirajDto.BrojDjece,
            CijenaPoNoci = cijenaPoNoci,
            Popust = kreirajDto.Popust is > 0 ? kreirajDto.Popust : null,
            UkupnaCijena = IzracunajCijenu(cijenaPoNoci, brojNocenja, kreirajDto.Popust),
            NacinRezervacije = kreirajDto.NacinRezervacije,
            EksterniBrojRezervacije = kreirajDto.EksterniBrojRezervacije,
            Zahtjevi = kreirajDto.Zahtjevi,
            Napomena = kreirajDto.Napomena,
            SlikaDokumenta = kreirajDto.SlikaDokumenta,
            VrijemeKreiranja = DateTime.UtcNow,
        };

        var glavniId = kreirajDto.GlavniGostId ?? gostIds.FirstOrDefault();
        foreach (var gostId in gostIds)
        {
            novaRezervacija.GostiURezervaciji.Add(
                new RezervacijaGost { GostId = gostId, JeGlavniGost = gostId == glavniId }
            );
        }

        // Pratioci - kreiraju se u ISTOJ transakciji (jedan SaveChanges) kao i rezervacija
        foreach (var dg in kreirajDto.DodatniGosti ?? new List<DodatniGostDto>())
        {
            if (string.IsNullOrWhiteSpace(dg.Ime))
                continue;
            novaRezervacija.GostiURezervaciji.Add(
                new RezervacijaGost
                {
                    JeGlavniGost = false,
                    Gost = new Gost
                    {
                        TipGosta = TipGosta.FizickoLice,
                        Ime = dg.Ime.Trim(),
                        Prezime = string.IsNullOrWhiteSpace(dg.Prezime) ? null : dg.Prezime.Trim(),
                        TipDokumenta = "Pratilac",
                        SlikaDokumenta = "",
                        RecepcionerId = trenutniKorisnikId,
                        VrijemeKreiranja = DateTime.UtcNow,
                    },
                }
            );
        }

        // Ako gost dolazi danas, soba postaje rezervisana (ako je slobodna)
        if (HotelVrijeme.LokalniDatum(dtDolaska) == HotelVrijeme.Danas && soba.Status == StatusSobe.Slobodna)
        {
            soba.Status = StatusSobe.Rezervisana;
        }

        _baza.Rezervacije.Add(novaRezervacija);

        try
        {
            await _baza.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (JePreklapanje(ex))
        {
            // Baza (exclusion constraint) je spriječila duplu rezervaciju u istom trenutku
            return Conflict(new { poruka = "Soba nije dostupna za odabrani period" });
        }

        await _logService.LogAkcijuAsync(
            $"Kreirana nova rezervacija: {novaRezervacija.BrojRezervacije} (soba {soba.BrojSobe})",
            trenutniKorisnikId,
            null
        );

        var rezultat = await UcitajDtoAsync(novaRezervacija.IdRezervacije);
        return CreatedAtAction(nameof(DajRezervaciju), new { id = novaRezervacija.IdRezervacije }, rezultat);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> AzurirajRezervaciju(int id, [FromBody] AzurirajRezervacijuDto azurirajDto)
    {
        if (azurirajDto == null || !ModelState.IsValid)
            return BadRequest(new { poruka = "Popunite ispravno sva polja", ModelState });

        var rezervacija = await _baza.Rezervacije.FindAsync(id);
        if (rezervacija == null)
            return NotFound(new { poruka = "Rezervacija nije pronađena" });

        if (rezervacija.Status is StatusRezervacije.Otkazana or StatusRezervacije.Odjavljena && !JeAdmin)
            return BadRequest(new { poruka = "Otkazane i završene rezervacije se ne mogu mijenjati" });

        var staraSobaId = rezervacija.SobaId;
        var novaSobaId = azurirajDto.SobaId ?? rezervacija.SobaId;
        var noviDolazak = azurirajDto.DatumDolaska.HasValue
            ? HotelVrijeme.CheckInUtc(azurirajDto.DatumDolaska.Value)
            : rezervacija.DatumDolaska;
        var noviOdlazak = azurirajDto.DatumOdlaska.HasValue
            ? HotelVrijeme.CheckOutUtc(azurirajDto.DatumOdlaska.Value)
            : rezervacija.DatumOdlaska;

        if (HotelVrijeme.BrojNocenja(noviDolazak, noviOdlazak) < 1)
            return BadRequest(new { poruka = "Datum odlaska mora biti nakon datuma dolaska" });

        var soba = await _baza.Sobe.FindAsync(novaSobaId);
        if (soba == null)
            return NotFound(new { poruka = "Soba nije pronađena" });

        var odrasli = azurirajDto.BrojOdraslih ?? rezervacija.BrojOdraslih;
        var djeca = azurirajDto.BrojDjece ?? rezervacija.BrojDjece;
        var greskaKapaciteta = ProvjeriKapacitet(soba, odrasli, djeca);
        if (greskaKapaciteta != null)
            return BadRequest(new { poruka = greskaKapaciteta });

        var promjenaTermina =
            novaSobaId != rezervacija.SobaId
            || noviDolazak != rezervacija.DatumDolaska
            || noviOdlazak != rezervacija.DatumOdlaska;

        if (promjenaTermina && await PostojiPreklapanjeAsync(novaSobaId, noviDolazak, noviOdlazak, id))
            return Conflict(new { poruka = "Soba nije dostupna za odabrani period" });

        rezervacija.SobaId = novaSobaId;
        rezervacija.DatumDolaska = noviDolazak;
        rezervacija.DatumOdlaska = noviOdlazak;
        rezervacija.BrojOdraslih = odrasli;
        rezervacija.BrojDjece = djeca;

        if (azurirajDto.CijenaPoNoci.HasValue)
            rezervacija.CijenaPoNoci = azurirajDto.CijenaPoNoci.Value;
        else if (novaSobaId != staraSobaId)
            rezervacija.CijenaPoNoci = soba.CijenaPoNociBAM;

        if (azurirajDto.Popust.HasValue)
            rezervacija.Popust = azurirajDto.Popust.Value > 0 ? azurirajDto.Popust.Value : null;

        if (azurirajDto.NacinRezervacije.HasValue)
            rezervacija.NacinRezervacije = azurirajDto.NacinRezervacije.Value;

        // Status se mijenja isključivo kroz /status, /prijava, /odjava i /otkazi
        // (tamo se provjeravaju dozvoljeni prelazi i usklađuje status sobe)

        if (azurirajDto.EksterniBrojRezervacije != null)
            rezervacija.EksterniBrojRezervacije = NullAkoPrazno(azurirajDto.EksterniBrojRezervacije);

        if (azurirajDto.Zahtjevi != null)
            rezervacija.Zahtjevi = NullAkoPrazno(azurirajDto.Zahtjevi);

        if (azurirajDto.Napomena != null)
            rezervacija.Napomena = NullAkoPrazno(azurirajDto.Napomena);

        if (!string.IsNullOrWhiteSpace(azurirajDto.SlikaDokumenta))
            rezervacija.SlikaDokumenta = azurirajDto.SlikaDokumenta;

        rezervacija.UkupnaCijena = IzracunajCijenu(
            rezervacija.CijenaPoNoci,
            rezervacija.BrojNocenja,
            rezervacija.Popust
        );
        rezervacija.VrijemeAzuriranja = DateTime.UtcNow;

        try
        {
            await _baza.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (JePreklapanje(ex))
        {
            return Conflict(new { poruka = "Soba nije dostupna za odabrani period" });
        }

        if (promjenaTermina)
        {
            await _sobaStatus.OsvjeziStatusAsync(staraSobaId);
            if (novaSobaId != staraSobaId)
                await _sobaStatus.OsvjeziStatusAsync(novaSobaId);
        }

        await _logService.LogAkcijuAsync(
            $"Ažurirana rezervacija {rezervacija.BrojRezervacije}",
            TrenutniKorisnikId,
            null
        );

        return Ok(new { poruka = "Rezervacija uspješno ažurirana" });
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> PromijeniStatus(int id, [FromBody] StatusRezervacijeDto statusDto)
    {
        if (statusDto == null || !ModelState.IsValid)
            return BadRequest(new { poruka = "Status je obavezan" });

        return await PromijeniStatusInterno(id, statusDto.Status, statusDto.Razlog);
    }

    /// <summary>Check-in: gost je stigao.</summary>
    [HttpPost("{id:int}/prijava")]
    public Task<IActionResult> Prijava(int id) => PromijeniStatusInterno(id, StatusRezervacije.Prijavljena, null);

    /// <summary>Check-out: gost je napustio sobu - soba ide na čišćenje.</summary>
    [HttpPost("{id:int}/odjava")]
    public Task<IActionResult> Odjava(int id) => PromijeniStatusInterno(id, StatusRezervacije.Odjavljena, null);

    [HttpPost("{id:int}/otkazi")]
    public async Task<IActionResult> OtkaziRezervaciju(int id, [FromBody] OtkaziRezervacijuDto otkaziDto)
    {
        if (otkaziDto == null || string.IsNullOrWhiteSpace(otkaziDto.Razlog))
            return BadRequest(new { poruka = "Razlog otkazivanja je obavezan" });

        return await PromijeniStatusInterno(id, StatusRezervacije.Otkazana, otkaziDto.Razlog);
    }

    private static bool DozvoljenPrelaz(StatusRezervacije iz, StatusRezervacije u) =>
        (iz, u) switch
        {
            (StatusRezervacije.Potvrdjena, StatusRezervacije.Prijavljena) => true,
            (StatusRezervacije.Potvrdjena, StatusRezervacije.Otkazana) => true,
            (StatusRezervacije.Potvrdjena, StatusRezervacije.NijeSePojavio) => true,
            (StatusRezervacije.Prijavljena, StatusRezervacije.Odjavljena) => true,
            // Greškom prijavljen gost - vrati na potvrđenu
            (StatusRezervacije.Prijavljena, StatusRezervacije.Potvrdjena) => true,
            _ => false,
        };

    private async Task<IActionResult> PromijeniStatusInterno(int id, StatusRezervacije noviStatus, string? razlog)
    {
        var rezervacija = await _baza.Rezervacije.Include(r => r.Soba).FirstOrDefaultAsync(r => r.IdRezervacije == id);
        if (rezervacija == null)
            return NotFound(new { poruka = "Rezervacija nije pronađena" });

        var stariStatus = rezervacija.Status;
        if (stariStatus == noviStatus)
            return BadRequest(new { poruka = "Rezervacija već ima taj status" });

        if (!DozvoljenPrelaz(stariStatus, noviStatus) && !JeAdmin)
            return BadRequest(new { poruka = $"Nije dozvoljena promjena statusa iz '{stariStatus}' u '{noviStatus}'" });

        if (noviStatus == StatusRezervacije.Prijavljena)
        {
            if (HotelVrijeme.LokalniDatum(rezervacija.DatumDolaska) > HotelVrijeme.Danas)
                return BadRequest(new { poruka = "Gost se ne može prijaviti prije datuma dolaska" });
            if (rezervacija.Soba?.Status == StatusSobe.Kvar)
                return BadRequest(new { poruka = "Soba je u kvaru - premjestite rezervaciju u drugu sobu" });

            var drugiGostUSobi = await _baza.Rezervacije.AnyAsync(r =>
                r.SobaId == rezervacija.SobaId
                && r.IdRezervacije != id
                && r.Status == StatusRezervacije.Prijavljena
            );
            if (drugiGostUSobi)
                return Conflict(new { poruka = "U sobi je još uvijek prijavljen drugi gost - prvo ga odjavite" });
        }

        rezervacija.Status = noviStatus;
        rezervacija.VrijemeAzuriranja = DateTime.UtcNow;

        if (noviStatus == StatusRezervacije.Otkazana)
        {
            rezervacija.VrijemeOtkazivanja = DateTime.UtcNow;
            rezervacija.RazlogOtkazivanja = string.IsNullOrWhiteSpace(razlog) ? "Bez navedenog razloga" : razlog;
        }

        if (rezervacija.Soba != null && rezervacija.Soba.Status != StatusSobe.Kvar)
        {
            if (noviStatus == StatusRezervacije.Prijavljena)
                rezervacija.Soba.Status = StatusSobe.Zauzeta;
            else if (noviStatus == StatusRezervacije.Odjavljena)
                rezervacija.Soba.Status = StatusSobe.Ciscenje;
            else if (stariStatus == StatusRezervacije.Prijavljena && rezervacija.Soba.Status == StatusSobe.Zauzeta)
                rezervacija.Soba.Status = StatusSobe.Slobodna; // vraćeno na potvrđenu -> ponovo se računa ispod
            rezervacija.Soba.VrijemeAzuriranja = DateTime.UtcNow;
        }

        await _baza.SaveChangesAsync();

        if (noviStatus is not (StatusRezervacije.Prijavljena or StatusRezervacije.Odjavljena))
            await _sobaStatus.OsvjeziStatusAsync(rezervacija.SobaId);

        await _logService.LogAkcijuAsync(
            $"Promijenjen status rezervacije {rezervacija.BrojRezervacije}: {stariStatus} -> {noviStatus}"
                + (string.IsNullOrWhiteSpace(razlog) ? "" : $" ({razlog})"),
            TrenutniKorisnikId,
            null
        );

        var poruka = noviStatus switch
        {
            StatusRezervacije.Prijavljena => "Gost uspješno prijavljen (check-in)",
            StatusRezervacije.Odjavljena => "Gost uspješno odjavljen (check-out) - soba je na čišćenju",
            StatusRezervacije.Otkazana => "Rezervacija uspješno otkazana",
            _ => $"Status promijenjen u {noviStatus}",
        };
        return Ok(new { poruka });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ObrisiRezervaciju(int id)
    {
        var rezervacija = await _baza.Rezervacije.FirstOrDefaultAsync(r => r.IdRezervacije == id);
        if (rezervacija == null)
            return NotFound(new { poruka = "Rezervacija nije pronađena" });

        if (rezervacija.Status is not (StatusRezervacije.Otkazana or StatusRezervacije.NijeSePojavio))
            return BadRequest(new { poruka = "Možete obrisati samo otkazane rezervacije" });

        // Veze sa gostima se brišu kaskadno
        _baza.Rezervacije.Remove(rezervacija);
        await _baza.SaveChangesAsync();
        await _sobaStatus.OsvjeziStatusAsync(rezervacija.SobaId);

        await _logService.LogAkcijuAsync(
            $"Obrisana rezervacija {rezervacija.BrojRezervacije}",
            TrenutniKorisnikId,
            null
        );

        return Ok(new { poruka = "Rezervacija uspješno obrisana" });
    }

    [HttpGet("{id:int}/faktura-pdf")]
    public async Task<IActionResult> GenerisiFakturu(int id)
    {
        var rezervacija = await _baza
            .Rezervacije.AsNoTracking()
            .Include(r => r.Soba)
            .Include(r => r.GostiURezervaciji)
                .ThenInclude(rg => rg.Gost)
            .FirstOrDefaultAsync(r => r.IdRezervacije == id);

        if (rezervacija == null)
            return NotFound(new { poruka = "Rezervacija nije pronađena" });

        var pdfBytes = await _pdfService.GenerisiRezervacijuPdfAsync(rezervacija);
        return File(pdfBytes, "application/pdf", $"Faktura_{rezervacija.BrojRezervacije}.pdf");
    }

    [HttpGet("pdf-izvjestaj")]
    public async Task<IActionResult> GenerisiPdfIzvjestaj(
        [FromQuery] DateTime? od = null,
        [FromQuery] DateTime? @do = null,
        [FromQuery] StatusRezervacije? status = null
    )
    {
        var query = _baza
            .Rezervacije.AsNoTracking()
            .Include(r => r.Soba)
            .Include(r => r.GostiURezervaciji)
                .ThenInclude(rg => rg.Gost)
            .AsQueryable();

        // Rezervacije koje se preklapaju sa periodom [od, do]
        if (od.HasValue)
        {
            var odUtc = HotelVrijeme.PocetakDanaUtc(od.Value);
            query = query.Where(r => r.DatumOdlaska >= odUtc);
        }

        if (@do.HasValue)
        {
            var doUtc = HotelVrijeme.PocetakDanaUtc(@do.Value.Date.AddDays(1));
            query = query.Where(r => r.DatumDolaska < doUtc);
        }

        if (status.HasValue)
            query = query.Where(r => r.Status == status.Value);

        var rezervacije = await query.OrderBy(r => r.DatumDolaska).Take(2000).ToListAsync();

        if (rezervacije.Count == 0)
            return BadRequest(new { poruka = "Nema rezervacija za odabrani period." });

        var pdfBytes = await _pdfService.GenerisiIzvjestajRezervacijaPdfAsync(rezervacije, od, @do);
        return File(pdfBytes, "application/pdf", $"IzvjestajRezervacija_{DateTime.Now:yyyyMMdd_HHmm}.pdf");
    }

    // Brisanje simuliranih Booking.com rezervacija (samo za razvoj/testiranje) - SAMO ADMIN
    [HttpDelete("clear-mock")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ClearMock()
    {
        var mockRez = await _baza
            .Rezervacije.Where(r => r.EksterniBrojRezervacije != null && r.EksterniBrojRezervacije.StartsWith("BKG-"))
            .ToListAsync();
        var sobe = mockRez.Select(r => r.SobaId).Distinct().ToList();
        _baza.Rezervacije.RemoveRange(mockRez);
        await _baza.SaveChangesAsync();
        foreach (var sobaId in sobe)
            await _sobaStatus.OsvjeziStatusAsync(sobaId);

        await _logService.LogAkcijuAsync($"Obrisano {mockRez.Count} simuliranih Booking rezervacija", TrenutniKorisnikId, null);
        return Ok(new { obrisano = mockRez.Count });
    }

    // ---------------- POMOĆNE METODE ----------------

    private Task<bool> PostojiPreklapanjeAsync(int sobaId, DateTime dolazakUtc, DateTime odlazakUtc, int? iskljuciId) =>
        _baza.Rezervacije.AnyAsync(r =>
            r.SobaId == sobaId
            && r.IdRezervacije != (iskljuciId ?? 0)
            && !NeblokirajuciStatusi.Contains(r.Status)
            && r.DatumDolaska < odlazakUtc
            && r.DatumOdlaska > dolazakUtc
        );

    private static string? ProvjeriKapacitet(Soba soba, int odrasli, int djeca)
    {
        var kapacitet = soba.MaksimalnoGostiju + (soba.ImaDodatniKrevet ? 1 : 0);
        return odrasli + djeca > kapacitet
            ? $"Soba {soba.BrojSobe} prima najviše {kapacitet} gostiju (odabrano {odrasli + djeca})"
            : null;
    }

    private static decimal IzracunajCijenu(decimal cijenaPoNoci, int brojNocenja, decimal? popustPosto)
    {
        var popust = Math.Clamp(popustPosto ?? 0, 0, 100);
        return Math.Round(cijenaPoNoci * Math.Max(1, brojNocenja) * (1 - popust / 100m), 2);
    }

    private async Task<string> GenerisiBrojRezervacijeAsync()
    {
        var prefiks = $"R-{HotelVrijeme.Danas:yyyyMMdd}-";
        for (var i = 0; i < 10; i++)
        {
            var broj = prefiks + RandomNumberGenerator.GetInt32(0, 100000).ToString("D5");
            if (!await _baza.Rezervacije.AnyAsync(r => r.BrojRezervacije == broj))
                return broj;
        }
        return prefiks + Guid.NewGuid().ToString("N")[..8].ToUpperInvariant();
    }

    private static bool JePreklapanje(DbUpdateException ex) =>
        ex.InnerException is PostgresException pg && pg.SqlState == PostgresErrorCodes.ExclusionViolation;

    private static string? NullAkoPrazno(string s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
}
