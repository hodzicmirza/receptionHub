using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Models;

public class Guest
{
    [Key]
    public int GuestId { get; set; }

    [Required]
    public GuestType GuestType { get; set; } = GuestType.Individual;

    [StringLength(50, MinimumLength = 2, ErrorMessage = "The first name must be between 2 and 50 characters")]
    public string? FirstName { get; set; }

    [StringLength(50, MinimumLength = 2, ErrorMessage = "The last name must be between 2 and 50 characters")]
    public string? LastName { get; set; }


    // FOR COMPANIES
    public string? CompanyName { get; set; }
    public string? ContactPerson { get; set; }

    // Contact
    public string? PhoneNumber { get; set; }

    [EmailAddress(ErrorMessage = "The email is not valid")]
    [StringLength(100)]
    public string? Email { get; set; }

    // Home address
    public string? Country { get; set; }

    // Documents
    [Required(ErrorMessage = "Document type is required")]
    public string DocumentType { get; set; } = null!;
    public string DocumentImage { get; set; } = null!;

    // VIP status
    public bool IsVip { get; set; } = false;
    public string? ExtraInfo { get; set; }
    // Metadata
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [Required]
    public int ReceptionistId { get; set; } // Which receptionist entered the guest
    public DateTime? UpdatedAt { get; set; }

    // Audit fields
    public virtual ICollection<ReservationGuest> GuestReservations { get; set; } = new List<ReservationGuest>();

}