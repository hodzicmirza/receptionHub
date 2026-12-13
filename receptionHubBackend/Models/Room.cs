using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Models;

public class Room
{
    [Key]
    public int RoomId { get; set; }

    [Required(ErrorMessage = "Room number is required")]
    [StringLength(10, MinimumLength = 1)]
    public string RoomNumber { get; set; } = null!;

    [Required]
    public RoomType RoomType { get; set; }

    // Capacity
    [Required]
    [Range(1, 6)]
    public int MaxGuests { get; set; }

    [Range(1, 4)]
    public int BedCount { get; set; }

    // Beds - details
    public int? DoubleBedCount { get; set; }
    public int? SingleBedCount { get; set; }
    public bool HasExtraBed { get; set; }

    // Price
    [Required]
    [Range(10, 1000)]
    [DataType(DataType.Currency)]
    public decimal PricePerNightBam { get; set; }

    // Description
    [StringLength(500)]
    public string? Description { get; set; }

    [StringLength(200)]
    public string? ShortDescription { get; set; }

    // Amenities
    public bool HasTv { get; set; } = true;
    public bool HasAirConditioning { get; set; } = true;
    public bool HasMiniBar { get; set; } = false;
    public bool HasCityView { get; set; } = false;
    public bool HasWiFi { get; set; } = true;
    public bool HasDesk { get; set; } = false;
    public bool HasHairDryer { get; set; } = true;
    public bool HasIron { get; set; } = false;
    public bool HasBathroom { get; set; } = true;
    public bool HasShower { get; set; } = true;

    // Status
    [Required]
    public RoomStatus Status { get; set; } = RoomStatus.Available;

    public DateTime? PlannedRelease { get; set; } // For rooms being cleaned

    // Images
    public string? MainImage { get; set; }

    // Notes
    [StringLength(500)]
    public string? Note { get; set; }

    // Metadata
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public int? CreatedByReceptionistId { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public int? UpdatedByReceptionistId { get; set; }

    public ICollection<Reservation>? Reservations { get; set; }

}