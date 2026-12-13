using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Services;

/// <summary>
/// MOCK sync with Booking.com (simulation). Turned on in Settings.
/// A real Booking/channel manager API would be called here.
/// </summary>
public class BookingSyncBackgroundService : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(2);

    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<BookingSyncBackgroundService> _logger;

    public BookingSyncBackgroundService(IServiceProvider serviceProvider, ILogger<BookingSyncBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("BookingSyncBackgroundService started.");

        while (!stoppingToken.IsCancellationRequested)
        {
            // BUG FIX: `continue` used to skip Task.Delay when sync was off
            // and caused an endless loop that used 100% CPU.
            if (Controllers.SystemSettings.BookingSyncEnabled)
            {
                try
                {
                    await SyncAsync(stoppingToken);
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    break;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error while syncing with Booking.com");
                }
            }

            await Task.Delay(Interval, stoppingToken);
        }
    }

    private async Task SyncAsync(CancellationToken ct)
    {
        using var scope = _serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ReceptionHubDbContext>();

        var bookingId = $"BKG-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(100, 999)}";
        if (await db.Reservations.AnyAsync(r => r.ExternalReservationNumber == bookingId, ct))
            return;

        var arrival = HotelTime.CheckInUtc(HotelTime.Today.AddDays(7));
        var departure = HotelTime.CheckOutUtc(HotelTime.Today.AddDays(10));

        // Only a room that is really free for that period (a double booking used to be possible)
        var room = await db.Rooms.FirstOrDefaultAsync(
            s =>
                s.Status != RoomStatus.OutOfOrder
                && s.MaxGuests >= 2
                && !db.Reservations.Any(r =>
                    r.RoomId == s.RoomId
                    && r.Status != ReservationStatus.Cancelled
                    && r.Status != ReservationStatus.NoShow
                    && r.Status != ReservationStatus.CheckedOut
                    && r.ArrivalDate < departure
                    && r.DepartureDate > arrival
                ),
            ct
        );
        var receptionist = await db.Receptionists.FirstOrDefaultAsync(r => r.IsActive, ct);

        if (room == null || receptionist == null)
        {
            _logger.LogInformation("Booking sync: no free room for the simulated dates.");
            return;
        }

        var reservation = new Reservation
        {
            ReservationNumber = bookingId,
            ExternalReservationNumber = bookingId,
            BookingChannel = BookingChannel.BookingCom,
            ArrivalDate = arrival,
            DepartureDate = departure,
            PricePerNight = room.PricePerNightBam,
            TotalPrice = room.PricePerNightBam * 3,
            BookingCommission = Math.Round(room.PricePerNightBam * 3 * 0.15m, 2),
            Note = "Simulated reservation from Booking.com",
            RoomId = room.RoomId,
            ReceptionistId = receptionist.ReceptionistId,
            BookingPaymentStatus = "Paid online",
            GuestLanguage = "en-gb",
            IsGeniusMember = true,
            Status = ReservationStatus.Confirmed,
            Adults = 2,
            Children = 0,
        };

        db.Reservations.Add(reservation);
        db.Notifications.Add(
            new Notification
            {
                Title = "New Booking reservation!",
                Message =
                    $"New reservation {bookingId} from Booking.com for room {room.RoomNumber}, "
                    + $"{HotelTime.LocalDate(arrival):dd.MM.yyyy} - {HotelTime.LocalDate(departure):dd.MM.yyyy}.",
                Type = "Booking",
                IsRead = false,
                RelatedId = room.RoomId,
                RelatedType = "Room",
            }
        );

        await db.SaveChangesAsync(ct);
        _logger.LogInformation("Saved new Booking reservation: {BookingId}", bookingId);
    }
}
