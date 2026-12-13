using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using receptionHubBackend.Controllers.Dtos;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Services;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;

namespace receptionHubBackend.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize] // ONLY AUTHENTICATED USERS (JWT)
public class ReceptionistController : ControllerBase
{
    private readonly ReceptionHubDbContext _db;
    private readonly ILogService _logService;
    private readonly IPasswordHasher<Receptionist> _passwordHasher;
    private readonly IMemoryCache _cache;

    public ReceptionistController(
        ReceptionHubDbContext db,
        ILogService logService,
        IPasswordHasher<Receptionist> passwordHasher,
        IMemoryCache cache)
    {
        _db = db;
        _logService = logService;
        _passwordHasher = passwordHasher;
        _cache = cache;
    }

    // Clears the cached user state - a role/status/password change applies to existing tokens right away
    private void ClearAuthCache(int id) => _cache.Remove(AuthenticationService.CacheKey(id));

    // GET ALL RECEPTIONISTS - ADMIN ONLY
    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<IEnumerable<ReceptionistDto>>> GetReceptionists()
    {
        try
        {
            var receptionists = await _db.Receptionists.AsNoTracking()
                .OrderBy(r => r.FirstName).ThenBy(r => r.LastName)
                .ToListAsync();

            var dtos = receptionists.Select(r => new ReceptionistDto
            {
                ReceptionistId = r.ReceptionistId,
                FirstName = r.FirstName,
                LastName = r.LastName,
                Username = r.Username,
                Email = r.Email,
                PhoneNumber = r.PhoneNumber,
                Role = r.Role.ToString(),
                IsActive = r.IsActive,
                AccountCreatedAt = r.AccountCreatedAt,
                LastLogin = r.LastLogin,
                ProfileImage = r.ProfileImage,
                Note = r.Note
            }).ToList();

            return Ok(dtos);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync(
                "Error loading receptionists", ex, "ReceptionistController"
            );
            return StatusCode(500, new { message = "Could not load the staff" });
        }
    }

    // GET ONE RECEPTIONIST - ADMIN OR THE RECEPTIONIST THEMSELVES
    [HttpGet("{id}")]
    [Authorize(Roles = "Admin,Receptionist")]
    public async Task<ActionResult<ReceptionistDto>> GetReceptionist(int id)
    {
        try
        {
            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            var currentRole = User.FindFirst(ClaimTypes.Role)?.Value;

            if (currentRole != "Admin" && currentUserId != id)
            {
                await _logService.LogWarningAsync($"Attempt to open another user's profile: ID {id}",
                "ReceptionistController"
                );
                return Forbid();
            }

            var receptionist = await _db.Receptionists.FindAsync(id);
            if (receptionist == null)
            {
                await _logService.LogWarningAsync(
                    $"Attempt to open a non-existent receptionist ID: {id}",
                    "ReceptionistController"
                );
                return NotFound(new { message = "Staff member not found" });
            }

            var restoreReceptionist = new ReceptionistDto
            {
                ReceptionistId = receptionist.ReceptionistId,
                FirstName = receptionist.FirstName,
                LastName = receptionist.LastName,
                Username = receptionist.Username,
                Email = receptionist.Email,
                PhoneNumber = receptionist.PhoneNumber,
                Role = receptionist.Role.ToString(),
                IsActive = receptionist.IsActive,
                AccountCreatedAt = receptionist.AccountCreatedAt,
                LastLogin = receptionist.LastLogin,
                ProfileImage = receptionist.ProfileImage,
                Note = receptionist.Note
            };

            return Ok(restoreReceptionist);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync(
                $"Error loading receptionist ID: {id}", ex,
                "ReceptionistController"
            );
            return StatusCode(500, new { message = "A database error occurred" });
        }
    }

    // CREATE RECEPTIONIST - ADMIN ONLY
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ReceptionistDto>> CreateReceptionist([FromBody] CreateReceptionistDto receptionistDto)
    {
        try
        {
            if (receptionistDto == null || !ModelState.IsValid)
            {
                return BadRequest(new { message = "Fill in all required fields", ModelState });
            }

            // Check whether the username already exists
            var exists = await _db.Receptionists
                .AnyAsync(r => r.Username == receptionistDto.Username);

            if (exists)
            {
                await _logService.LogWarningAsync(
                    $"Attempt to create a duplicate username: {receptionistDto.Username}",
                    "ReceptionistController"
                );
                return BadRequest(new { message = "This username already exists" });
            }

            // Check the email
            exists = !string.IsNullOrWhiteSpace(receptionistDto.Email) && await _db.Receptionists
                .AnyAsync(r => r.Email == receptionistDto.Email);

            if (exists)
            {
                await _logService.LogWarningAsync(
                    $"Attempt to create a duplicate email: {receptionistDto.Email}",
                    "ReceptionistController"
                );
                return BadRequest(new { message = "This email already exists" });
            }

            var newReceptionist = new Receptionist
            {
                FirstName = receptionistDto.FirstName,
                LastName = receptionistDto.LastName,
                Username = receptionistDto.Username.Trim(),
                Email = string.IsNullOrWhiteSpace(receptionistDto.Email) ? null : receptionistDto.Email.Trim(),
                PhoneNumber = receptionistDto.PhoneNumber,
                Role = receptionistDto.Role,
                IsActive = true,
                PasswordHash = _passwordHasher.HashPassword(new Receptionist(), receptionistDto.Password),
                ProfileImage = receptionistDto.ProfileImage,
                Note = receptionistDto.Note
            };

            _db.Receptionists.Add(newReceptionist);
            await _db.SaveChangesAsync();

            var resultReceptionist = new ReceptionistDto
            {
                ReceptionistId = newReceptionist.ReceptionistId,
                FirstName = newReceptionist.FirstName,
                LastName = newReceptionist.LastName,
                Username = newReceptionist.Username,
                Email = newReceptionist.Email,
                PhoneNumber = newReceptionist.PhoneNumber,
                Role = newReceptionist.Role.ToString(),
                IsActive = newReceptionist.IsActive,
                AccountCreatedAt = newReceptionist.AccountCreatedAt
            };

            await _logService.LogActionAsync(
                $"Created receptionist: {newReceptionist.Username} ({newReceptionist.Role})",
                int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0"),
                null
            );

            return CreatedAtAction(nameof(GetReceptionist), new { id = newReceptionist.ReceptionistId }, resultReceptionist);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync(
                "Error creating receptionist", ex,
                "ReceptionistController"
            );
            return StatusCode(500, new { message = "Could not create the record" });
        }
    }

    // PUT: UPDATE RECEPTIONIST - OWN PROFILE, OR ANY FOR ADMIN
    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,Receptionist")]
    public async Task<IActionResult> UpdateReceptionist(int id, [FromBody] UpdateReceptionistDto updateReceptionistDto)
    {
        try
        {
            if (updateReceptionistDto == null || !ModelState.IsValid)
            {
                return BadRequest(new { message = "Fill in all fields correctly", ModelState });
            }

            var receptionist = await _db.Receptionists.FindAsync(id);
            if (receptionist == null)
            {
                return NotFound(new { message = "Staff member not found" });
            }

            // AUTHORIZATION
            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            var currentRole = User.FindFirst(ClaimTypes.Role)?.Value;

            if (currentRole != "Admin" && currentUserId != id)
            {
                return Forbid();
            }

            if (!string.IsNullOrEmpty(updateReceptionistDto.Email) &&
                !new EmailAddressAttribute().IsValid(updateReceptionistDto.Email))
            {
                return BadRequest(new { message = "The email is not valid" });
            }

            if (!string.IsNullOrEmpty(updateReceptionistDto.Email) &&
                await _db.Receptionists.AnyAsync(r => r.Email == updateReceptionistDto.Email && r.ReceptionistId != id))
            {
                return BadRequest(new { message = "This email is used by another user" });
            }

            // An admin cannot remove their own admin rights or deactivate their own account (system lockout)
            if (currentUserId == id &&
                ((updateReceptionistDto.IsActive == false) ||
                 (updateReceptionistDto.Role.HasValue && updateReceptionistDto.Role != receptionist.Role)))
            {
                return BadRequest(new { message = "You cannot deactivate yourself or change your own role" });
            }

            // UPDATE DATA
            receptionist.FirstName = updateReceptionistDto.FirstName ?? receptionist.FirstName;
            receptionist.LastName = updateReceptionistDto.LastName ?? receptionist.LastName;
            receptionist.Email = updateReceptionistDto.Email ?? receptionist.Email;
            receptionist.PhoneNumber = updateReceptionistDto.PhoneNumber ?? receptionist.PhoneNumber;
            receptionist.ProfileImage = updateReceptionistDto.ProfileImage ?? receptionist.ProfileImage;
            receptionist.Note = updateReceptionistDto.Note ?? receptionist.Note;

            // ONLY ADMINS CAN CHANGE ROLE AND STATUS
            if (currentRole == "Admin")
            {
                if (updateReceptionistDto.Role.HasValue)
                    receptionist.Role = updateReceptionistDto.Role.Value;

                if (updateReceptionistDto.IsActive.HasValue)
                    receptionist.IsActive = updateReceptionistDto.IsActive.Value;
            }

            await _db.SaveChangesAsync();
            ClearAuthCache(id);

            await _logService.LogActionAsync(
                $"Updated details for: {receptionist.Username}",
                currentUserId,
                null
            );

            return Ok(new { message = "Details updated" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync(
                $"Error updating receptionist ID: {id}",
                ex,
                "ReceptionistController"
            );
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    // SEPARATE PASSWORD CHANGE
    [HttpPatch("{id}/change-password")]
    [Authorize(Roles = "Admin,Receptionist")]
    public async Task<IActionResult> ChangePassword(int id, [FromBody] ChangePasswordDto newPasswordDto)
    {
        try
        {
            if (newPasswordDto == null || !ModelState.IsValid)
            {
                return BadRequest(new { message = "Fill in all fields", ModelState });
            }

            var receptionist = await _db.Receptionists.FindAsync(id);
            if (receptionist == null)
            {
                return NotFound(new { message = "Staff member not found" });
            }

            // AUTHORIZATION
            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            var currentRoleName = User.FindFirst(ClaimTypes.Role)?.Value;

            if (currentRoleName != "Admin" && currentUserId != id)
            {
                return Forbid();
            }

            // AN ADMIN CAN CHANGE ANOTHER USER'S PASSWORD WITHOUT KNOWING IT - but their OWN password always needs the current one
            if (currentRoleName != "Admin" || currentUserId == id)
            {
                var result = _passwordHasher.VerifyHashedPassword(
                    receptionist,
                    receptionist.PasswordHash,
                    newPasswordDto.CurrentPassword
                );

                if (result == PasswordVerificationResult.Failed)
                {
                    await _logService.LogWarningAsync(
                        $"Wrong current password for user: {receptionist.Username}, ID: ${receptionist.ReceptionistId}",
                        "ReceptionistController"
                    );
                    return BadRequest(new { message = "The current password is wrong" });
                }
            }

            // SET THE NEW PASSWORD
            receptionist.PasswordHash = _passwordHasher.HashPassword(receptionist, newPasswordDto.NewPassword);

            await _db.SaveChangesAsync();
            ClearAuthCache(id);

            await _logService.LogActionAsync(
                $"Password changed for user: {receptionist.Username}",
                currentUserId,
                null
            );

            return Ok(new { message = "Password changed" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync(
                $"Error changing the password for ID: {id}",
                ex,
                "ReceptionistController"
            );
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    // DELETE RECEPTIONIST - ADMIN ONLY
    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteReceptionist(int id)
    {
        try
        {
            var receptionist = await _db.Receptionists.FindAsync(id);
            if (receptionist == null)
            {
                return NotFound(new { message = "Staff member not found" });
            }

            // USERS CANNOT DELETE THEMSELVES (AN ADMIN CANNOT DELETE THEIR OWN ACCOUNT)
            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            if (currentUserId == id)
            {
                return BadRequest(new { message = "You cannot delete yourself" });
            }

            // A receptionist who created reservations cannot be deleted (history) - they are deactivated instead
            var hasReservations = await _db.Reservations.AnyAsync(r => r.ReceptionistId == id);
            if (hasReservations)
            {
                receptionist.IsActive = false;
                await _db.SaveChangesAsync();
                ClearAuthCache(id);
                await _logService.LogActionAsync(
                    $"Deactivated receptionist (has reservation history): {receptionist.Username}",
                    currentUserId,
                    null
                );
                return Ok(new { message = "The staff member has reservation history, so they were deactivated instead of deleted" });
            }

            _db.Receptionists.Remove(receptionist);
            await _db.SaveChangesAsync();
            ClearAuthCache(id);

            await _logService.LogActionAsync(
                $"Deleted receptionist: {receptionist.Username}",
                currentUserId,
                null
            );

            return Ok(new { message = "Staff member deleted" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync(
                $"Error deleting receptionist ID: {id}",
                ex,
                "ReceptionistController"
            );
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }
}