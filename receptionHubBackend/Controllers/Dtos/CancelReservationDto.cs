using System.ComponentModel.DataAnnotations;

namespace receptionHubBackend.Controllers.Dtos;

public class CancelReservationDto
{
    [Required(ErrorMessage = "A cancellation reason is required")]
    [StringLength(500, ErrorMessage = "The reason can have at most 500 characters")]
    public string Reason { get; set; } = null!;
}