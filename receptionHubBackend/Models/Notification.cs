using System.ComponentModel.DataAnnotations;

namespace receptionHubBackend.Models;

public class Notification
{
    [Key]
    public int Id { get; set; }

    [Required]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Message { get; set; } = string.Empty;

    public bool IsRead { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public string? Type { get; set; } // e.g. "Booking", "System", "Warning"

    public int? RelatedId { get; set; }
    public string? RelatedType { get; set; } // "Room", "Reservation", etc.
}
