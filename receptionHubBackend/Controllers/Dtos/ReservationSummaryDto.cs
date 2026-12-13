using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class ReservationSummaryDto
{
    public int ReservationId { get; set; }
    public string? ReservationNumber { get; set; }
    public int RoomId { get; set; }
    public string? RoomNumber { get; set; }
    public DateTime ArrivalDate { get; set; }
    public DateTime DepartureDate { get; set; }
    public int Nights { get; set; }
    public int TotalGuests { get; set; }
    public decimal TotalPrice { get; set; }
    public ReservationStatus Status { get; set; }
    public BookingChannel BookingChannel { get; set; }
    public string? MainGuestName { get; set; }
}