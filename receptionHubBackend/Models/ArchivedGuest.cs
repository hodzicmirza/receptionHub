using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Models;

public class ArchivedGuest
{
    [Key]
    public int ArchiveId { get; set; }

    // Original ID from the Guests table (for tracing)
    public int OriginalGuestId { get; set; }

    // All guest data (copied from the Guests table)
    public string? FirstName { get; set; }
    public string? LastName { get; set; }
    public GuestType GuestType { get; set; }
    public string? CompanyName { get; set; }
    public string? ContactPerson { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Email { get; set; }
    public string? Country { get; set; }
    public string DocumentType { get; set; } = null!;
    public string DocumentImage { get; set; } = null!;
    public bool IsVip { get; set; }
    public string? ExtraInfo { get; set; }

    // Who entered the original guest
    public int OriginalReceptionistId { get; set; }

    // Dates
    public DateTime OriginalCreatedAt { get; set; }
    public DateTime? OriginalUpdatedAt { get; set; }

    // Archiving details
    public DateTime ArchivedAt { get; set; } = DateTime.UtcNow;
    public int ArchivedByReceptionistId { get; set; } 
    public GuestArchiveReason ArchiveReason { get; set; } = GuestArchiveReason.StayCompleted;

    // Link to the archived reservation (optional)
    public int? ArchivedReservationId { get; set; }

    // Note
    [StringLength(500)]
    public string? Note { get; set; }
}