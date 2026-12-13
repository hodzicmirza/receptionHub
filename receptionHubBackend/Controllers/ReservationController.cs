using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using receptionHubBackend.Controllers.Dtos;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;
using receptionHubBackend.Services;

namespace receptionHubBackend.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class ReservationController : ControllerBase
{
    // Statuses that do NOT block the room (the room is free for that period)
    private static readonly ReservationStatus[] NonBlockingStatuses =
    {
        ReservationStatus.Cancelled,
        ReservationStatus.NoShow,
        ReservationStatus.CheckedOut,
    };

    private readonly ReceptionHubDbContext _db;
    private readonly ILogService _logService;
    private readonly IPdfService _pdfService;
    private readonly IRoomStatusService _roomStatus;

    public ReservationController(
        ReceptionHubDbContext db,
        ILogService logService,
        IPdfService pdfService,
        IRoomStatusService roomStatus
    )
    {
        _db = db;
        _logService = logService;
        _pdfService = pdfService;
        _roomStatus = roomStatus;
    }

    private int CurrentUserId =>
        int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : 0;

    private bool IsAdmin => User.IsInRole(nameof(StaffRole.Admin));

    [HttpGet]
    public async Task<ActionResult<object>> GetReservations(
        [FromQuery] int page = 1,
        [FromQuery] int perPage = 20,
        [FromQuery] DateTime? from = null,
        [FromQuery] DateTime? @to = null,
        [FromQuery] ReservationStatus? status = null,
        [FromQuery] int? roomId = null,
        [FromQuery] int? guestId = null
    )
    {
        page = Math.Max(1, page);
        perPage = Math.Clamp(perPage, 1, 500);

        var query = _db.Reservations.AsNoTracking().AsQueryable();

        if (from.HasValue)
        {
            var odUtc = HotelTime.StartOfDayUtc(from.Value);
            query = query.Where(r => r.DepartureDate > odUtc);
        }

        if (@to.HasValue)
        {
            var doUtc = HotelTime.StartOfDayUtc(@to.Value.Date.AddDays(1));
            query = query.Where(r => r.ArrivalDate < doUtc);
        }

        if (status.HasValue)
            query = query.Where(r => r.Status == status.Value);

        if (roomId.HasValue)
            query = query.Where(r => r.RoomId == roomId.Value);

        if (guestId.HasValue)
            query = query.Where(r => r.ReservationGuests.Any(rg => rg.GuestId == guestId.Value));

        var total = await query.CountAsync();

        var reservations = await query
            .OrderByDescending(r => r.ArrivalDate)
            .Skip((page - 1) * perPage)
            .Take(perPage)
            .Select(r => new ReservationSummaryDto
            {
                ReservationId = r.ReservationId,
                ReservationNumber = r.ReservationNumber,
                RoomId = r.RoomId,
                RoomNumber = r.Room != null ? r.Room.RoomNumber : null,
                ArrivalDate = r.ArrivalDate,
                DepartureDate = r.DepartureDate,
                TotalGuests = r.Adults + r.Children,
                TotalPrice = r.TotalPrice,
                Status = r.Status,
                BookingChannel = r.BookingChannel,
                MainGuestName = r
                    .ReservationGuests.OrderByDescending(rg => rg.IsMainGuest)
                    .Select(rg =>
                        rg.Guest!.GuestType == GuestType.Individual
                            ? (rg.Guest.FirstName + " " + (rg.Guest.LastName ?? "")).Trim()
                            : rg.Guest.CompanyName
                    )
                    .FirstOrDefault(),
            })
            .ToListAsync();

        foreach (var r in reservations)
        {
            r.Nights = HotelTime.Nights(r.ArrivalDate, r.DepartureDate);
        }

        return Ok(
            new
            {
                data = reservations,
                total,
                page,
                perPage,
                totalPages = (int)Math.Ceiling(total / (double)perPage),
            }
        );
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ReservationDto>> GetReservation(int id)
    {
        var dto = await LoadDtoAsync(id);
        if (dto == null)
            return NotFound(new { message = "Reservation not found" });
        return Ok(dto);
    }

    private async Task<ReservationDto?> LoadDtoAsync(int id)
    {
        var reservation = await _db
            .Reservations.AsNoTracking()
            .Include(r => r.Room)
            .Include(r => r.Receptionist)
            .Include(r => r.ReservationGuests)
                .ThenInclude(rg => rg.Guest)
            .AsSplitQuery()
            .FirstOrDefaultAsync(r => r.ReservationId == id);

        if (reservation == null)
            return null;

        var guests = reservation
            .ReservationGuests.OrderByDescending(rg => rg.IsMainGuest)
            .Select(rg => new ReservationGuestDto
            {
                Id = rg.Id,
                ReservationId = rg.ReservationId,
                GuestId = rg.GuestId,
                GuestFirstName =
                    rg.Guest != null && rg.Guest.GuestType == GuestType.Individual
                        ? $"{rg.Guest.FirstName} {rg.Guest.LastName}".Trim()
                        : null,
                GuestLastName = rg.Guest?.LastName,
                CompanyName =
                    rg.Guest != null && rg.Guest.GuestType == GuestType.Company ? rg.Guest.CompanyName : null,
                IsMainGuest = rg.IsMainGuest,
                SpecialNotes = rg.SpecialNotes,
            })
            .ToList();

        return new ReservationDto
        {
            ReservationId = reservation.ReservationId,
            ReservationNumber = reservation.ReservationNumber,
            RoomId = reservation.RoomId,
            RoomNumber = reservation.Room?.RoomNumber,
            ReceptionistId = reservation.ReceptionistId,
            ReceptionistName =
                reservation.Receptionist != null
                    ? $"{reservation.Receptionist.FirstName} {reservation.Receptionist.LastName}"
                    : null,
            ArrivalDate = reservation.ArrivalDate,
            DepartureDate = reservation.DepartureDate,
            Nights = reservation.Nights,
            Adults = reservation.Adults,
            Children = reservation.Children,
            TotalGuests = reservation.TotalGuests,
            PricePerNight = reservation.PricePerNight,
            Discount = reservation.Discount,
            TotalPrice = reservation.TotalPrice,
            BookingChannel = reservation.BookingChannel,
            ExternalReservationNumber = reservation.ExternalReservationNumber,
            Status = reservation.Status,
            SpecialRequests = reservation.SpecialRequests,
            Note = reservation.Note,
            DocumentImage = reservation.DocumentImage,
            CreatedAt = reservation.CreatedAt,
            Guests = guests,
        };
    }

    [HttpGet("availability")]
    public async Task<IActionResult> CheckAvailability([FromQuery] AvailabilityCheckDto dto)
    {
        if (dto.DepartureDate.Date <= dto.ArrivalDate.Date)
            return BadRequest(new { message = "The departure date must be after the arrival date" });

        var room = await _db.Rooms.AsNoTracking().FirstOrDefaultAsync(s => s.RoomId == dto.RoomId);
        if (room == null)
            return NotFound(new { message = "Room not found" });

        var occupied = await HasOverlapAsync(
            dto.RoomId,
            HotelTime.CheckInUtc(dto.ArrivalDate),
            HotelTime.CheckOutUtc(dto.DepartureDate),
            null
        );

        return Ok(
            new
            {
                available = !occupied,
                roomNo = room.RoomNumber,
                from = dto.ArrivalDate.ToString("dd.MM.yyyy"),
                @to = dto.DepartureDate.ToString("dd.MM.yyyy"),
            }
        );
    }

    /// <summary>
    /// Rooms free for the whole period (no overlap with active reservations), not out of order
    /// and big enough for the requested number of guests.
    /// </summary>
    [HttpGet("available-rooms")]
    public async Task<IActionResult> AvailableRooms(
        [FromQuery] DateTime from,
        [FromQuery] DateTime @to,
        [FromQuery] int guestCount = 1,
        [FromQuery] int? excludeReservationId = null
    )
    {
        if (@to.Date <= from.Date)
            return BadRequest(new { message = "The departure date must be after the arrival date" });

        var odUtc = HotelTime.CheckInUtc(from);
        var doUtc = HotelTime.CheckOutUtc(@to);

        var rooms = await _db
            .Rooms.AsNoTracking()
            .Where(s => s.Status != RoomStatus.OutOfOrder)
            .Where(s => s.MaxGuests + (s.HasExtraBed ? 1 : 0) >= guestCount)
            .Where(s =>
                !_db.Reservations.Any(r =>
                    r.RoomId == s.RoomId
                    && r.ReservationId != (excludeReservationId ?? 0)
                    && !NonBlockingStatuses.Contains(r.Status)
                    && r.ArrivalDate < doUtc
                    && r.DepartureDate > odUtc
                )
            )
            .Select(s => new
            {
                s.RoomId,
                s.RoomNumber,
                s.RoomType,
                s.MaxGuests,
                s.HasExtraBed,
                s.PricePerNightBam,
                s.ShortDescription,
                s.Description,
                s.Status,
            })
            .ToListAsync();

        return Ok(rooms.OrderBy(s => int.TryParse(s.RoomNumber, out var n) ? n : int.MaxValue).ThenBy(s => s.RoomNumber));
    }

    [HttpPost]
    public async Task<ActionResult<ReservationDto>> CreateReservation([FromBody] CreateReservationDto createDto)
    {
        if (createDto == null || !ModelState.IsValid)
            return BadRequest(new { message = "Fill in all required fields", ModelState });

        var room = await _db.Rooms.FindAsync(createDto.RoomId);
        if (room == null)
            return NotFound(new { message = "Room not found" });

        if (createDto.ArrivalDate.Date < HotelTime.Today)
            return BadRequest(new { message = "The arrival date cannot be in the past" });

        var arrivalDt = HotelTime.CheckInUtc(createDto.ArrivalDate);
        var departureDt = HotelTime.CheckOutUtc(createDto.DepartureDate);
        var nights = HotelTime.Nights(arrivalDt, departureDt);
        if (nights < 1)
            return BadRequest(new { message = "The departure date must be after the arrival date" });

        var capacityError = CheckCapacity(room, createDto.Adults, createDto.Children);
        if (capacityError != null)
            return BadRequest(new { message = capacityError });

        if (await HasOverlapAsync(room.RoomId, arrivalDt, departureDt, null))
            return Conflict(new { message = "The room is not available for the selected dates" });

        // Guests - must exist
        var guestIds = (createDto.GuestIds ?? new List<int>()).Distinct().ToList();
        if (guestIds.Count > 0)
        {
            var existing = await _db.Guests.CountAsync(g => guestIds.Contains(g.GuestId));
            if (existing != guestIds.Count)
                return BadRequest(new { message = "One or more of the selected guests do not exist" });
        }

        if (createDto.MainGuestId.HasValue && !guestIds.Contains(createDto.MainGuestId.Value))
            return BadRequest(new { message = "The main guest must be one of the reservation's guests" });

        var currentUserId = CurrentUserId;
        var pricePerNight = createDto.PricePerNight > 0 ? createDto.PricePerNight : room.PricePerNightBam;

        var newReservation = new Reservation
        {
            ReservationNumber = await GenerateReservationNumberAsync(),
            RoomId = room.RoomId,
            ReceptionistId = currentUserId,
            ArrivalDate = arrivalDt,
            DepartureDate = departureDt,
            Adults = createDto.Adults,
            Children = createDto.Children,
            PricePerNight = pricePerNight,
            Discount = createDto.Discount is > 0 ? createDto.Discount : null,
            TotalPrice = CalculatePrice(pricePerNight, nights, createDto.Discount),
            BookingChannel = createDto.BookingChannel,
            ExternalReservationNumber = createDto.ExternalReservationNumber,
            SpecialRequests = createDto.SpecialRequests,
            Note = createDto.Note,
            DocumentImage = createDto.DocumentImage,
            CreatedAt = DateTime.UtcNow,
        };

        var mainId = createDto.MainGuestId ?? guestIds.FirstOrDefault();
        foreach (var guestId in guestIds)
        {
            newReservation.ReservationGuests.Add(
                new ReservationGuest { GuestId = guestId, IsMainGuest = guestId == mainId }
            );
        }

        // Companions - created in the SAME transaction (one SaveChanges) as the reservation
        foreach (var dg in createDto.Companions ?? new List<CompanionDto>())
        {
            if (string.IsNullOrWhiteSpace(dg.FirstName))
                continue;
            newReservation.ReservationGuests.Add(
                new ReservationGuest
                {
                    IsMainGuest = false,
                    Guest = new Guest
                    {
                        GuestType = GuestType.Individual,
                        FirstName = dg.FirstName.Trim(),
                        LastName = string.IsNullOrWhiteSpace(dg.LastName) ? null : dg.LastName.Trim(),
                        DocumentType = "Companion",
                        DocumentImage = "",
                        ReceptionistId = currentUserId,
                        CreatedAt = DateTime.UtcNow,
                    },
                }
            );
        }

        // If the guest arrives today, the room becomes reserved (if it is free)
        if (HotelTime.LocalDate(arrivalDt) == HotelTime.Today && room.Status == RoomStatus.Available)
        {
            room.Status = RoomStatus.Reserved;
        }

        _db.Reservations.Add(newReservation);

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (IsOverlap(ex))
        {
            // The database (exclusion constraint) prevented a double booking at the same moment
            return Conflict(new { message = "The room is not available for the selected dates" });
        }

        await _logService.LogActionAsync(
            $"Created reservation: {newReservation.ReservationNumber} (room {room.RoomNumber})",
            currentUserId,
            null
        );

        var result = await LoadDtoAsync(newReservation.ReservationId);
        return CreatedAtAction(nameof(GetReservation), new { id = newReservation.ReservationId }, result);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateReservation(int id, [FromBody] UpdateReservationDto updateDto)
    {
        if (updateDto == null || !ModelState.IsValid)
            return BadRequest(new { message = "Fill in all fields correctly", ModelState });

        var reservation = await _db.Reservations.FindAsync(id);
        if (reservation == null)
            return NotFound(new { message = "Reservation not found" });

        if (reservation.Status is ReservationStatus.Cancelled or ReservationStatus.CheckedOut && !IsAdmin)
            return BadRequest(new { message = "Cancelled and completed reservations cannot be changed" });

        var oldRoomId = reservation.RoomId;
        var newRoomId = updateDto.RoomId ?? reservation.RoomId;
        var newArrival = updateDto.ArrivalDate.HasValue
            ? HotelTime.CheckInUtc(updateDto.ArrivalDate.Value)
            : reservation.ArrivalDate;
        var newDeparture = updateDto.DepartureDate.HasValue
            ? HotelTime.CheckOutUtc(updateDto.DepartureDate.Value)
            : reservation.DepartureDate;

        if (HotelTime.Nights(newArrival, newDeparture) < 1)
            return BadRequest(new { message = "The departure date must be after the arrival date" });

        var room = await _db.Rooms.FindAsync(newRoomId);
        if (room == null)
            return NotFound(new { message = "Room not found" });

        var adults = updateDto.Adults ?? reservation.Adults;
        var children = updateDto.Children ?? reservation.Children;
        var capacityError = CheckCapacity(room, adults, children);
        if (capacityError != null)
            return BadRequest(new { message = capacityError });

        var datesChanged =
            newRoomId != reservation.RoomId
            || newArrival != reservation.ArrivalDate
            || newDeparture != reservation.DepartureDate;

        if (datesChanged && await HasOverlapAsync(newRoomId, newArrival, newDeparture, id))
            return Conflict(new { message = "The room is not available for the selected dates" });

        reservation.RoomId = newRoomId;
        reservation.ArrivalDate = newArrival;
        reservation.DepartureDate = newDeparture;
        reservation.Adults = adults;
        reservation.Children = children;

        if (updateDto.PricePerNight.HasValue)
            reservation.PricePerNight = updateDto.PricePerNight.Value;
        else if (newRoomId != oldRoomId)
            reservation.PricePerNight = room.PricePerNightBam;

        if (updateDto.Discount.HasValue)
            reservation.Discount = updateDto.Discount.Value > 0 ? updateDto.Discount.Value : null;

        if (updateDto.BookingChannel.HasValue)
            reservation.BookingChannel = updateDto.BookingChannel.Value;

        // The status changes only through /status, /check-in, /check-out and /cancel
        // (they check the allowed transitions and keep the room status in sync)

        if (updateDto.ExternalReservationNumber != null)
            reservation.ExternalReservationNumber = NullIfEmpty(updateDto.ExternalReservationNumber);

        if (updateDto.SpecialRequests != null)
            reservation.SpecialRequests = NullIfEmpty(updateDto.SpecialRequests);

        if (updateDto.Note != null)
            reservation.Note = NullIfEmpty(updateDto.Note);

        if (!string.IsNullOrWhiteSpace(updateDto.DocumentImage))
            reservation.DocumentImage = updateDto.DocumentImage;

        reservation.TotalPrice = CalculatePrice(
            reservation.PricePerNight,
            reservation.Nights,
            reservation.Discount
        );
        reservation.UpdatedAt = DateTime.UtcNow;

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (IsOverlap(ex))
        {
            return Conflict(new { message = "The room is not available for the selected dates" });
        }

        if (datesChanged)
        {
            await _roomStatus.RefreshStatusAsync(oldRoomId);
            if (newRoomId != oldRoomId)
                await _roomStatus.RefreshStatusAsync(newRoomId);
        }

        await _logService.LogActionAsync(
            $"Updated reservation {reservation.ReservationNumber}",
            CurrentUserId,
            null
        );

        return Ok(new { message = "Reservation updated" });
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> ChangeStatus(int id, [FromBody] ReservationStatusDto statusDto)
    {
        if (statusDto == null || !ModelState.IsValid)
            return BadRequest(new { message = "Status is required" });

        return await ChangeStatusInternal(id, statusDto.Status, statusDto.Reason);
    }

    /// <summary>Check-in: the guest has arrived.</summary>
    [HttpPost("{id:int}/check-in")]
    public Task<IActionResult> CheckIn(int id) => ChangeStatusInternal(id, ReservationStatus.CheckedIn, null);

    /// <summary>Check-out: the guest has left - the room goes to cleaning.</summary>
    [HttpPost("{id:int}/check-out")]
    public Task<IActionResult> CheckOut(int id) => ChangeStatusInternal(id, ReservationStatus.CheckedOut, null);

    [HttpPost("{id:int}/cancel")]
    public async Task<IActionResult> CancelReservation(int id, [FromBody] CancelReservationDto cancelDto)
    {
        if (cancelDto == null || string.IsNullOrWhiteSpace(cancelDto.Reason))
            return BadRequest(new { message = "A cancellation reason is required" });

        return await ChangeStatusInternal(id, ReservationStatus.Cancelled, cancelDto.Reason);
    }

    private static bool IsAllowedTransition(ReservationStatus from, ReservationStatus to) =>
        (from, to) switch
        {
            (ReservationStatus.Confirmed, ReservationStatus.CheckedIn) => true,
            (ReservationStatus.Confirmed, ReservationStatus.Cancelled) => true,
            (ReservationStatus.Confirmed, ReservationStatus.NoShow) => true,
            (ReservationStatus.CheckedIn, ReservationStatus.CheckedOut) => true,
            // Guest checked in by mistake - back to confirmed
            (ReservationStatus.CheckedIn, ReservationStatus.Confirmed) => true,
            _ => false,
        };

    private async Task<IActionResult> ChangeStatusInternal(int id, ReservationStatus newStatus, string? reason)
    {
        var reservation = await _db.Reservations.Include(r => r.Room).FirstOrDefaultAsync(r => r.ReservationId == id);
        if (reservation == null)
            return NotFound(new { message = "Reservation not found" });

        var oldStatus = reservation.Status;
        if (oldStatus == newStatus)
            return BadRequest(new { message = "The reservation already has that status" });

        if (!IsAllowedTransition(oldStatus, newStatus) && !IsAdmin)
            return BadRequest(new { message = $"The status cannot be changed from '{oldStatus}' to '{newStatus}'" });

        if (newStatus == ReservationStatus.CheckedIn)
        {
            if (HotelTime.LocalDate(reservation.ArrivalDate) > HotelTime.Today)
                return BadRequest(new { message = "A guest cannot check in before the arrival date" });
            if (reservation.Room?.Status == RoomStatus.OutOfOrder)
                return BadRequest(new { message = "The room is out of order - move the reservation to another room" });

            var otherGuestInRoom = await _db.Reservations.AnyAsync(r =>
                r.RoomId == reservation.RoomId
                && r.ReservationId != id
                && r.Status == ReservationStatus.CheckedIn
            );
            if (otherGuestInRoom)
                return Conflict(new { message = "Another guest is still checked in to this room - check them out first" });
        }

        reservation.Status = newStatus;
        reservation.UpdatedAt = DateTime.UtcNow;

        if (newStatus == ReservationStatus.Cancelled)
        {
            reservation.CancelledAt = DateTime.UtcNow;
            reservation.CancellationReason = string.IsNullOrWhiteSpace(reason) ? "No reason given" : reason;
        }

        if (reservation.Room != null && reservation.Room.Status != RoomStatus.OutOfOrder)
        {
            if (newStatus == ReservationStatus.CheckedIn)
                reservation.Room.Status = RoomStatus.Occupied;
            else if (newStatus == ReservationStatus.CheckedOut)
                reservation.Room.Status = RoomStatus.Cleaning;
            else if (oldStatus == ReservationStatus.CheckedIn && reservation.Room.Status == RoomStatus.Occupied)
                reservation.Room.Status = RoomStatus.Available; // back to confirmed -> recalculated below
            reservation.Room.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();

        if (newStatus is not (ReservationStatus.CheckedIn or ReservationStatus.CheckedOut))
            await _roomStatus.RefreshStatusAsync(reservation.RoomId);

        await _logService.LogActionAsync(
            $"Changed status of reservation {reservation.ReservationNumber}: {oldStatus} -> {newStatus}"
                + (string.IsNullOrWhiteSpace(reason) ? "" : $" ({reason})"),
            CurrentUserId,
            null
        );

        var message = newStatus switch
        {
            ReservationStatus.CheckedIn => "Guest checked in",
            ReservationStatus.CheckedOut => "Guest checked out - the room is now being cleaned",
            ReservationStatus.Cancelled => "Reservation cancelled",
            _ => $"Status changed to {newStatus}",
        };
        return Ok(new { message });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DeleteReservation(int id)
    {
        var reservation = await _db.Reservations.FirstOrDefaultAsync(r => r.ReservationId == id);
        if (reservation == null)
            return NotFound(new { message = "Reservation not found" });

        if (reservation.Status is not (ReservationStatus.Cancelled or ReservationStatus.NoShow))
            return BadRequest(new { message = "Only cancelled reservations can be deleted" });

        // Guest links are deleted by cascade
        _db.Reservations.Remove(reservation);
        await _db.SaveChangesAsync();
        await _roomStatus.RefreshStatusAsync(reservation.RoomId);

        await _logService.LogActionAsync(
            $"Deleted reservation {reservation.ReservationNumber}",
            CurrentUserId,
            null
        );

        return Ok(new { message = "Reservation deleted" });
    }

    [HttpGet("{id:int}/invoice-pdf")]
    public async Task<IActionResult> GenerateInvoice(int id)
    {
        var reservation = await _db
            .Reservations.AsNoTracking()
            .Include(r => r.Room)
            .Include(r => r.ReservationGuests)
                .ThenInclude(rg => rg.Guest)
            .FirstOrDefaultAsync(r => r.ReservationId == id);

        if (reservation == null)
            return NotFound(new { message = "Reservation not found" });

        var pdfBytes = await _pdfService.GenerateReservationPdfAsync(reservation);
        return File(pdfBytes, "application/pdf", $"Invoice_{reservation.ReservationNumber}.pdf");
    }

    [HttpGet("report-pdf")]
    public async Task<IActionResult> GenerateReportPdf(
        [FromQuery] DateTime? from = null,
        [FromQuery] DateTime? @to = null,
        [FromQuery] ReservationStatus? status = null
    )
    {
        var query = _db
            .Reservations.AsNoTracking()
            .Include(r => r.Room)
            .Include(r => r.ReservationGuests)
                .ThenInclude(rg => rg.Guest)
            .AsQueryable();

        // Reservations that overlap the period [from, to]
        if (from.HasValue)
        {
            var odUtc = HotelTime.StartOfDayUtc(from.Value);
            query = query.Where(r => r.DepartureDate >= odUtc);
        }

        if (@to.HasValue)
        {
            var doUtc = HotelTime.StartOfDayUtc(@to.Value.Date.AddDays(1));
            query = query.Where(r => r.ArrivalDate < doUtc);
        }

        if (status.HasValue)
            query = query.Where(r => r.Status == status.Value);

        var reservations = await query.OrderBy(r => r.ArrivalDate).Take(2000).ToListAsync();

        if (reservations.Count == 0)
            return BadRequest(new { message = "There are no reservations for the selected period." });

        var pdfBytes = await _pdfService.GenerateReservationReportPdfAsync(reservations, from, @to);
        return File(pdfBytes, "application/pdf", $"ReservationReport_{DateTime.Now:yyyyMMdd_HHmm}.pdf");
    }

    // Delete simulated Booking.com reservations (development/testing only) - ADMIN ONLY
    [HttpDelete("clear-mock")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ClearMock()
    {
        var mockRes = await _db
            .Reservations.Where(r => r.ExternalReservationNumber != null && r.ExternalReservationNumber.StartsWith("BKG-"))
            .ToListAsync();
        var rooms = mockRes.Select(r => r.RoomId).Distinct().ToList();
        _db.Reservations.RemoveRange(mockRes);
        await _db.SaveChangesAsync();
        foreach (var roomId in rooms)
            await _roomStatus.RefreshStatusAsync(roomId);

        await _logService.LogActionAsync($"Deleted {mockRes.Count} simulated Booking reservations", CurrentUserId, null);
        return Ok(new { deleted = mockRes.Count });
    }

    // ---------------- HELPERS ----------------

    private Task<bool> HasOverlapAsync(int roomId, DateTime arrivalUtc, DateTime departureUtc, int? excludeId) =>
        _db.Reservations.AnyAsync(r =>
            r.RoomId == roomId
            && r.ReservationId != (excludeId ?? 0)
            && !NonBlockingStatuses.Contains(r.Status)
            && r.ArrivalDate < departureUtc
            && r.DepartureDate > arrivalUtc
        );

    private static string? CheckCapacity(Room room, int adults, int children)
    {
        var capacity = room.MaxGuests + (room.HasExtraBed ? 1 : 0);
        return adults + children > capacity
            ? $"Room {room.RoomNumber} takes at most {capacity} guests (selected {adults + children})"
            : null;
    }

    private static decimal CalculatePrice(decimal pricePerNight, int nights, decimal? discountPercent)
    {
        var discount = Math.Clamp(discountPercent ?? 0, 0, 100);
        return Math.Round(pricePerNight * Math.Max(1, nights) * (1 - discount / 100m), 2);
    }

    private async Task<string> GenerateReservationNumberAsync()
    {
        var prefix = $"R-{HotelTime.Today:yyyyMMdd}-";
        for (var and = 0; and < 10; and++)
        {
            var number = prefix + RandomNumberGenerator.GetInt32(0, 100000).ToString("D5");
            if (!await _db.Reservations.AnyAsync(r => r.ReservationNumber == number))
                return number;
        }
        return prefix + Guid.NewGuid().ToString("N")[..8].ToUpperInvariant();
    }

    private static bool IsOverlap(DbUpdateException ex) =>
        ex.InnerException is PostgresException pg && pg.SqlState == PostgresErrorCodes.ExclusionViolation;

    private static string? NullIfEmpty(string s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
}
