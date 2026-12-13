using System;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class UpdateReceptionistDto
{
    public string? FirstName { get; set; }
    public string? LastName { get; set; }
    public string? Email { get; set; }
    public string? PhoneNumber { get; set; }
    public StaffRole? Role { get; set; } // Admin only
    public bool? IsActive { get; set; } // Admin only
    public string? ProfileImage { get; set; }
    public string? Note { get; set; }
}
