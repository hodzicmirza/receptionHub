using Microsoft.EntityFrameworkCore;
using receptionHubBackend.Data;
using receptionHubBackend.Models;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Services;

public class ArchiveService : IArchiveService
{
    private readonly ReceptionHubDbContext _db;
    private readonly ILogService _logService;

    public ArchiveService(ReceptionHubDbContext db, ILogService logService)
    {
        _db = db;
        _logService = logService;
    }

    // Reservations stay visible in the app for this many days after departure
    public const int RetentionDays = 30;

    // AUTOMATIC ARCHIVING - run by the background service
    // Only FINISHED reservations (checked out, cancelled, no-show) older than 30 days are archived.
    // Confirmed/checked-in reservations are never archived automatically - staff must resolve them.
    // Guests are NOT archived automatically - they are the hotel's history (returning guest search).
    public async Task<int> ArchiveCompletedReservationsAsync()
    {
        var limit = HotelTime.StartOfDayUtc(HotelTime.Today.AddDays(-RetentionDays));
        var archived = 0;

        var completedReservations = await _db.Reservations
            .Where(r => r.DepartureDate < limit
                && (r.Status == ReservationStatus.CheckedOut
                    || r.Status == ReservationStatus.Cancelled
                    || r.Status == ReservationStatus.NoShow))
            .Include(r => r.ReservationGuests)
            .Include(r => r.Room)
            .Take(500)
            .ToListAsync();

        foreach (var res in completedReservations)
        {
            await ArchiveReservationAsync(res);
            archived++;
        }

        if (archived > 0)
        {
            await _logService.LogInfoAsync($"Automatically archived {archived} completed reservations", "ArchiveService");
        }

        return archived;
    }

    // MANUAL ARCHIVING - called by a receptionist
    public async Task<bool> ArchiveReservationAsync(int reservationId, int archivedByReceptionistId)
    {
        var reservation = await _db.Reservations
            .Include(r => r.ReservationGuests)
                .ThenInclude(rg => rg.Guest)
            .Include(r => r.Room)
            .FirstOrDefaultAsync(r => r.ReservationId == reservationId);

        if (reservation == null)
        {
            await _logService.LogWarningAsync($"Attempt to archive a non-existent reservation ID: {reservationId}", "ArchiveService");
            return false;
        }

        await ArchiveReservationAsync(reservation, archivedByReceptionistId);
        return true;
    }

    // MANUAL GUEST ARCHIVING
    public async Task<bool> ArchiveGuestAsync(int guestId, int archivedByReceptionistId)
    {
        var guest = await _db.Guests
            .Include(g => g.GuestReservations)
            .FirstOrDefaultAsync(g => g.GuestId == guestId);

        if (guest == null)
        {
            await _logService.LogWarningAsync($"Attempt to archive a non-existent guest ID: {guestId}", "ArchiveService");
            return false;
        }

        // A guest linked to any (non-archived) reservation cannot be archived (FK)
        var activeReservations = await _db.ReservationGuests.AnyAsync(rg => rg.GuestId == guestId);

        if (activeReservations)
        {
            await _logService.LogWarningAsync(
                $"Guest ID: {guestId} has active reservations and cannot be archived",
                "ArchiveService");
            return false;
        }

        // Archive the guest
        var archivedGuest = new ArchivedGuest
        {
            OriginalGuestId = guest.GuestId,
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
            OriginalReceptionistId = guest.ReceptionistId,
            OriginalCreatedAt = guest.CreatedAt,
            OriginalUpdatedAt = guest.UpdatedAt,
            ArchivedAt = DateTime.UtcNow,
            ArchivedByReceptionistId = archivedByReceptionistId,
            ArchiveReason = GuestArchiveReason.StayCompleted
        };

        _db.ArchivedGuests.Add(archivedGuest);
        _db.Guests.Remove(guest);
        await _db.SaveChangesAsync();

        await _logService.LogActionAsync(
            $"Guest archived: {(guest.GuestType == GuestType.Individual ? $"{guest.FirstName} {guest.LastName}" : guest.CompanyName)}",
            archivedByReceptionistId,
            guestId
        );

        return true;
    }

    // PRIVATE METHOD FOR ARCHIVING A RESERVATION
    private async Task ArchiveReservationAsync(Reservation res, int? archivedByReceptionistId = null)
    {
        var archivedRes = new ArchivedReservation
        {
            OriginalReservationId = res.ReservationId,
            OriginalGuestId = res.ReservationGuests?.OrderByDescending(g => g.IsMainGuest).FirstOrDefault()?.GuestId ?? 0,
            ReservationNumber = res.ReservationNumber ?? "",
            RoomId = res.RoomId,
            RoomNumber = res.Room?.RoomNumber ?? "Unknown",
            ArrivalDate = res.ArrivalDate,
            DepartureDate = res.DepartureDate,
            Nights = res.Nights,
            Adults = res.Adults,
            Children = res.Children,
            TotalGuests = res.TotalGuests,
            PricePerNight = res.PricePerNight,
            Discount = res.Discount,
            TotalPrice = res.TotalPrice,
            BookingChannel = res.BookingChannel,
            ExternalReservationNumber = res.ExternalReservationNumber,
            Status = res.Status,
            SpecialRequests = res.SpecialRequests,
            Note = res.Note,
            OriginalReceptionistId = res.ReceptionistId,
            OriginalCreatedAt = res.CreatedAt,
            OriginalCancelledAt = res.CancelledAt,
            OriginalCancellationReason = res.CancellationReason,
            ArchivedAt = DateTime.UtcNow,
            ArchivedByReceptionistId = archivedByReceptionistId ?? res.ReceptionistId,
            ArchiveReason = res.Status switch
            {
                ReservationStatus.Cancelled => ReservationArchiveReason.CancelledByGuest,
                ReservationStatus.NoShow => ReservationArchiveReason.NoShow,
                ReservationStatus.CheckedOut => ReservationArchiveReason.Completed,
                _ => ReservationArchiveReason.MovedToArchive,
            }
        };

        _db.ArchivedReservations.Add(archivedRes);

        // Guest links (ReservationGuest) are deleted by cascade with the reservation
        _db.Reservations.Remove(res);
        await _db.SaveChangesAsync();

        await _logService.LogActionAsync(
            $"Reservation {res.ReservationNumber} archived",
            archivedByReceptionistId ?? res.ReceptionistId,
            null
        );
    }
}
