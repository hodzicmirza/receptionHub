using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class GuestDto
{
    public int GuestId { get; set; }
    public GuestType GuestType { get; set; }
    public string? FirstName { get; set; }
    public string? LastName { get; set; }
    public string? CompanyName { get; set; }
    public string? ContactPerson { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Email { get; set; }
    public string? Country { get; set; }
    public string DocumentType { get; set; } = null!;
    public string? DocumentImage { get; set; }
    public bool HasDocument { get; set; }
    public bool IsVip { get; set; }
    public string? ExtraInfo { get; set; }
    public DateTime CreatedAt { get; set; }
    public int ReceptionistId { get; set; }
    public int ReservationCount { get; set; }
}