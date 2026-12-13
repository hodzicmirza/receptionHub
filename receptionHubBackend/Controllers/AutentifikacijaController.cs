using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Controllers.Dtos;
using receptionHubBackend.Data;
using receptionHubBackend.Services;

namespace receptionHubBackend.Controllers;

[Route("api/[controller]")]
[ApiController]
public class AutentifikacijaController : ControllerBase
{
    private readonly IAuthenticationService _authService;
    private readonly ILogService _logService;
    private readonly ReceptionHubDbContext _baza;

    public AutentifikacijaController(
        IAuthenticationService authService,
        ILogService logService,
        ReceptionHubDbContext baza
    )
    {
        _authService = authService;
        _logService = logService;
        _baza = baza;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<TokenDto>> Login([FromBody] LoginDto loginDto)
    {
        if (loginDto == null || !ModelState.IsValid)
        {
            return BadRequest(new { poruka = "Popunite tražena polja" });
        }

        var token = await _authService.AutentifikujAsync(loginDto);

        if (token == null)
        {
            await _logService.LogUpozorenjeAsync(
                $"Neuspješan login za korisničko ime: {Skrati(loginDto.KorisnickoIme)}",
                "AutentifikacijaController"
            );
            return Unauthorized(new { poruka = "Pogrešno korisničko ime ili lozinka" });
        }

        await _logService.LogAkcijuAsync(
            $"Uspješan login: {token.Ime} {token.Prezime}",
            token.IdRecepcionera,
            null
        );
        return Ok(token);
    }

    // Vraća podatke o trenutno prijavljenom korisniku - frontend ga koristi za provjeru sesije
    [HttpGet("ja")]
    [Authorize]
    public async Task<IActionResult> Ja()
    {
        var id = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var korisnik = await _baza
            .Recepcioneri.AsNoTracking()
            .Where(r => r.IdRecepcionera == id)
            .Select(r => new
            {
                r.IdRecepcionera,
                r.Ime,
                r.Prezime,
                r.KorisnickoIme,
                Pozicija = r.Pozicija.ToString(),
            })
            .FirstOrDefaultAsync();

        return korisnik == null ? Unauthorized() : Ok(korisnik);
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout()
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        await _logService.LogAkcijuAsync(
            "Korisnik se odjavio",
            int.TryParse(userId, out int id) ? id : null,
            null
        );
        return Ok(new { poruka = "Uspješno odjavljeni" });
    }

    private static string Skrati(string? s) =>
        string.IsNullOrEmpty(s) ? "nepoznato" : (s.Length > 50 ? s[..50] : s);
}
