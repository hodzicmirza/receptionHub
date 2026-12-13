using System.ComponentModel.DataAnnotations;

namespace receptionHubBackend.Controllers.Dtos;

public class UpdateReservationGuestDto
{
    public bool? IsMainGuest { get; set; }

    [StringLength(500, ErrorMessage = "The note can have at most 500 characters")]
    public string? SpecialNotes { get; set; }
}