using System.ComponentModel.DataAnnotations;

namespace receptionHubBackend.Controllers.Dtos;

public class CreateReservationGuestDto
{
    [Required(ErrorMessage = "Reservation ID is required")]
    public int ReservationId { get; set; }

    [Required(ErrorMessage = "Guest ID is required")]
    public int GuestId { get; set; }

    public bool IsMainGuest { get; set; } = false;

    [StringLength(500, ErrorMessage = "The note can have at most 500 characters")]
    public string? SpecialNotes { get; set; }
}