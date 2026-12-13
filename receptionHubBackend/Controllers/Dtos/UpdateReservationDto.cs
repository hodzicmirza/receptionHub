using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class UpdateReservationDto
{
    public int? RoomId { get; set; }

    [DataType(DataType.Date)]
    public DateTime? ArrivalDate { get; set; }

    [DataType(DataType.Date)]
    public DateTime? DepartureDate { get; set; }

    [Range(1, 10)]
    public int? Adults { get; set; }

    [Range(0, 5)]
    public int? Children { get; set; }

    [Range(0, 10000)]
    [DataType(DataType.Currency)]
    public decimal? PricePerNight { get; set; }

    [Range(0, 100, ErrorMessage = "The discount must be between 0 and 100%")]
    public decimal? Discount { get; set; }

    public BookingChannel? BookingChannel { get; set; }

    public string? ExternalReservationNumber { get; set; }

    public ReservationStatus? Status { get; set; }

    [StringLength(500)]
    public string? SpecialRequests { get; set; }

    [StringLength(500)]
    public string? Note { get; set; }

    public string? DocumentImage { get; set; }
}