using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace receptionHubBackend.Controllers;

public static class SistemskePostavke 
{
    public static bool BookingSyncEnabled { get; set; } = false;
}

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class PostavkeController : ControllerBase
{
    [HttpGet("booking-status")]
    public IActionResult GetStatus()
    {
        return Ok(new { enabled = SistemskePostavke.BookingSyncEnabled });
    }

    [HttpPost("toggle-booking")]
    [Authorize(Roles = "Admin")]
    public IActionResult Toggle([FromBody] ToggleRequest req)
    {
        SistemskePostavke.BookingSyncEnabled = req.Enabled;
        return Ok(new { enabled = SistemskePostavke.BookingSyncEnabled });
    }
}

public class ToggleRequest 
{
    public bool Enabled { get; set; }
}
