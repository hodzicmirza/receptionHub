using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Data;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Services;

/// <summary>
/// The hotel works in local time (Europe/Sarajevo); the database stores UTC.
/// Check-in is at 14:00 and check-out at 11:00, local time.
/// </summary>
public static class HotelTime
{
    public const int CheckInSat = 14;
    public const int CheckOutSat = 11;

    private static readonly TimeZoneInfo Tz = LoadZone();

    private static TimeZoneInfo LoadZone()
    {
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("Europe/Sarajevo");
        }
        catch
        {
            return TimeZoneInfo.Local;
        }
    }

    /// <summary>Today's date in the hotel's local time.</summary>
    public static DateTime Today => LocalDate(DateTime.UtcNow);

    public static DateTime LocalDate(DateTime utc) =>
        TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), Tz).Date;

    /// <summary>Local date + hour -> UTC.</summary>
    public static DateTime UUtc(DateTime datum, int sat) =>
        TimeZoneInfo.ConvertTimeToUtc(
            DateTime.SpecifyKind(datum.Date.AddHours(sat), DateTimeKind.Unspecified),
            Tz
        );

    public static DateTime CheckInUtc(DateTime datum) => UUtc(datum, CheckInSat);

    public static DateTime CheckOutUtc(DateTime datum) => UUtc(datum, CheckOutSat);

    /// <summary>Start of the local day (00:00) in UTC.</summary>
    public static DateTime StartOfDayUtc(DateTime datum) => UUtc(datum, 0);

    public static int Nights(DateTime arrivalUtc, DateTime departureUtc) =>
        Math.Max(0, (LocalDate(departureUtc) - LocalDate(arrivalUtc)).Days);
}

public interface IRoomStatusService
{
    /// <summary>
    /// Syncs a room's status with the state of its reservations.
    /// Does not touch rooms that are out of order or being cleaned (staff change those manually).
    /// </summary>
    Task RefreshStatusAsync(int roomId, CancellationToken ct = default);
}

public class RoomStatusService : IRoomStatusService
{
    private readonly ReceptionHubDbContext _db;

    public RoomStatusService(ReceptionHubDbContext db)
    {
        _db = db;
    }

    public async Task RefreshStatusAsync(int roomId, CancellationToken ct = default)
    {
        var room = await _db.Rooms.FindAsync(new object[] { roomId }, ct);
        if (room == null || room.Status == RoomStatus.OutOfOrder)
            return;

        var newStatus = await CalculateStatusAsync(_db, roomId, room.Status, ct);
        if (newStatus != room.Status)
        {
            room.Status = newStatus;
            room.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
    }

    public static async Task<RoomStatus> CalculateStatusAsync(
        ReceptionHubDbContext db,
        int roomId,
        RoomStatus current,
        CancellationToken ct = default
    )
    {
        if (current == RoomStatus.OutOfOrder)
            return current;

        // A guest is checked in -> the room is occupied
        var hasCheckedIn = await db.Reservations.AnyAsync(
            r => r.RoomId == roomId && r.Status == ReservationStatus.CheckedIn,
            ct
        );
        if (hasCheckedIn)
            return RoomStatus.Occupied;

        // Cleaning stays until staff finish it manually
        if (current == RoomStatus.Cleaning)
            return current;

        // A confirmed reservation arriving today (or late) whose departure has not passed -> reserved
        var todayEndUtc = HotelTime.StartOfDayUtc(HotelTime.Today.AddDays(1));
        var now = DateTime.UtcNow;
        var guestExpected = await db.Reservations.AnyAsync(
            r =>
                r.RoomId == roomId
                && r.Status == ReservationStatus.Confirmed
                && r.ArrivalDate < todayEndUtc
                && r.DepartureDate > now,
            ct
        );

        return guestExpected ? RoomStatus.Reserved : RoomStatus.Available;
    }
}
