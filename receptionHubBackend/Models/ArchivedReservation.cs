using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Models;

public class ArchivedReservation
{
    [Key]
    public int ArchiveId { get; set; }

    // Original ID from the Reservations table
    public int OriginalReservationId { get; set; }

    // Original guest ID (from the Guests table)
    public int OriginalGuestId { get; set; }

    // Reservation data (copy)
    public string ReservationNumber { get; set; } = null!;
    public int RoomId { get; set; }
    public string RoomNumber { get; set; } = null!; // Room number is stored directly
    public DateTime ArrivalDate { get; set; }
    public DateTime DepartureDate { get; set; }
    public int Nights { get; set; }
    public int Adults { get; set; }
    public int Children { get; set; }
    public int TotalGuests { get; set; }
    public decimal PricePerNight { get; set; }
    public decimal? Discount { get; set; }
    public decimal TotalPrice { get; set; }
    public BookingChannel BookingChannel { get; set; }
    public string? ExternalReservationNumber { get; set; }
    public ReservationStatus Status { get; set; }
    public string? SpecialRequests { get; set; }
    public string? Note { get; set; }

    // Who created the original reservation
    public int OriginalReceptionistId { get; set; }
    public DateTime OriginalCreatedAt { get; set; }

    // Cancellation details (if cancelled)
    public DateTime? OriginalCancelledAt { get; set; }
    public string? OriginalCancellationReason { get; set; }

    // Archiving details
    public DateTime ArchivedAt { get; set; } = DateTime.UtcNow;
    public int ArchivedByReceptionistId { get; set; }
    public ReservationArchiveReason ArchiveReason { get; set; } = ReservationArchiveReason.Completed;

}