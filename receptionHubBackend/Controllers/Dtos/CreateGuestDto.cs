using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class CreateGuestDto : IValidatableObject
{
    [Required(ErrorMessage = "Guest type is required")]
    public GuestType GuestType { get; set; }

    [StringLength(50, MinimumLength = 2, ErrorMessage = "The first name must be between 2 and 50 characters")]
    public string? FirstName { get; set; }

    [StringLength(50, MinimumLength = 2, ErrorMessage = "The last name must be between 2 and 50 characters")]
    public string? LastName { get; set; }

    [StringLength(100, ErrorMessage = "The company name can have at most 100 characters")]
    public string? CompanyName { get; set; }

    [StringLength(100, ErrorMessage = "The contact person can have at most 100 characters")]
    public string? ContactPerson { get; set; }

    [Phone(ErrorMessage = "The phone number is not valid")]
    [StringLength(20, ErrorMessage = "The phone number can have at most 20 characters")]
    public string? PhoneNumber { get; set; }

    [EmailAddress(ErrorMessage = "The email is not valid")]
    [StringLength(100, ErrorMessage = "The email can have at most 100 characters")]
    public string? Email { get; set; }

    [StringLength(100, ErrorMessage = "The country can have at most 100 characters")]
    public string? Country { get; set; }

    [Required(ErrorMessage = "Document type is required")]
    [StringLength(50, ErrorMessage = "The document type can have at most 50 characters")]
    public string DocumentType { get; set; } = null!;

    [Required(ErrorMessage = "The document scan is required")]
    public string DocumentImage { get; set; } = null!;

    public bool IsVip { get; set; } = false;

    [StringLength(500, ErrorMessage = "The note can have at most 500 characters")]
    public string? ExtraInfo { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (GuestType == GuestType.Company && string.IsNullOrWhiteSpace(CompanyName))
        {
            yield return new ValidationResult("The company name is required for companies.", new[] { nameof(CompanyName) });
        }
        if (GuestType == GuestType.Individual && string.IsNullOrWhiteSpace(FirstName))
        {
            yield return new ValidationResult("The first name is required for individuals.", new[] { nameof(FirstName) });
        }
    }
}