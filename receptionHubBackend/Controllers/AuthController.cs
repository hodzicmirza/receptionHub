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
public class AuthController : ControllerBase
{
    private readonly IAuthenticationService _authService;
    private readonly ILogService _logService;
    private readonly ReceptionHubDbContext _db;

    public AuthController(
        IAuthenticationService authService,
        ILogService logService,
        ReceptionHubDbContext db
    )
    {
        _authService = authService;
        _logService = logService;
        _db = db;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<TokenDto>> Login([FromBody] LoginDto loginDto)
    {
        if (loginDto == null || !ModelState.IsValid)
        {
            return BadRequest(new { message = "Fill in the required fields" });
        }

        var token = await _authService.AuthenticateAsync(loginDto);

        if (token == null)
        {
            await _logService.LogWarningAsync(
                $"Failed login for username: {Truncate(loginDto.Username)}",
                "AuthController"
            );
            return Unauthorized(new { message = "Wrong username or password" });
        }

        await _logService.LogActionAsync(
            $"Successful login: {token.FirstName} {token.LastName}",
            token.ReceptionistId,
            null
        );
        return Ok(token);
    }

    // Returns the signed-in user - the frontend uses it to check the session
    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var id = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
        var user = await _db
            .Receptionists.AsNoTracking()
            .Where(r => r.ReceptionistId == id)
            .Select(r => new
            {
                r.ReceptionistId,
                r.FirstName,
                r.LastName,
                r.Username,
                Role = r.Role.ToString(),
            })
            .FirstOrDefaultAsync();

        return user == null ? Unauthorized() : Ok(user);
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout()
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        await _logService.LogActionAsync(
            "User signed out",
            int.TryParse(userId, out int id) ? id : null,
            null
        );
        return Ok(new { message = "Signed out" });
    }

    private static string Truncate(string? s) =>
        string.IsNullOrEmpty(s) ? "unknown" : (s.Length > 50 ? s[..50] : s);
}
