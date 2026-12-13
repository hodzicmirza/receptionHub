namespace receptionHubBackend.Controllers.Dtos;

public class ReservationGuestDto
{
    public int Id { get; set; }
    public int ReservationId { get; set; }
    public int GuestId { get; set; }
    public string? GuestFirstName { get; set; }
    public string? GuestLastName { get; set; }
    public string? CompanyName { get; set; }
    public bool IsMainGuest { get; set; }
    public string? SpecialNotes { get; set; }
    public string? ReservationNumber { get; set; }
}