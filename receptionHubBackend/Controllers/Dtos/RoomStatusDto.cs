using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class RoomStatusDto
{
    [Required(ErrorMessage = "Status is required")]
    public RoomStatus Status { get; set; }

    public DateTime? PlannedRelease { get; set; }
}