using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using receptionHubBackend.Data;
using receptionHubBackend.Models.Enums;
using receptionHubBackend.Services;

namespace receptionHubBackend.Controllers;

/// <summary>
/// Stvarni podaci za Dashboard (umjesto ranijih izmišljenih grafova i trendova).
/// </summary>
[Route("api/[controller]")]
[ApiController]
[Authorize]
public class StatistikaController : ControllerBase
{
    private static readonly string[] Mjeseci = { "Jan", "Feb", "Mar", "Apr", "Maj", "Jun", "Jul", "Avg", "Sep", "Okt", "Nov", "Dec" };

    private readonly ReceptionHubDbContext _baza;
    private readonly IMemoryCache _cache;

    public StatistikaController(ReceptionHubDbContext baza, IMemoryCache cache)
    {
        _baza = baza;
        _cache = cache;
    }

    private record NocenjeIzvor(DateTime Dolazak, DateTime Odlazak, decimal Cijena, int Gostiju);

    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard()
    {
        var danas = HotelVrijeme.Danas;
        var danasOdUtc = HotelVrijeme.PocetakDanaUtc(danas);
        var sutraOdUtc = HotelVrijeme.PocetakDanaUtc(danas.AddDays(1));
        var nocasUtc = HotelVrijeme.UUtc(danas, 22); // "ko spava u hotelu noćas"

        // ---- Danas ----
        var dolasci = await _baza
            .Rezervacije.AsNoTracking()
            .Where(r =>
                (r.Status == StatusRezervacije.Potvrdjena && r.DatumDolaska < sutraOdUtc && r.DatumOdlaska > DateTime.UtcNow)
            )
            .OrderBy(r => r.DatumDolaska)
            .Select(r => new
            {
                r.IdRezervacije,
                r.BrojRezervacije,
                BrojSobe = r.Soba!.BrojSobe,
                r.DatumDolaska,
                r.DatumOdlaska,
                Gostiju = r.BrojOdraslih + r.BrojDjece,
                Gost = r
                    .GostiURezervaciji.OrderByDescending(g => g.JeGlavniGost)
                    .Select(g =>
                        g.Gost!.TipGosta == TipGosta.FizickoLice
                            ? (g.Gost.Ime + " " + (g.Gost.Prezime ?? "")).Trim()
                            : g.Gost.NazivFirme
                    )
                    .FirstOrDefault(),
                Kasni = r.DatumDolaska < danasOdUtc,
            })
            .Take(50)
            .ToListAsync();

        var odlasci = await _baza
            .Rezervacije.AsNoTracking()
            .Where(r => r.Status == StatusRezervacije.Prijavljena && r.DatumOdlaska < sutraOdUtc)
            .OrderBy(r => r.DatumOdlaska)
            .Select(r => new
            {
                r.IdRezervacije,
                r.BrojRezervacije,
                BrojSobe = r.Soba!.BrojSobe,
                r.DatumDolaska,
                r.DatumOdlaska,
                Gostiju = r.BrojOdraslih + r.BrojDjece,
                Gost = r
                    .GostiURezervaciji.OrderByDescending(g => g.JeGlavniGost)
                    .Select(g =>
                        g.Gost!.TipGosta == TipGosta.FizickoLice
                            ? (g.Gost.Ime + " " + (g.Gost.Prezime ?? "")).Trim()
                            : g.Gost.NazivFirme
                    )
                    .FirstOrDefault(),
                Kasni = false,
            })
            .Take(50)
            .ToListAsync();

        var gostijuUHotelu = await _baza
            .Rezervacije.Where(r => r.Status == StatusRezervacije.Prijavljena)
            .SumAsync(r => (int?)(r.BrojOdraslih + r.BrojDjece)) ?? 0;

        // ---- Sobe ----
        var sobePoStatusu = await _baza
            .Sobe.GroupBy(s => s.Status)
            .Select(g => new { Status = g.Key, Broj = g.Count() })
            .ToListAsync();
        var ukupnoSoba = sobePoStatusu.Sum(s => s.Broj);
        var uFunkciji = ukupnoSoba - sobePoStatusu.Where(s => s.Status == StatusSobe.Kvar).Sum(s => s.Broj);

        var zauzeteNocas = await _baza
            .Rezervacije.Where(r =>
                (r.Status == StatusRezervacije.Potvrdjena || r.Status == StatusRezervacije.Prijavljena)
                && r.DatumDolaska <= nocasUtc
                && r.DatumOdlaska > nocasUtc
            )
            .Select(r => r.SobaId)
            .Distinct()
            .CountAsync();

        // ---- Mjesečni pregled (posljednjih 12 mjeseci, uključujući arhivu) ----
        var mjesecno = await _cache.GetOrCreateAsync(
            $"statistika:mjesecno:{danas:yyyyMMdd}",
            async entry =>
            {
                entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(2);
                return await IzracunajMjesecnoAsync(danas);
            }
        );

        var ovajMjesec = mjesecno![^1];
        var prosliMjesec = mjesecno[^2];

        return Ok(
            new
            {
                danas = danas.ToString("yyyy-MM-dd"),
                dolasci,
                odlasci,
                gostijuUHotelu,
                sobe = new
                {
                    ukupno = ukupnoSoba,
                    uFunkciji,
                    slobodne = sobePoStatusu.Where(s => s.Status == StatusSobe.Slobodna).Sum(s => s.Broj),
                    zauzete = sobePoStatusu.Where(s => s.Status == StatusSobe.Zauzeta).Sum(s => s.Broj),
                    rezervisane = sobePoStatusu.Where(s => s.Status == StatusSobe.Rezervisana).Sum(s => s.Broj),
                    ciscenje = sobePoStatusu.Where(s => s.Status == StatusSobe.Ciscenje).Sum(s => s.Broj),
                    kvar = sobePoStatusu.Where(s => s.Status == StatusSobe.Kvar).Sum(s => s.Broj),
                },
                zauzetostNocas = uFunkciji > 0 ? Math.Round(100.0 * zauzeteNocas / uFunkciji) : 0,
                zauzeteNocas,
                prihodOvajMjesec = ovajMjesec.Prihod,
                prihodProsliMjesec = prosliMjesec.Prihod,
                nocenjaOvajMjesec = ovajMjesec.Nocenja,
                mjesecno,
            }
        );
    }

    public record MjesecniPodatak(string Mjesec, int Godina, int Nocenja, int Gostiju, decimal Prihod, double Zauzetost);

    private async Task<List<MjesecniPodatak>> IzracunajMjesecnoAsync(DateTime danas)
    {
        var pocetak = new DateTime(danas.Year, danas.Month, 1).AddMonths(-11);
        var kraj = new DateTime(danas.Year, danas.Month, 1).AddMonths(1);
        var pocetakUtc = HotelVrijeme.PocetakDanaUtc(pocetak);
        var krajUtc = HotelVrijeme.PocetakDanaUtc(kraj);

        var aktivne = await _baza
            .Rezervacije.AsNoTracking()
            .Where(r =>
                r.Status != StatusRezervacije.Otkazana
                && r.Status != StatusRezervacije.NijeSePojavio
                && r.DatumDolaska < krajUtc
                && r.DatumOdlaska > pocetakUtc
            )
            .Select(r => new NocenjeIzvor(r.DatumDolaska, r.DatumOdlaska, r.UkupnaCijena, r.BrojOdraslih + r.BrojDjece))
            .ToListAsync();

        var arhivirane = await _baza
            .ArhiviraneRezervacije.AsNoTracking()
            .Where(r =>
                r.Status != StatusRezervacije.Otkazana
                && r.Status != StatusRezervacije.NijeSePojavio
                && r.DatumDolaska < krajUtc
                && r.DatumOdlaska > pocetakUtc
            )
            .Select(r => new NocenjeIzvor(r.DatumDolaska, r.DatumOdlaska, r.UkupnaCijena, r.UkupnoGostiju))
            .ToListAsync();

        var brojSoba = Math.Max(1, await _baza.Sobe.CountAsync(s => s.Status != StatusSobe.Kvar));

        var nocenja = new Dictionary<(int, int), int>();
        var gosti = new Dictionary<(int, int), int>();
        var prihod = new Dictionary<(int, int), decimal>();

        foreach (var r in aktivne.Concat(arhivirane))
        {
            var od = HotelVrijeme.LokalniDatum(r.Dolazak);
            var doD = HotelVrijeme.LokalniDatum(r.Odlazak);
            var ukupnoNoci = Math.Max(1, (doD - od).Days);
            var poNoci = r.Cijena / ukupnoNoci;

            // Prihod i noćenja se raspoređuju na mjesece u kojima su noći provedene
            for (var d = od; d < doD; d = d.AddDays(1))
            {
                if (d < pocetak || d >= kraj)
                    continue;
                var k = (d.Year, d.Month);
                nocenja[k] = nocenja.GetValueOrDefault(k) + 1;
                prihod[k] = prihod.GetValueOrDefault(k) + poNoci;
            }

            if (od >= pocetak && od < kraj)
            {
                var k = (od.Year, od.Month);
                gosti[k] = gosti.GetValueOrDefault(k) + r.Gostiju;
            }
        }

        var rezultat = new List<MjesecniPodatak>();
        for (var m = pocetak; m < kraj; m = m.AddMonths(1))
        {
            var k = (m.Year, m.Month);
            var dana = DateTime.DaysInMonth(m.Year, m.Month);
            var n = nocenja.GetValueOrDefault(k);
            rezultat.Add(
                new MjesecniPodatak(
                    Mjeseci[m.Month - 1],
                    m.Year,
                    n,
                    gosti.GetValueOrDefault(k),
                    Math.Round(prihod.GetValueOrDefault(k), 2),
                    Math.Round(100.0 * n / (brojSoba * dana), 1)
                )
            );
        }

        return rezultat;
    }
}
