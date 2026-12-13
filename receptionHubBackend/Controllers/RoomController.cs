using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Controllers.Dtos;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;
using receptionHubBackend.Services;
using System.Security.Claims;

namespace receptionHubBackend.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class RoomController : ControllerBase
{
    private readonly ReceptionHubDbContext _db;
    private readonly ILogService _logService;
    private readonly IPdfService _pdfService;

    public RoomController(ReceptionHubDbContext db, ILogService logService, IPdfService pdfService)
    {
        _db = db;
        _logService = logService;
        _pdfService = pdfService;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Room>>> GetRooms()
    {
        try
        {
            var roomsDb = await _db.Rooms.AsNoTracking().ToListAsync();
            var rooms = roomsDb.OrderBy(s => int.TryParse(s.RoomNumber, out int val) ? val : 9999).ThenBy(s => s.RoomNumber).ToList();

            return Ok(rooms);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error loading rooms", ex, "RoomController");
            return StatusCode(500, new { message = "Could not load the rooms" });
        }
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RoomDto>> GetRoom(int id)
    {
        try
        {
            var room = await _db.Rooms.AsNoTracking().FirstOrDefaultAsync(s => s.RoomId == id);

            if (room == null)
            {
                return NotFound(new { message = "Room not found" });
            }

            var activeCount = await _db.Reservations.CountAsync(r => r.RoomId == id &&
                (r.Status == ReservationStatus.Confirmed || r.Status == ReservationStatus.CheckedIn));

            var roomDto = new RoomDto
            {
                RoomId = room.RoomId,
                RoomNumber = room.RoomNumber,
                RoomType = room.RoomType,
                MaxGuests = room.MaxGuests,
                BedCount = room.BedCount,
                DoubleBedCount = room.DoubleBedCount,
                SingleBedCount = room.SingleBedCount,
                HasExtraBed = room.HasExtraBed,
                PricePerNightBam = room.PricePerNightBam,
                Description = room.Description,
                ShortDescription = room.ShortDescription,
                HasTv = room.HasTv,
                HasAirConditioning = room.HasAirConditioning,
                HasMiniBar = room.HasMiniBar,
                HasCityView = room.HasCityView,
                HasWiFi = room.HasWiFi,
                HasDesk = room.HasDesk,
                HasHairDryer = room.HasHairDryer,
                HasIron = room.HasIron,
                HasBathroom = room.HasBathroom,
                HasShower = room.HasShower,
                Status = room.Status,
                PlannedRelease = room.PlannedRelease,
                MainImage = room.MainImage,
                Note = room.Note,
                CreatedAt = room.CreatedAt,
                CreatedByReceptionistId = room.CreatedByReceptionistId,
                UpdatedAt = room.UpdatedAt,
                ActiveReservationCount = activeCount
            };

            return Ok(roomDto);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error loading room ID: {id}", ex, "RoomController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpGet("number/{roomNumber}")]
    public async Task<ActionResult<RoomDto>> GetRoomByNumber(string roomNumber)
    {
        try
        {
            var room = await _db.Rooms
                .Include(s => s.Reservations)
                .FirstOrDefaultAsync(s => s.RoomNumber == roomNumber);

            if (room == null)
            {
                return NotFound(new { message = $"Room number {roomNumber} was not found" });
            }

            var roomDto = new RoomDto
            {
                RoomId = room.RoomId,
                RoomNumber = room.RoomNumber,
                RoomType = room.RoomType,
                MaxGuests = room.MaxGuests,
                BedCount = room.BedCount,
                PricePerNightBam = room.PricePerNightBam,
                Status = room.Status,
                MainImage = room.MainImage,
                ActiveReservationCount = room.Reservations != null
                    ? room.Reservations.Count(r => r.Status == ReservationStatus.Confirmed || r.Status == ReservationStatus.CheckedIn)
                    : 0
            };

            return Ok(roomDto);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error loading room number: {roomNumber}", ex, "RoomController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpGet("status/{status}")]
    public async Task<ActionResult<IEnumerable<Room>>> GetRoomsByStatus(RoomStatus status)
    {
        try
        {
            var rooms = await _db.Rooms
                .Where(s => s.Status == status)
                .OrderBy(s => s.RoomNumber)
                .ToListAsync();

            await _logService.LogInfoAsync($"Viewed rooms with status {status}: {rooms.Count} rooms", "RoomController");

            return Ok(rooms);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error loading rooms by status", ex, "RoomController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpGet("type/{type}")]
    public async Task<ActionResult<IEnumerable<Room>>> GetRoomsByType(RoomType type)
    {
        try
        {
            var rooms = await _db.Rooms
                .Where(s => s.RoomType == type)
                .OrderBy(s => s.RoomNumber)
                .ToListAsync();

            return Ok(rooms);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error loading rooms by type", ex, "RoomController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpGet("free")]
    public async Task<ActionResult<IEnumerable<Room>>> GetFreeRooms()
    {
        try
        {
            var rooms = await _db.Rooms
                .Where(s => s.Status == RoomStatus.Available)
                .OrderBy(s => s.RoomNumber)
                .ToListAsync();

            return Ok(rooms);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error loading free rooms", ex, "RoomController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<RoomDto>> CreateRoom([FromBody] CreateRoomDto createRoomDto)
    {
        try
        {
            if (createRoomDto == null || !ModelState.IsValid)
            {
                return BadRequest(new { message = "Fill in all required fields", ModelState });
            }

            // Check whether a room with the same number already exists
            var exists = await _db.Rooms
                .AnyAsync(s => s.RoomNumber == createRoomDto.RoomNumber);

            if (exists)
            {
                return BadRequest(new { message = $"Room number {createRoomDto.RoomNumber} already exists" });
            }

            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            var newRoom = new Room
            {
                RoomNumber = createRoomDto.RoomNumber,
                RoomType = createRoomDto.RoomType,
                MaxGuests = createRoomDto.MaxGuests,
                BedCount = createRoomDto.BedCount,
                DoubleBedCount = createRoomDto.DoubleBedCount,
                SingleBedCount = createRoomDto.SingleBedCount,
                HasExtraBed = createRoomDto.HasExtraBed,
                PricePerNightBam = createRoomDto.PricePerNightBam,
                Description = createRoomDto.Description,
                ShortDescription = createRoomDto.ShortDescription,
                HasTv = createRoomDto.HasTv,
                HasAirConditioning = createRoomDto.HasAirConditioning,
                HasMiniBar = createRoomDto.HasMiniBar,
                HasCityView = createRoomDto.HasCityView,
                HasWiFi = createRoomDto.HasWiFi,
                HasDesk = createRoomDto.HasDesk,
                HasHairDryer = createRoomDto.HasHairDryer,
                HasIron = createRoomDto.HasIron,
                HasBathroom = createRoomDto.HasBathroom,
                HasShower = createRoomDto.HasShower,
                Status = createRoomDto.Status ?? RoomStatus.Available,
                MainImage = createRoomDto.MainImage,
                Note = createRoomDto.Note,
                CreatedAt = DateTime.UtcNow,
                CreatedByReceptionistId = currentUserId
            };

            _db.Rooms.Add(newRoom);
            await _db.SaveChangesAsync();

            var roomDto = new RoomDto
            {
                RoomId = newRoom.RoomId,
                RoomNumber = newRoom.RoomNumber,
                RoomType = newRoom.RoomType,
                MaxGuests = newRoom.MaxGuests,
                PricePerNightBam = newRoom.PricePerNightBam,
                Status = newRoom.Status
            };

            await _logService.LogActionAsync(
                $"Created room: {newRoom.RoomNumber}",
                currentUserId,
                null
            );

            return CreatedAtAction(nameof(GetRoom), new { id = newRoom.RoomId }, roomDto);
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error creating room", ex, "RoomController");
            return StatusCode(500, new { message = "Could not create the room" });
        }
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> UpdateRoom(int id, [FromBody] UpdateRoomDto updateRoomDto)
    {
        try
        {
            if (updateRoomDto == null || !ModelState.IsValid)
            {
                return BadRequest(new { message = "Fill in all fields correctly", ModelState });
            }

            var dbRoom = await _db.Rooms.FindAsync(id);
            if (dbRoom == null)
            {
                return NotFound(new { message = "Room not found" });
            }

            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            // UPDATE WHAT WAS SENT
            if (!string.IsNullOrWhiteSpace(updateRoomDto.RoomNumber) && updateRoomDto.RoomNumber != dbRoom.RoomNumber)
            {
                if (await _db.Rooms.AnyAsync(s => s.RoomNumber == updateRoomDto.RoomNumber))
                {
                    return BadRequest(new { message = $"Room number {updateRoomDto.RoomNumber} already exists" });
                }
                dbRoom.RoomNumber = updateRoomDto.RoomNumber;
            }

            if (updateRoomDto.RoomType.HasValue)
                dbRoom.RoomType = updateRoomDto.RoomType.Value;

            if (updateRoomDto.MaxGuests.HasValue)
                dbRoom.MaxGuests = updateRoomDto.MaxGuests.Value;

            if (updateRoomDto.BedCount.HasValue)
                dbRoom.BedCount = updateRoomDto.BedCount.Value;

            if (updateRoomDto.DoubleBedCount.HasValue)
                dbRoom.DoubleBedCount = updateRoomDto.DoubleBedCount.Value;

            if (updateRoomDto.SingleBedCount.HasValue)
                dbRoom.SingleBedCount = updateRoomDto.SingleBedCount.Value;

            if (updateRoomDto.HasExtraBed.HasValue)
                dbRoom.HasExtraBed = updateRoomDto.HasExtraBed.Value;

            if (updateRoomDto.PricePerNightBam.HasValue)
                dbRoom.PricePerNightBam = updateRoomDto.PricePerNightBam.Value;

            dbRoom.Description = updateRoomDto.Description ?? dbRoom.Description;
            dbRoom.ShortDescription = updateRoomDto.ShortDescription ?? dbRoom.ShortDescription;

            if (updateRoomDto.HasTv.HasValue)
                dbRoom.HasTv = updateRoomDto.HasTv.Value;

            if (updateRoomDto.HasAirConditioning.HasValue)
                dbRoom.HasAirConditioning = updateRoomDto.HasAirConditioning.Value;

            if (updateRoomDto.HasMiniBar.HasValue)
                dbRoom.HasMiniBar = updateRoomDto.HasMiniBar.Value;

            if (updateRoomDto.HasCityView.HasValue)
                dbRoom.HasCityView = updateRoomDto.HasCityView.Value;

            if (updateRoomDto.HasWiFi.HasValue)
                dbRoom.HasWiFi = updateRoomDto.HasWiFi.Value;

            if (updateRoomDto.HasDesk.HasValue)
                dbRoom.HasDesk = updateRoomDto.HasDesk.Value;

            if (updateRoomDto.HasHairDryer.HasValue)
                dbRoom.HasHairDryer = updateRoomDto.HasHairDryer.Value;

            if (updateRoomDto.HasIron.HasValue)
                dbRoom.HasIron = updateRoomDto.HasIron.Value;

            if (updateRoomDto.HasBathroom.HasValue)
                dbRoom.HasBathroom = updateRoomDto.HasBathroom.Value;

            if (updateRoomDto.HasShower.HasValue)
                dbRoom.HasShower = updateRoomDto.HasShower.Value;

            if (updateRoomDto.Status.HasValue)
                dbRoom.Status = updateRoomDto.Status.Value;

            if (updateRoomDto.PlannedRelease.HasValue)
                dbRoom.PlannedRelease = updateRoomDto.PlannedRelease.Value;

            dbRoom.MainImage = updateRoomDto.MainImage ?? dbRoom.MainImage;
            dbRoom.Note = updateRoomDto.Note ?? dbRoom.Note;
            dbRoom.UpdatedAt = DateTime.UtcNow;
            dbRoom.UpdatedByReceptionistId = currentUserId;

            await _db.SaveChangesAsync();

            await _logService.LogActionAsync(
                $"Updated room: {dbRoom.RoomNumber}",
                currentUserId,
                null
            );

            return Ok(new { message = "Room updated" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error updating room ID: {id}", ex, "RoomController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpPatch("{id}/status")]
    public async Task<IActionResult> ChangeStatus(int id, [FromBody] RoomStatusDto roomStatusDto)
    {
        try
        {
            if (roomStatusDto == null)
            {
                return BadRequest(new { message = "Status is required" });
            }

            var room = await _db.Rooms.FindAsync(id);
            if (room == null)
            {
                return NotFound(new { message = "Room not found" });
            }

            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            // A room with a checked-in guest cannot be marked as available
            if (roomStatusDto.Status == RoomStatus.Available &&
                await _db.Reservations.AnyAsync(r => r.RoomId == id && r.Status == ReservationStatus.CheckedIn))
            {
                return BadRequest(new { message = "A guest is checked in to this room - check them out first" });
            }

            var oldStatus = room.Status;
            room.Status = roomStatusDto.Status;
            room.PlannedRelease = roomStatusDto.PlannedRelease.HasValue
                ? DateTime.SpecifyKind(roomStatusDto.PlannedRelease.Value, DateTimeKind.Utc)
                : null;
            room.UpdatedAt = DateTime.UtcNow;
            room.UpdatedByReceptionistId = currentUserId;

            await _db.SaveChangesAsync();

            // After cleaning, the room can become "Reserved" right away if a guest arrives today
            if (roomStatusDto.Status == RoomStatus.Available)
            {
                var roomStatus = HttpContext.RequestServices.GetRequiredService<IRoomStatusService>();
                await roomStatus.RefreshStatusAsync(id);
            }

            await _logService.LogActionAsync(
                $"Changed status of room {room.RoomNumber}: {oldStatus} -> {room.Status}",
                currentUserId,
                null
            );

            return Ok(new { message = $"Status changed to {roomStatusDto.Status}" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error changing the status of room ID: {id}", ex, "RoomController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteRoom(int id)
    {
        try
        {
            var room = await _db.Rooms
                .Include(s => s.Reservations)
                .FirstOrDefaultAsync(s => s.RoomId == id);

            if (room == null)
            {
                return NotFound(new { message = "Room not found" });
            }

            // DOES IT HAVE ACTIVE RESERVATIONS
            if (room.Reservations != null && room.Reservations.Any(r => 
                r.Status == ReservationStatus.Confirmed || r.Status == ReservationStatus.CheckedIn))
            {
                return BadRequest(new { message = "You cannot delete a room that has active reservations" });
            }

            // Reservation history is linked to the room (FK Restrict) - mark the room "Out of order" instead of deleting it
            if (room.Reservations != null && room.Reservations.Any())
            {
                return BadRequest(new { message = "The room has reservation history and cannot be deleted. Mark it as 'Out of order' instead." });
            }

            var currentUserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "0");

            _db.Rooms.Remove(room);
            await _db.SaveChangesAsync();

            await _logService.LogActionAsync(
                $"Deleted room: {room.RoomNumber}",
                currentUserId,
                null
            );

            return Ok(new { message = "Room deleted" });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync($"Error deleting room ID: {id}", ex, "RoomController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }

    [HttpGet("occupied/invoice-pdf")]
    public async Task<IActionResult> GenerateOccupiedRoomsPdf()
    {
        try
        {
            var occupiedRooms = await _db.Rooms
                .Include(s => s.Reservations!.Where(r => r.Status == ReservationStatus.Confirmed || r.Status == ReservationStatus.CheckedIn))
                    .ThenInclude(r => r.ReservationGuests)
                        .ThenInclude(rg => rg.Guest)
                .Where(s => s.Status == RoomStatus.Occupied || s.Status == RoomStatus.Reserved)
                .OrderBy(s => s.RoomNumber)
                .ToListAsync();

            if (!occupiedRooms.Any())
            {
                return BadRequest(new { message = "No rooms are occupied right now" });
            }

            var pdfBytes = await _pdfService.GenerateOccupiedRoomsPdfAsync(occupiedRooms);

            await _logService.LogInfoAsync("Generated the occupied rooms PDF", "RoomController");

            return File(pdfBytes, "application/pdf", $"OccupiedRooms_{DateTime.Now:yyyyMMdd_HHmm}.pdf");
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error generating the occupied rooms PDF", ex, "RoomController");
            return StatusCode(500, new { message = "Could not generate the invoice" });
        }
    }

    [HttpGet("status-sheet-pdf")]
    public async Task<IActionResult> GenerateRoomStatusSheetPdf()
    {
        try
        {
            var roomsDb = await _db.Rooms.ToListAsync();
            var rooms = roomsDb.OrderBy(s => int.TryParse(s.RoomNumber, out int val) ? val : 9999).ToList();
            var pdfBytes = await _pdfService.GenerateRoomStatusSheetPdfAsync(rooms);

            return File(pdfBytes, "application/pdf", $"RoomStatusSheet_{DateTime.Now:yyyyMMdd}.pdf");
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error generating the room status sheet PDF", ex, "RoomController");
            return StatusCode(500, new { message = "Could not generate the PDF" });
        }
    }
}