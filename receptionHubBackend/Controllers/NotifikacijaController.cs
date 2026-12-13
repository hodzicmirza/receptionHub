using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Data;
using receptionHubBackend.Models;

namespace receptionHubBackend.Controllers;

/// <summary>
/// Notifikacije čita frontend. Dnevne notifikacije (dolasci/odlasci) generiše
/// RoomStatusBackgroundService - GET zahtjev više NE mijenja podatke u bazi.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotifikacijaController : ControllerBase
{
    private readonly ReceptionHubDbContext _context;

    public NotifikacijaController(ReceptionHubDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Notifikacija>>> GetNotifikacije()
    {
        return await _context
            .Notifikacije.AsNoTracking()
            .OrderByDescending(n => n.DatumKreiranja)
            .Take(50)
            .ToListAsync();
    }

    [HttpGet("neprocitane")]
    public async Task<ActionResult<int>> GetNeprocitaneCount()
    {
        return await _context.Notifikacije.CountAsync(n => !n.Procitana);
    }

    [HttpPut("{id:int}/procitaj")]
    public async Task<IActionResult> OznaciKaoProcitano(int id)
    {
        var izmijenjeno = await _context
            .Notifikacije.Where(n => n.Id == id)
            .ExecuteUpdateAsync(s => s.SetProperty(n => n.Procitana, true));

        return izmijenjeno == 0 ? NotFound() : NoContent();
    }

    [HttpPut("procitaj-sve")]
    public async Task<IActionResult> OznaciSveKaoProcitano()
    {
        await _context
            .Notifikacije.Where(n => !n.Procitana)
            .ExecuteUpdateAsync(s => s.SetProperty(n => n.Procitana, true));

        return NoContent();
    }
}
