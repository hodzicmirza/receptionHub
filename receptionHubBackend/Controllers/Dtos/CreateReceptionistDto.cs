using System;
using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class CreateReceptionistDto
{
    [Required(ErrorMessage = "First name is required")]
    public string FirstName { get; set; } = null!;

    [Required(ErrorMessage = "Last name is required")]
    public string LastName { get; set; } = null!;

    [Required(ErrorMessage = "Username is required")]
    [StringLength(50, MinimumLength = 3, ErrorMessage = "The username must have 3-50 characters")]
    [RegularExpression(@"^[A-Za-z0-9._-]+$", ErrorMessage = "The username may contain only letters, digits and . _ -")]
    public string Username { get; set; } = null!;

    [EmailAddress(ErrorMessage = "The email is not valid")]
    public string? Email { get; set; }

    public string? PhoneNumber { get; set; }

    [Required(ErrorMessage = "Role is required")]
    public StaffRole Role { get; set; }

    [Required(ErrorMessage = "Password is required")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "The password must have at least 8 characters")]
    [RegularExpression(@"^(?=.*[A-Za-z])(?=.*\d).+$", ErrorMessage = "The password must contain at least one letter and one digit")]
    public string Password { get; set; } = null!;

    public string? ProfileImage { get; set; }
    public string? Note { get; set; }
}
