using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class RoomDto
{
    public int RoomId { get; set; }
    public string RoomNumber { get; set; } = null!;
    public RoomType RoomType { get; set; }
    public int MaxGuests { get; set; }
    public int BedCount { get; set; }
    public int? DoubleBedCount { get; set; }
    public int? SingleBedCount { get; set; }
    public bool HasExtraBed { get; set; }
    public decimal PricePerNightBam { get; set; }
    public string? Description { get; set; }
    public string? ShortDescription { get; set; }

    // Amenities
    public bool HasTv { get; set; }
    public bool HasAirConditioning { get; set; }
    public bool HasMiniBar { get; set; }
    public bool HasCityView { get; set; }
    public bool HasWiFi { get; set; }
    public bool HasDesk { get; set; }
    public bool HasHairDryer { get; set; }
    public bool HasIron { get; set; }
    public bool HasBathroom { get; set; }
    public bool HasShower { get; set; }

    // Status
    public RoomStatus Status { get; set; }
    public DateTime? PlannedRelease { get; set; }

    // Images and notes
    public string? MainImage { get; set; }
    public string? Note { get; set; }

    // Metadata
    public DateTime CreatedAt { get; set; }
    public int? CreatedByReceptionistId { get; set; }
    public DateTime? UpdatedAt { get; set; }

    // Additional - number of active reservations (optional)
    public int ActiveReservationCount { get; set; }
}