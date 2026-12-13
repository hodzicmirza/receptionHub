using System.ComponentModel.DataAnnotations;

namespace receptionHubBackend.Controllers.Dtos;

public class AvailabilityCheckDto
{
    [Required(ErrorMessage = "Room ID is required")]
    public int RoomId { get; set; }

    [Required(ErrorMessage = "The arrival date is required")]
    [DataType(DataType.Date)]
    public DateTime ArrivalDate { get; set; }

    [Required(ErrorMessage = "The departure date is required")]
    [DataType(DataType.Date)]
    public DateTime DepartureDate { get; set; }
}