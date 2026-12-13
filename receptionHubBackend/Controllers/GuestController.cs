using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Controllers.Dtos;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;
using receptionHubBackend.Services;
using System.ComponentModel.DataAnnotations;
using System.Security.Claims;

namespace receptionHubBackend.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class GuestController : ControllerBase
{
    private readonly ReceptionHubDbContext _db;
    private readonly ILogService _logService;

    public GuestController(ReceptionHubDbContext db, ILogService logService)
    {
        _db = db;
        _logService = logService;
    }

    [HttpGet]
    public async Task<ActionResult<object>> GetGuests(
        [FromQuery] int page = 1,
        [FromQuery] int perPage = 20,
        [FromQuery] string? sortBy = "createdAt",
        [FromQuery] string? direction = "desc",
        [FromQuery] string? search = null,
        [FromQuery] GuestType? guestType = null,
        [FromQuery] bool? vip = null)
    {
        try
        {
            page = Math.Max(1, page);
            perPage = Math.Clamp(perPage, 1, 200);
            var query = _db.Guests.AsNoTracking().AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var p = "%" + EscapeLike(search.Trim()) + "%";
                query = query.Where(g =>
                    EF.Functions.ILike(g.FirstName ?? "", p) ||
                    EF.Functions.ILike(g.LastName ?? "", p) ||
                    EF.Functions.ILike((g.FirstName ?? "") + " " + (g.LastName ?? ""), p) ||
                    EF.Functions.ILike(g.CompanyName ?? "", p) ||
                    EF.Functions.ILike(g.PhoneNumber ?? "", p) ||
                    EF.Functions.ILike(g.Email ?? "", p) ||
                    EF.Functions.ILike(g.Country ?? "", p)
                );
            }

            if (guestType.HasValue)
                query = query.Where(g => g.GuestType == guestType.Value);

            if (vip.HasValue)
                query = query.Where(g => g.IsVip == vip.Value);

            query = sortBy?.ToLower() switch
            {
                "firstName" => direction == "asc" ? query.OrderBy(g => g.FirstName) : query.OrderByDescending(g => g.FirstName),
                "lastName" => direction == "asc" ? query.OrderBy(g => g.LastName) : query.OrderByDescending(g => g.LastName),
                "country" => direction == "asc" ? query.OrderBy(g => g.Country) : query.OrderByDescending(g => g.Country),
                "vip" => direction == "asc" ? query.OrderBy(g => g.IsVip) : query.OrderByDescending(g => g.IsVip),
                _ => direction == "asc" ? query.OrderBy(g => g.CreatedAt) : query.OrderByDescending(g => g.CreatedAt)
            };

            var total = await query.CountAsync();

            var guests = await query
                .Skip((page - 1) * perPage)
                .Take(perPage)
                .Select(g => new GuestDto
                {
                    GuestId = g.GuestId,
                    FirstName = g.FirstName,
                    LastName = g.LastName,
                    GuestType = g.GuestType,
                    CompanyName = g.CompanyName,
                    ContactPerson = g.ContactPerson,
                    PhoneNumber = g.PhoneNumber,
                    Email = g.Email,
                    Country = g.Country,
                    DocumentType = g.DocumentType,
                    // The document image (base64, up to ~1 MB per guest) is NOT sent in the list -
                    // it is loaded one at a time via /api/Guest/{id}/document
                    HasDocument = g.DocumentImage != null && g.DocumentImage != "",
                    IsVip = g.IsVip,
                    ExtraInfo = g.ExtraInfo,
                    CreatedAt = g.CreatedAt,
                    ReceptionistId = g.ReceptionistId,
                    ReservationCount = g.GuestReservations.Count
                })
                .ToListAsync();

            await _logService.LogInfoAsync(
                $"Viewed guests (page {page}, {guests.Count} records, search: '{search ?? "without"}')",
                "GuestController"
            );

            return Ok(new
            {
                data = guests,
                total,
                page,
                perPage,
                totalPages = (int)Math.Ceiling(total / (double)perPage)
            });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error loading guests", ex, "GuestController");
            return StatusCode(500, new { message = "Could not load the guests" });
        }
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<GuestDto>> GetGuest(int id)
    {
        try
        {
            var guest = await _db.Guests.AsNoTracking().FirstOrDefaultAsync(g => g.GuestId == id);

            if (guest == null)
            {
                return NotFound(new { message = "Guest not found" });
            }

            var reservationCount = await _db.ReservationGuests.CountAsync(rg => rg.GuestId == id);

            var guestDto = new GuestDto
            {
                GuestId = guest.GuestId,
                FirstName = guest.FirstName,
                LastName = guest.LastName,
                GuestType = guest.GuestType,
                CompanyName = guest.CompanyName,
                ContactPerson = guest.ContactPerson,
                PhoneNumber = guest.PhoneNumber,
                Email = guest.Email,
                Country = guest.Country,
                DocumentType = guest.DocumentType,
                DocumentImage = guest.DocumentImage,
                IsVip = guest.IsVip,
                ExtraInfo = guest.ExtraInfo,
                CreatedAt = guest.CreatedAt,
                ReceptionistId = guest.ReceptionistId,
                HasDocument = !string.IsNullOrEmpty(guest.DocumentImage),
                ReservationCount = reservationCount
            };

            await _logService.LogInfoAsync($"Viewed guest ID: {id}", "GuestController");

            return Ok(guestDto);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error loading guest ID: {id}", ex, "GuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpGet("search")]
    public async Task<ActionResult<IEnumerable<GuestDto>>> SearchGuests(
        [FromQuery] string term,
        [FromQuery] bool includeArchived = false)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(term) || term.Length < 2)
            {
                return BadRequest(new { message = "The search term must have at least 2 characters" });
            }

            var p = "%" + EscapeLike(term.Trim()) + "%";

            var guests = await _db.Guests.AsNoTracking()
                .Where(g => g.DocumentType != "Companion")
                .Where(g =>
                    EF.Functions.ILike(g.FirstName ?? "", p) ||
                    EF.Functions.ILike(g.LastName ?? "", p) ||
                    EF.Functions.ILike((g.FirstName ?? "") + " " + (g.LastName ?? ""), p) ||
                    EF.Functions.ILike(g.CompanyName ?? "", p) ||
                    EF.Functions.ILike(g.PhoneNumber ?? "", p) ||
                    EF.Functions.ILike(g.Email ?? "", p))
                .OrderByDescending(g => g.IsVip).ThenBy(g => g.LastName)
                .Select(g => new GuestDto
                {
                    GuestId = g.GuestId,
                    FirstName = g.FirstName,
                    LastName = g.LastName,
                    GuestType = g.GuestType,
                    CompanyName = g.CompanyName,
                    ContactPerson = g.ContactPerson,
                    PhoneNumber = g.PhoneNumber,
                    Email = g.Email,
                    Country = g.Country,
                    DocumentType = g.DocumentType,
                    HasDocument = g.DocumentImage != null && g.DocumentImage != "",
                    IsVip = g.IsVip
                })
                .Take(20)
                .ToListAsync();

            return Ok(guests);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error searching guests", ex, "GuestController");
            return StatusCode(500, new { message = "The search failed" });
        }
    }

    [HttpGet("vip")]
    public async Task<ActionResult<IEnumerable<GuestDto>>> GetVipGuests()
    {
        try
        {
            var vipGuests = await _db.Guests
                .Where(g => g.IsVip)
                .Select(g => new GuestDto
                {
                    GuestId = g.GuestId,
                    FirstName = g.FirstName,
                    LastName = g.LastName,
                    GuestType = g.GuestType,
                    CompanyName = g.CompanyName,
                    PhoneNumber = g.PhoneNumber,
                    Email = g.Email,
                    Country = g.Country,
                    ExtraInfo = g.ExtraInfo
                })
                .ToListAsync();

            return Ok(vipGuests);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error loading VIP guests", ex, "GuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpGet("stats")]
    public async Task<ActionResult<GuestStatsDto>> GuestStats()
    {
        try
        {
            var today = HotelTime.StartOfDayUtc(HotelTime.Today);
            var monthStart = HotelTime.StartOfDayUtc(new DateTime(HotelTime.Today.Year, HotelTime.Today.Month, 1));
            var topCountries = await _db.Guests
            .Where(g => g.Country != null)
            .GroupBy(g => g.Country)
            .Select(g => new CountryStats
            {
                Country = g.Key!,
                Number = g.Count()
            })
            .OrderByDescending(x => x.Number)
            .Take(5)
            .ToListAsync();

            var stats = new GuestStatsDto()
            {
                Total = await _db.Guests.CountAsync(),
                Today = await _db.Guests.CountAsync(g => g.CreatedAt >= today),
                ThisMonth = await _db.Guests.CountAsync(g => g.CreatedAt >= monthStart),
                Individuals = await _db.Guests.CountAsync(g => g.GuestType == GuestType.Individual),
                Companies = await _db.Guests.CountAsync(g => g.GuestType == GuestType.Company),
                VIP = await _db.Guests.CountAsync(g => g.IsVip),
                TopCountries = topCountries
            };

            return Ok(stats);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error loading guest stats", ex, "GuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpPost]
    public async Task<ActionResult<GuestDto>> CreateGuest([FromBody] CreateGuestDto guestDto)
    {
        try
        {
            if (guestDto == null || !ModelState.IsValid)
            {
                return BadRequest(new { message = "Fill in all required fields", ModelState });
            }

            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            if (guestDto.GuestType == GuestType.Individual)
            {
                if (string.IsNullOrWhiteSpace(guestDto.FirstName) || string.IsNullOrWhiteSpace(guestDto.LastName))
                {
                    return BadRequest(new { message = "First and last name are required for individuals" });
                }
            }
            else
            {
                if (string.IsNullOrWhiteSpace(guestDto.CompanyName))
                {
                    return BadRequest(new { message = "The company name is required for companies" });
                }
            }

            if (string.IsNullOrWhiteSpace(guestDto.PhoneNumber) && string.IsNullOrWhiteSpace(guestDto.Email))
            {
                return BadRequest(new { message = "Enter at least a phone number or an email" });
            }

            var documentError = ValidateDocument(guestDto.DocumentImage);
            if (documentError != null)
            {
                return BadRequest(new { message = documentError });
            }

            var newGuest = new Guest
            {
                GuestType = guestDto.GuestType,
                FirstName = guestDto.FirstName,
                LastName = guestDto.LastName,
                CompanyName = guestDto.CompanyName,
                ContactPerson = guestDto.ContactPerson,
                PhoneNumber = guestDto.PhoneNumber,
                Email = guestDto.Email,
                Country = guestDto.Country,
                DocumentType = guestDto.DocumentType,
                DocumentImage = guestDto.DocumentImage,
                IsVip = guestDto.IsVip,
                ExtraInfo = guestDto.ExtraInfo,
                ReceptionistId = currentUserId
            };

            _db.Guests.Add(newGuest);
            await _db.SaveChangesAsync();

            var resultDto = new GuestDto
            {
                GuestId = newGuest.GuestId,
                FirstName = newGuest.FirstName,
                LastName = newGuest.LastName,
                GuestType = newGuest.GuestType,
                CompanyName = newGuest.CompanyName,
                ContactPerson = newGuest.ContactPerson,
                PhoneNumber = newGuest.PhoneNumber,
                Email = newGuest.Email,
                Country = newGuest.Country,
                DocumentType = newGuest.DocumentType,
                HasDocument = !string.IsNullOrEmpty(newGuest.DocumentImage),
                IsVip = newGuest.IsVip,
                CreatedAt = newGuest.CreatedAt,
                ReceptionistId = newGuest.ReceptionistId
            };

            await _logService.LogActionAsync(
                $"Created guest: {(newGuest.GuestType == GuestType.Individual ? $"{newGuest.FirstName} {newGuest.LastName}" : newGuest.CompanyName)}",
                currentUserId,
                newGuest.GuestId
            );

            return CreatedAtAction(nameof(GetGuest), new { id = newGuest.GuestId }, resultDto);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error creating guest", ex, "GuestController");
            return StatusCode(500, new { message = "Could not create the guest" });
        }
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateGuest(int id, [FromBody] UpdateGuestDto guestDto)
    {
        try
        {
            if (guestDto == null || !ModelState.IsValid)
            {
                return BadRequest(new { message = "Fill in all fields correctly", ModelState });
            }

            var guest = await _db.Guests.FindAsync(id);
            if (guest == null)
            {
                return NotFound(new { message = "Guest not found" });
            }

            if (!string.IsNullOrEmpty(guestDto.Email) && !new EmailAddressAttribute().IsValid(guestDto.Email))
            {
                return BadRequest(new { message = "The email is not valid" });
            }

            if (guestDto.DocumentImage != null)
            {
                var documentError = ValidateDocument(guestDto.DocumentImage);
                if (documentError != null)
                {
                    return BadRequest(new { message = documentError });
                }
            }

            guest.FirstName = guestDto.FirstName ?? guest.FirstName;
            guest.LastName = guestDto.LastName ?? guest.LastName;
            guest.CompanyName = guestDto.CompanyName ?? guest.CompanyName;
            guest.ContactPerson = guestDto.ContactPerson ?? guest.ContactPerson;
            guest.PhoneNumber = guestDto.PhoneNumber ?? guest.PhoneNumber;
            guest.Email = guestDto.Email ?? guest.Email;
            guest.Country = guestDto.Country ?? guest.Country;
            guest.DocumentType = guestDto.DocumentType ?? guest.DocumentType;
            guest.DocumentImage = guestDto.DocumentImage ?? guest.DocumentImage;
            guest.IsVip = guestDto.IsVip ?? guest.IsVip;
            guest.ExtraInfo = guestDto.ExtraInfo ?? guest.ExtraInfo;
            guest.UpdatedAt = DateTime.UtcNow;

            await _db.SaveChangesAsync();

            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            await _logService.LogActionAsync(
                $"Updated guest ID: {id}",
                currentUserId,
                id
            );

            return Ok(new { message = "Details updated" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error updating guest ID: {id}", ex, "GuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpPatch("{id}/vip")]
    public async Task<IActionResult> SetVip(int id, [FromBody] ChangeVipStatusDto vipStatus)
    {
        try
        {
            var guest = await _db.Guests.FindAsync(id);
            if (guest == null)
            {
                return NotFound(new { message = "Guest not found" });
            }

            guest.IsVip = vipStatus.VipStatus;
            await _db.SaveChangesAsync();

            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            await _logService.LogActionAsync(
                $"Guest ID: {id} {(vipStatus.VipStatus ? "marked as VIP" : "VIP status removed")}",
                currentUserId,
                id
            );

            return Ok(new { message = vipStatus.VipStatus ? "Guest marked as VIP" : "Guest's VIP status removed" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error changing VIP status for guest ID: {id}", ex, "GuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteGuest(int id)
    {
        try
        {
            var guest = await _db.Guests
                .Include(g => g.GuestReservations)
                .FirstOrDefaultAsync(g => g.GuestId == id);

            if (guest == null)
            {
                return NotFound(new { message = "Guest not found" });
            }

            if (guest.GuestReservations != null && guest.GuestReservations.Any())
            {
                return BadRequest(new { message = "You cannot delete a guest who has active reservations" });
            }

            _db.Guests.Remove(guest);
            await _db.SaveChangesAsync();

            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            await _logService.LogActionAsync(
                $"Deleted guest ID: {id}",
                currentUserId,
                id
            );

            return Ok(new { message = "Guest deleted" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error deleting guest ID: {id}", ex, "GuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpPost("{id}/archive")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ArchiveGuest(int id)
    {
        try
        {
            var guest = await _db.Guests
                .Include(g => g.GuestReservations)
                .FirstOrDefaultAsync(g => g.GuestId == id);

            if (guest == null)
            {
                return NotFound(new { message = "Guest not found" });
            }

            if (guest.GuestReservations != null && guest.GuestReservations.Any())
            {
                return BadRequest(new { message = "You cannot archive a guest who has active reservations" });
            }

            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");
            var archiveService = HttpContext.RequestServices.GetRequiredService<IArchiveService>();

            var success = await archiveService.ArchiveGuestAsync(id, currentUserId);

            if (!success)
                return BadRequest(new { message = "Archiving failed" });

            return Ok(new { message = "Guest archived" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error archiving guest ID: {id}", ex, "GuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpGet("pdf/{id}")]
    public async Task<IActionResult> GenerateGuestPdf(int id)
    {
        try
        {
            var guest = await _db.Guests
                .Include(g => g.GuestReservations)
                .FirstOrDefaultAsync(g => g.GuestId == id);

            if (guest == null)
            {
                return NotFound(new { message = "Guest not found" });
            }

            var pdfService = HttpContext.RequestServices.GetRequiredService<IPdfService>();
            var pdfBytes = await pdfService.GenerateGuestPdfAsync(guest);

            return File(pdfBytes, "application/pdf", $"guest_{id}_{DateTime.Now:yyyyMMdd}.pdf");
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error generating the PDF for guest ID: {id}", ex, "GuestController");
            return StatusCode(500, new { message = "Could not generate the PDF" });
        }
    }

    [HttpGet("list-pdf")]
    public async Task<IActionResult> GenerateGuestListPdf(
        [FromQuery] string? search = null,
        [FromQuery] GuestType? guestType = null)
    {
        try
        {
            var query = _db.Guests.AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                search = search.ToLower();
                query = query.Where(g =>
                    (g.FirstName != null && g.FirstName.ToLower().Contains(search)) ||
                    (g.LastName != null && g.LastName.ToLower().Contains(search)) ||
                    (g.CompanyName != null && g.CompanyName.ToLower().Contains(search)) ||
                    (g.PhoneNumber != null && g.PhoneNumber.Contains(search)));
            }

            if (guestType.HasValue)
                query = query.Where(g => g.GuestType == guestType.Value);

            // Without the document image - the PDF does not use it, and it is megabytes of data
            var guests = await query.AsNoTracking()
                .OrderBy(g => g.LastName).ThenBy(g => g.FirstName)
                .Select(g => new Guest
                {
                    GuestId = g.GuestId, GuestType = g.GuestType, FirstName = g.FirstName, LastName = g.LastName,
                    CompanyName = g.CompanyName, ContactPerson = g.ContactPerson, PhoneNumber = g.PhoneNumber,
                    Email = g.Email, Country = g.Country, DocumentType = g.DocumentType, DocumentImage = "",
                    IsVip = g.IsVip, ExtraInfo = g.ExtraInfo, CreatedAt = g.CreatedAt,
                    ReceptionistId = g.ReceptionistId
                })
                .ToListAsync();
            var pdfService = HttpContext.RequestServices.GetRequiredService<IPdfService>();
            var pdfBytes = await pdfService.GenerateGuestListPdfAsync(guests);

            return File(pdfBytes, "application/pdf", $"guest_list_{DateTime.Now:yyyyMMdd}.pdf");
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error generating the guest list PDF", ex, "GuestController");
            return StatusCode(500, new { message = "Could not generate the PDF" });
        }
    }

    // Document image of a single guest (lazy load - not sent in the list)
    [HttpGet("{id:int}/document")]
    public async Task<IActionResult> GetDocument(int id)
    {
        var document = await _db.Guests.AsNoTracking()
            .Where(g => g.GuestId == id)
            .Select(g => new { g.DocumentType, g.DocumentImage })
            .FirstOrDefaultAsync();

        if (document == null || string.IsNullOrEmpty(document.DocumentImage))
        {
            return NotFound(new { message = "The guest has no document attached" });
        }

        await _logService.LogActionAsync($"Viewed document of guest ID: {id}", null, id);
        return Ok(new { documentType = document.DocumentType, documentImage = document.DocumentImage });
    }

    private const int MaxDocumentBase64 = 8 * 1024 * 1024; // ~6 MB file

    /// <summary>Only data URLs of images and PDFs of a reasonable size are allowed.</summary>
    internal static string? ValidateDocument(string? dataUrl)
    {
        if (string.IsNullOrEmpty(dataUrl))
            return null;
        if (dataUrl.Length > MaxDocumentBase64)
            return "The document image is too large (max ~6 MB)";
        var allowed = new[] { "data:image/jpeg;base64,", "data:image/png;base64,", "data:image/webp;base64,", "data:image/gif;base64,", "data:application/pdf;base64," };
        if (!allowed.Any(p => dataUrl.StartsWith(p, StringComparison.OrdinalIgnoreCase)))
            return "The document must be an image (JPG, PNG, WEBP) or a PDF";
        return null;
    }

    private static string EscapeLike(string s) =>
        s.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
}
