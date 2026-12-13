using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;
using receptionHubBackend.Services;
using receptionHubBackend.Data;
using Microsoft.EntityFrameworkCore;

namespace receptionHubBackend.Controllers;

// Simulacija Booking.com webhooka - SAMO ADMIN (ranije je endpoint bio javno dostupan bez prijave)
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class BookingWebhookController : ControllerBase
{
    private readonly ReceptionHubDbContext _baza;
    private readonly ILogService _logService;

    public BookingWebhookController(ReceptionHubDbContext baza, ILogService logService)
    {
        _baza = baza;
        _logService = logService;
    }

    [HttpPost("simuliraj-rezervaciju")]
    public async Task<IActionResult> SimulirajBookingRezervaciju()
    {
        try
        {
            var dolazak = HotelVrijeme.CheckInUtc(HotelVrijeme.Danas.AddDays(1));
            var odlazak = HotelVrijeme.CheckOutUtc(HotelVrijeme.Danas.AddDays(3));
            var slobodnaSoba = await _baza.Sobe.FirstOrDefaultAsync(s =>
                s.Status != StatusSobe.Kvar
                && !_baza.Rezervacije.Any(r =>
                    r.SobaId == s.IdSobe
                    && r.Status != StatusRezervacije.Otkazana
                    && r.Status != StatusRezervacije.NijeSePojavio
                    && r.Status != StatusRezervacije.Odjavljena
                    && r.DatumDolaska < odlazak
                    && r.DatumOdlaska > dolazak));
            if (slobodnaSoba == null) return BadRequest(new { poruka = "Nema slobodnih soba za simulaciju." });
            var recepcionerId = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value);

            var gost = new Gost
            {
                Ime = "Booking",
                Prezime = "Gost " + new Random().Next(100, 999),
                TipGosta = TipGosta.FizickoLice,
                Email = "guest@booking.com",
                TipDokumenta = "Booking",
                SlikaDokumenta = "",
                VrijemeKreiranja = DateTime.UtcNow,
                RecepcionerId = recepcionerId
            };
            _baza.Gosti.Add(gost);
            await _baza.SaveChangesAsync();

            var rez = new Rezervacija
            {
                SobaId = slobodnaSoba.IdSobe,
                DatumDolaska = dolazak,
                DatumOdlaska = odlazak,
                BrojOdraslih = Math.Min(2, slobodnaSoba.MaksimalnoGostiju),
                CijenaPoNoci = slobodnaSoba.CijenaPoNociBAM,
                UkupnaCijena = slobodnaSoba.CijenaPoNociBAM * 2,
                Status = StatusRezervacije.Potvrdjena,
                NacinRezervacije = NacinRezervacije.BookingCom,
                VrijemeKreiranja = DateTime.UtcNow,
                BrojRezervacije = "BKG-" + DateTime.Now.ToString("yyyyMMdd") + "-" + Random.Shared.Next(1000, 9999),
                RecepcionerId = recepcionerId
            };
            rez.EksterniBrojRezervacije = rez.BrojRezervacije;

            rez.GostiURezervaciji = new List<RezervacijaGost>
            {
                new RezervacijaGost { GostId = gost.IdGosta, JeGlavniGost = true }
            };

            _baza.Rezervacije.Add(rez);

            await _baza.SaveChangesAsync();
            await _logService.LogInfoAsync($"Simulirana Booking.com rezervacija {rez.BrojRezervacije}", "BookingWebhookController");

            return Ok(new { poruka = "Uspješno simulirana Booking rezervacija", rezervacija = rez.BrojRezervacije });
        }
        catch (Exception ex)
        {
            await _logService.LogGreskuAsync("Greška pri simulaciji booking rezervacije", ex, "BookingWebhookController");
            return StatusCode(500, new { poruka = "Došlo je do greške" });
        }
    }
}
