using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class ReservationStatusDto
{
    [Required(ErrorMessage = "Status is required")]
    public ReservationStatus Status { get; set; }

    [StringLength(500)]
    public string? Reason { get; set; }
}