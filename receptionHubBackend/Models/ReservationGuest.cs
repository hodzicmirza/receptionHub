using System.ComponentModel.DataAnnotations;

namespace receptionHubBackend.Models;

public class ReservationGuest
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int ReservationId { get; set; }

    [Required]
    public int GuestId { get; set; }

    public bool IsMainGuest { get; set; } = false; 

    [StringLength(500)]
    public string? SpecialNotes { get; set; } 

    // Navigation properties
    public virtual Reservation? Reservation { get; set; }
    public virtual Guest? Guest { get; set; }
}