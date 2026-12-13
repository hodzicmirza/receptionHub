using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;
using receptionHubBackend.Services;
using receptionHubBackend.Data;
using Microsoft.EntityFrameworkCore;

namespace receptionHubBackend.Controllers;

// Booking.com webhook simulation - ADMIN ONLY (the endpoint used to be public without sign-in)
[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class BookingWebhookController : ControllerBase
{
    private readonly ReceptionHubDbContext _db;
    private readonly ILogService _logService;

    public BookingWebhookController(ReceptionHubDbContext db, ILogService logService)
    {
        _db = db;
        _logService = logService;
    }

    [HttpPost("simulate-reservation")]
    public async Task<IActionResult> SimulateBookingReservation()
    {
        try
        {
            var arrival = HotelTime.CheckInUtc(HotelTime.Today.AddDays(1));
            var departure = HotelTime.CheckOutUtc(HotelTime.Today.AddDays(3));
            var freeRoom = await _db.Rooms.FirstOrDefaultAsync(s =>
                s.Status != RoomStatus.OutOfOrder
                && !_db.Reservations.Any(r =>
                    r.RoomId == s.RoomId
                    && r.Status != ReservationStatus.Cancelled
                    && r.Status != ReservationStatus.NoShow
                    && r.Status != ReservationStatus.CheckedOut
                    && r.ArrivalDate < departure
                    && r.DepartureDate > arrival));
            if (freeRoom == null) return BadRequest(new { message = "There are no available rooms for the simulation." });
            var receptionistId = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value);

            var guest = new Guest
            {
                FirstName = "Booking",
                LastName = "Guest " + new Random().Next(100, 999),
                GuestType = GuestType.Individual,
                Email = "guest@booking.com",
                DocumentType = "Booking",
                DocumentImage = "",
                CreatedAt = DateTime.UtcNow,
                ReceptionistId = receptionistId
            };
            _db.Guests.Add(guest);
            await _db.SaveChangesAsync();

            var res = new Reservation
            {
                RoomId = freeRoom.RoomId,
                ArrivalDate = arrival,
                DepartureDate = departure,
                Adults = Math.Min(2, freeRoom.MaxGuests),
                PricePerNight = freeRoom.PricePerNightBam,
                TotalPrice = freeRoom.PricePerNightBam * 2,
                Status = ReservationStatus.Confirmed,
                BookingChannel = BookingChannel.BookingCom,
                CreatedAt = DateTime.UtcNow,
                ReservationNumber = "BKG-" + DateTime.Now.ToString("yyyyMMdd") + "-" + Random.Shared.Next(1000, 9999),
                ReceptionistId = receptionistId
            };
            res.ExternalReservationNumber = res.ReservationNumber;

            res.ReservationGuests = new List<ReservationGuest>
            {
                new ReservationGuest { GuestId = guest.GuestId, IsMainGuest = true }
            };

            _db.Reservations.Add(res);

            await _db.SaveChangesAsync();
            await _logService.LogInfoAsync($"Simulated Booking.com reservation {res.ReservationNumber}", "BookingWebhookController");

            return Ok(new { message = "Booking reservation simulated", reservation = res.ReservationNumber });
        }
        catch (Exception ex)
        {
            await _logService.LogErrorAsync("Error simulating a Booking reservation", ex, "BookingWebhookController");
            return StatusCode(500, new { message = "Something went wrong" });
        }
    }
}
