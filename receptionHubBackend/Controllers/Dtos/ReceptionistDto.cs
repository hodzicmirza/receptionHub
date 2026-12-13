using System;

namespace receptionHubBackend.Controllers.Dtos;

public class ReceptionistDto
{
    public int ReceptionistId { get; set; }
    public string FirstName { get; set; } = null!;
    public string LastName { get; set; } = null!;
    public string Username { get; set; } = null!;
    public string? Email { get; set; }
    public string? PhoneNumber { get; set; }
    // Sent as a string (e.g. "Admin" or "Receptionist")
    public string Role { get; set; } = null!;
    public bool IsActive { get; set; }
    public DateTime AccountCreatedAt { get; set; }
    public DateTime? LastLogin { get; set; }
    public string? ProfileImage { get; set; }
    public string? Note { get; set; }
}
