using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Models;

public class Receptionist
{
    [Key]
    public int ReceptionistId { get; set; }

    // Personal data
    [Required(ErrorMessage = "First name is required")]
    [StringLength(50, MinimumLength = 2, ErrorMessage = "The first name must be between 2 and 50 characters")]
    public string FirstName { get; set; } = null!;

    [Required(ErrorMessage = "Last name is required")]
    [StringLength(50, MinimumLength = 2, ErrorMessage = "The last name must be between 2 and 50 characters")]
    public string LastName { get; set; } = null!;

    // Contact
    public string? PhoneNumber { get; set; }

    [EmailAddress(ErrorMessage = "The email is not valid")]
    [StringLength(100)]
    public string? Email { get; set; }

    // Account data
    [Required(ErrorMessage = "Username is required")]
    [StringLength(50, MinimumLength = 2, ErrorMessage = "The username must be between 2 and 50 characters")]
    public string Username { get; set; } = null!;

    [Required(ErrorMessage = "Password is required")]
    public string PasswordHash { get; set; } = null!;

    public bool IsActive { get; set; } = true;

    public DateTime? LastLogin { get; set; }

    [Required]
    public StaffRole Role { get; set; } = StaffRole.Receptionist;

    // Metadata
    public DateTime AccountCreatedAt { get; set; } = DateTime.UtcNow;

    public string? ProfileImage { get; set; }

    public string? Note { get; set; }

    public ICollection<Reservation>? Reservations { get; set; }

}