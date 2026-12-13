using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Controllers.Dtos;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;
using receptionHubBackend.Services;

namespace receptionHubBackend.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class ReservationGuestController : ControllerBase
{
    private readonly ReceptionHubDbContext _db;
    private readonly ILogService _logService;

    public ReservationGuestController(ReceptionHubDbContext db, ILogService logService)
    {
        _db = db;
        _logService = logService;
    }

    // GET: api/reservationguest/reservation/{reservationId} - All guests on a reservation
    [HttpGet("reservation/{reservationId}")]
    public async Task<ActionResult<IEnumerable<ReservationGuestDto>>> GetReservationGuests(int reservationId)
    {
        try
        {
            var reservation = await _db.Reservations
                .FirstOrDefaultAsync(r => r.ReservationId == reservationId);

            if (reservation == null)
            {
                return NotFound(new { message = "Reservation not found" });
            }

            var guests = await _db.ReservationGuests
                .Include(rg => rg.Guest)
                .Include(rg => rg.Reservation)
                .Where(rg => rg.ReservationId == reservationId)
                .Select(rg => new ReservationGuestDto
                {
                    Id = rg.Id,
                    ReservationId = rg.ReservationId,
                    GuestId = rg.GuestId,
                    GuestFirstName = rg.Guest != null && rg.Guest.GuestType == GuestType.Individual
                        ? $"{rg.Guest.FirstName} {rg.Guest.LastName}"
                        : null,
                    CompanyName = rg.Guest != null && rg.Guest.GuestType == GuestType.Company
                        ? rg.Guest.CompanyName
                        : null,
                    IsMainGuest = rg.IsMainGuest,
                    SpecialNotes = rg.SpecialNotes,
                    ReservationNumber = rg.Reservation != null ? rg.Reservation.ReservationNumber : null
                })
                .ToListAsync();

            return Ok(guests);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error loading guests of reservation ID: {reservationId}", ex, "ReservationGuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    // GET: api/reservationguest/guest/{guestId} - All reservations of a guest
    [HttpGet("guest/{guestId}")]
    public async Task<ActionResult<IEnumerable<ReservationGuestDto>>> GetGuestReservations(int guestId)
    {
        try
        {
            var guest = await _db.Guests.FindAsync(guestId);
            if (guest == null)
            {
                return NotFound(new { message = "Guest not found" });
            }

            var reservations = await _db.ReservationGuests
                .Include(rg => rg.Reservation)
                .Include(rg => rg.Guest)
                .Where(rg => rg.GuestId == guestId)
                .Select(rg => new ReservationGuestDto
                {
                    Id = rg.Id,
                    ReservationId = rg.ReservationId,
                    GuestId = rg.GuestId,
                    GuestFirstName = rg.Guest != null && rg.Guest.GuestType == GuestType.Individual
                        ? $"{rg.Guest.FirstName} {rg.Guest.LastName}"
                        : null,
                    CompanyName = rg.Guest != null && rg.Guest.GuestType == GuestType.Company
                        ? rg.Guest.CompanyName
                        : null,
                    IsMainGuest = rg.IsMainGuest,
                    SpecialNotes = rg.SpecialNotes,
                    ReservationNumber = rg.Reservation != null ? rg.Reservation.ReservationNumber : null
                })
                .ToListAsync();

            return Ok(reservations);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error loading reservations of guest ID: {guestId}", ex, "ReservationGuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    // GET: api/reservationguest/{id} - One link
    [HttpGet("{id}")]
    public async Task<ActionResult<ReservationGuestDto>> GetLink(int id)
    {
        try
        {
            var link = await _db.ReservationGuests
                .Include(rg => rg.Guest)
                .Include(rg => rg.Reservation)
                .FirstOrDefaultAsync(rg => rg.Id == id);

            if (link == null)
            {
                return NotFound(new { message = "Link not found" });
            }

            var dto = new ReservationGuestDto
            {
                Id = link.Id,
                ReservationId = link.ReservationId,
                GuestId = link.GuestId,
                GuestFirstName = link.Guest != null && link.Guest.GuestType == GuestType.Individual
                    ? $"{link.Guest.FirstName} {link.Guest.LastName}"
                    : null,
                CompanyName = link.Guest != null && link.Guest.GuestType == GuestType.Company
                    ? link.Guest.CompanyName
                    : null,
                IsMainGuest = link.IsMainGuest,
                SpecialNotes = link.SpecialNotes,
                ReservationNumber = link.Reservation?.ReservationNumber
            };

            return Ok(dto);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error loading link ID: {id}", ex, "ReservationGuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    // POST: api/reservationguest - Add a guest to a reservation
    [HttpPost]
    public async Task<ActionResult<ReservationGuestDto>> AddGuestToReservation([FromBody] CreateReservationGuestDto createDto)
    {
        try
        {
            if (createDto == null || !ModelState.IsValid)
            {
                return BadRequest(new { message = "Fill in all required fields", ModelState });
            }

            // Check that the reservation exists
            var reservation = await _db.Reservations.FindAsync(createDto.ReservationId);
            if (reservation == null)
            {
                return NotFound(new { message = "Reservation not found" });
            }

            // Check that the guest exists
            var guest = await _db.Guests.FindAsync(createDto.GuestId);
            if (guest == null)
            {
                return NotFound(new { message = "Guest not found" });
            }

            // Check whether the guest is already on this reservation
            var exists = await _db.ReservationGuests
                .AnyAsync(rg => rg.ReservationId == createDto.ReservationId && rg.GuestId == createDto.GuestId);

            if (exists)
            {
                return BadRequest(new { message = "This guest is already on the reservation" });
            }

            // If this is the main guest, check whether a main guest already exists
            if (createDto.IsMainGuest)
            {
                var hasMain = await _db.ReservationGuests
                    .AnyAsync(rg => rg.ReservationId == createDto.ReservationId && rg.IsMainGuest);

                if (hasMain)
                {
                    return BadRequest(new { message = "This reservation already has a main guest" });
                }
            }

            var newLink = new ReservationGuest
            {
                ReservationId = createDto.ReservationId,
                GuestId = createDto.GuestId,
                IsMainGuest = createDto.IsMainGuest,
                SpecialNotes = createDto.SpecialNotes
            };

            _db.ReservationGuests.Add(newLink);
            await _db.SaveChangesAsync();

            await _logService.LogActionAsync(
                $"Guest ID: {createDto.GuestId} added to reservation ID: {createDto.ReservationId}",
                0,  // The current user's ID can be added here
                createDto.GuestId
            );

            return CreatedAtAction(nameof(GetLink), new { id = newLink.Id }, new ReservationGuestDto
            {
                Id = newLink.Id,
                ReservationId = newLink.ReservationId,
                GuestId = newLink.GuestId,
                IsMainGuest = newLink.IsMainGuest,
                SpecialNotes = newLink.SpecialNotes
            });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error adding a guest to the reservation", ex, "ReservationGuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    // PUT: api/reservationguest/{id} - Update a link
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateLink(int id, [FromBody] UpdateReservationGuestDto updateDto)
    {
        try
        {
            if (updateDto == null || !ModelState.IsValid)
            {
                return BadRequest(new { message = "Fill in all fields correctly", ModelState });
            }

            var link = await _db.ReservationGuests.FindAsync(id);
            if (link == null)
            {
                return NotFound(new { message = "Link not found" });
            }

            // Update the fields
            if (updateDto.IsMainGuest.HasValue)
            {
                // When setting a new main guest, check whether another main guest exists
                if (updateDto.IsMainGuest.Value && !link.IsMainGuest)
                {
                    var hasMain = await _db.ReservationGuests
                        .AnyAsync(rg => rg.ReservationId == link.ReservationId
                                   && rg.IsMainGuest
                                   && rg.Id != id);

                    if (hasMain)
                    {
                        return BadRequest(new { message = "This reservation already has a main guest" });
                    }
                }
                link.IsMainGuest = updateDto.IsMainGuest.Value;
            }

            if (updateDto.SpecialNotes != null)
            {
                link.SpecialNotes = updateDto.SpecialNotes;
            }

            await _db.SaveChangesAsync();

            await _logService.LogActionAsync(
                $"Updated link ID: {id}",
                0,  // The current user's ID can be added here
                link.GuestId
            );

            return Ok(new { message = "Link updated" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error updating link ID: {id}", ex, "ReservationGuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    // PATCH: api/reservationguest/{id}/main-guest - Set as the main guest
    [HttpPatch("{id}/main-guest")]
    public async Task<IActionResult> SetMainGuest(int id)
    {
        try
        {
            var link = await _db.ReservationGuests.FindAsync(id);
            if (link == null)
            {
                return NotFound(new { message = "Link not found" });
            }

            // Remove the current main guest, if any
            var currentMain = await _db.ReservationGuests
                .FirstOrDefaultAsync(rg => rg.ReservationId == link.ReservationId && rg.IsMainGuest);

            if (currentMain != null)
            {
                currentMain.IsMainGuest = false;
            }

            link.IsMainGuest = true;
            await _db.SaveChangesAsync();

            await _logService.LogActionAsync(
                $"Guest ID: {link.GuestId} set as main guest of reservation ID: {link.ReservationId}",
                0,
                link.GuestId
            );

            return Ok(new { message = "Main guest set" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error setting the main guest for link ID: {id}", ex, "ReservationGuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    // DELETE: api/reservationguest/{id} - Remove a guest from a reservation
    [HttpDelete("{id}")]
    public async Task<IActionResult> RemoveGuestFromReservation(int id)
    {
        try
        {
            var link = await _db.ReservationGuests.FindAsync(id);
            if (link == null)
            {
                return NotFound(new { message = "Link not found" });
            }

            _db.ReservationGuests.Remove(link);
            await _db.SaveChangesAsync();

            await _logService.LogActionAsync(
                $"Guest ID: {link.GuestId} removed from reservation ID: {link.ReservationId}",
                0,
                link.GuestId
            );

            return Ok(new { message = "Guest removed from the reservation" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error removing a guest from the reservation for link ID: {id}", ex, "ReservationGuestController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }
}