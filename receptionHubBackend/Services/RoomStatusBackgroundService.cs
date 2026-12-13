using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Services;

/// <summary>
/// Every 5 minutes:
///  1. automatically checks out guests whose check-out time (11:00) has passed - the room goes to cleaning,
///  2. syncs room statuses (Available / Reserved) with today's arrivals,
///  3. creates daily notifications for arrivals and departures (without duplicates).
/// </summary>
public class RoomStatusBackgroundService : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(5);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<RoomStatusBackgroundService> _logger;

    public RoomStatusBackgroundService(IServiceScopeFactory scopeFactory, ILogger<RoomStatusBackgroundService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("RoomStatusBackgroundService started");

        // Wait briefly for the app to start
        await Task.Delay(TimeSpan.FromSeconds(10), stoppingToken);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<ReceptionHubDbContext>();
                var logService = scope.ServiceProvider.GetRequiredService<ILogService>();

                var checkedOut = await AutoCheckOutAsync(db, stoppingToken);
                var changedRooms = await SyncRoomsAsync(db, stoppingToken);
                await CreateDailyNotificationsAsync(db, stoppingToken);

                if (checkedOut > 0 || changedRooms > 0)
                {
                    await logService.LogInfoAsync(
                        $"Automatic update: {checkedOut} guests checked out, {changedRooms} rooms changed status.",
                        "RoomStatusBackgroundService"
                    );
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in RoomStatusBackgroundService");
            }

            await Task.Delay(Interval, stoppingToken);
        }
    }

    private static async Task<int> AutoCheckOutAsync(ReceptionHubDbContext db, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var forCheckOut = await db
            .Reservations.Include(r => r.Room)
            .Where(r => r.Status == ReservationStatus.CheckedIn && r.DepartureDate <= now)
            .ToListAsync(ct);

        foreach (var res in forCheckOut)
        {
            res.Status = ReservationStatus.CheckedOut;
            res.UpdatedAt = now;
            if (res.Room != null && res.Room.Status != RoomStatus.OutOfOrder)
            {
                res.Room.Status = RoomStatus.Cleaning;
                res.Room.UpdatedAt = now;
            }
        }

        if (forCheckOut.Count > 0)
            await db.SaveChangesAsync(ct);
        return forCheckOut.Count;
    }

    private static async Task<int> SyncRoomsAsync(ReceptionHubDbContext db, CancellationToken ct)
    {
        var rooms = await db
            .Rooms.Where(s => s.Status == RoomStatus.Available || s.Status == RoomStatus.Reserved || s.Status == RoomStatus.Occupied)
            .ToListAsync(ct);

        var changed = 0;
        foreach (var room in rooms)
        {
            var newStatus = await RoomStatusService.CalculateStatusAsync(db, room.RoomId, room.Status, ct);
            // An occupied room without a checked-in guest is not set back to available automatically
            // (the guest may have been placed manually) - unless it was occupied because of an old reservation.
            if (room.Status == RoomStatus.Occupied && newStatus != RoomStatus.Occupied)
                continue;
            if (newStatus != room.Status)
            {
                room.Status = newStatus;
                room.UpdatedAt = DateTime.UtcNow;
                changed++;
            }
        }

        if (changed > 0)
            await db.SaveChangesAsync(ct);
        return changed;
    }

    private static async Task CreateDailyNotificationsAsync(ReceptionHubDbContext db, CancellationToken ct)
    {
        var today = HotelTime.Today;
        var odUtc = HotelTime.StartOfDayUtc(today);
        var doUtc = HotelTime.StartOfDayUtc(today.AddDays(1));

        var arrivals = await db
            .Reservations.AsNoTracking()
            .Where(r => r.Status == ReservationStatus.Confirmed && r.ArrivalDate >= odUtc && r.ArrivalDate < doUtc)
            .Select(r => new { r.RoomId, r.ReservationNumber, RoomNumber = r.Room!.RoomNumber })
            .ToListAsync(ct);

        var departures = await db
            .Reservations.AsNoTracking()
            .Where(r => r.Status == ReservationStatus.CheckedIn && r.DepartureDate >= odUtc && r.DepartureDate < doUtc)
            .Select(r => new { r.RoomId, r.ReservationNumber, RoomNumber = r.Room!.RoomNumber })
            .ToListAsync(ct);

        var candidates = arrivals
            .Select(r => new Notification
            {
                Title = "Today - Guest arrival",
                Message = $"Room {r.RoomNumber} (reservation {r.ReservationNumber}) expects a guest arrival today.",
                Type = "Booking",
                RelatedId = r.RoomId,
                RelatedType = "Room",
            })
            .Concat(
                departures.Select(r => new Notification
                {
                    Title = "Today - Guest departure",
                    Message = $"Room {r.RoomNumber} (reservation {r.ReservationNumber}) is vacated today (check-out by 11:00).",
                    Type = "Booking",
                    RelatedId = r.RoomId,
                    RelatedType = "Room",
                })
            )
            .ToList();

        if (candidates.Count == 0)
            return;

        var messages = candidates.Select(k => k.Message).ToList();
        var existing = await db
            .Notifications.Where(n => n.CreatedAt >= odUtc && messages.Contains(n.Message))
            .Select(n => n.Message)
            .ToListAsync(ct);

        var newOnes = candidates.Where(k => !existing.Contains(k.Message)).ToList();
        if (newOnes.Count == 0)
            return;

        foreach (var n in newOnes)
        {
            n.CreatedAt = DateTime.UtcNow;
            n.IsRead = false;
        }

        db.Notifications.AddRange(newOnes);
        await db.SaveChangesAsync(ct);
    }
}
