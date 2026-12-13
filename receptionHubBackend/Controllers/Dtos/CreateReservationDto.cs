using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class CreateReservationDto
{
    [Required(ErrorMessage = "Room is required")]
    public int RoomId { get; set; }

    [Required(ErrorMessage = "The arrival date is required")]
    [DataType(DataType.Date)]
    public DateTime ArrivalDate { get; set; }

    [Required(ErrorMessage = "The departure date is required")]
    [DataType(DataType.Date)]
    [CustomValidation(typeof(CreateReservationDto), nameof(ValidateDates))]
    public DateTime DepartureDate { get; set; }

    [Required]
    [Range(1, 10)]
    public int Adults { get; set; } = 1;

    [Range(0, 5)]
    public int Children { get; set; } = 0;

    [Required]
    [Range(0, 10000)]
    [DataType(DataType.Currency)]
    public decimal PricePerNight { get; set; }

    [Range(0, 100, ErrorMessage = "The discount must be between 0 and 100%")]
    public decimal? Discount { get; set; }

    [Required]
    public BookingChannel BookingChannel { get; set; }

    public string? ExternalReservationNumber { get; set; }

    [StringLength(500)]
    public string? SpecialRequests { get; set; }

    [StringLength(500)]
    public string? Note { get; set; }

    public string? DocumentImage { get; set; }

    // IDs of the guests to add to the reservation
    public List<int>? GuestIds { get; set; }

    // Optional - main guest
    public int? MainGuestId { get; set; }

    // Companions (additional guests) not yet in the database - created together with the reservation
    [MaxLength(15)]
    public List<CompanionDto>? Companions { get; set; }

    public static ValidationResult? ValidateDates(DateTime departure, ValidationContext context)
    {
        var instance = (CreateReservationDto)context.ObjectInstance;

        if (departure <= instance.ArrivalDate)
        {
            return new ValidationResult("The departure date must be after the arrival date");
        }

        return ValidationResult.Success;
    }
}

public class CompanionDto
{
    [Required(ErrorMessage = "The companion's name is required")]
    [StringLength(50, MinimumLength = 1)]
    public string FirstName { get; set; } = null!;

    [StringLength(50)]
    public string? LastName { get; set; }
}
