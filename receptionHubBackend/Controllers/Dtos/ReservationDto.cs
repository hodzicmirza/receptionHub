using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class ReservationDto
{
    public int ReservationId { get; set; }
    public string? ReservationNumber { get; set; }
    public int RoomId { get; set; }
    public string? RoomNumber { get; set; }
    public int ReceptionistId { get; set; }
    public string? ReceptionistName { get; set; }
    public DateTime ArrivalDate { get; set; }
    public DateTime DepartureDate { get; set; }
    public int Nights { get; set; }
    public int Adults { get; set; }
    public int Children { get; set; }
    public int TotalGuests { get; set; }
    public decimal PricePerNight { get; set; }
    public decimal? Discount { get; set; }
    public decimal TotalPrice { get; set; }
    public BookingChannel BookingChannel { get; set; }
    public string? ExternalReservationNumber { get; set; }
    public ReservationStatus Status { get; set; }
    public string? SpecialRequests { get; set; }
    public string? Note { get; set; }
    public string? DocumentImage { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<ReservationGuestDto>? Guests { get; set; }
    public int GuestCount => Guests?.Count ?? 0;
}