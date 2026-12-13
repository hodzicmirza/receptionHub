using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace receptionHubBackend.Controllers;

public static class SystemSettings 
{
    public static bool BookingSyncEnabled { get; set; } = false;
}

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class SettingsController : ControllerBase
{
    [HttpGet("booking-status")]
    public IActionResult GetStatus()
    {
        return Ok(new { enabled = SystemSettings.BookingSyncEnabled });
    }

    [HttpPost("toggle-booking")]
    [Authorize(Roles = "Admin")]
    public IActionResult Toggle([FromBody] ToggleRequest req)
    {
        SystemSettings.BookingSyncEnabled = req.Enabled;
        return Ok(new { enabled = SystemSettings.BookingSyncEnabled });
    }
}

public class ToggleRequest 
{
    public bool Enabled { get; set; }
}
