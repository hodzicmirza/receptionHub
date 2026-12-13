using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class UpdateRoomDto
{
    [StringLength(10, MinimumLength = 1, ErrorMessage = "The room number must be between 1 and 10 characters")]
    public string? RoomNumber { get; set; }

    public RoomType? RoomType { get; set; }

    [Range(1, 6, ErrorMessage = "The maximum number of guests must be between 1 and 6")]
    public int? MaxGuests { get; set; }

    [Range(1, 4, ErrorMessage = "The number of beds must be between 1 and 4")]
    public int? BedCount { get; set; }

    public int? DoubleBedCount { get; set; }
    public int? SingleBedCount { get; set; }
    public bool? HasExtraBed { get; set; }

    [Range(10, 1000, ErrorMessage = "The price must be between 10 and 1000 BAM")]
    [DataType(DataType.Currency)]
    public decimal? PricePerNightBam { get; set; }

    [StringLength(500, ErrorMessage = "The description can have at most 500 characters")]
    public string? Description { get; set; }

    [StringLength(200, ErrorMessage = "The short description can have at most 200 characters")]
    public string? ShortDescription { get; set; }

    // Amenities
    public bool? HasTv { get; set; }
    public bool? HasAirConditioning { get; set; }
    public bool? HasMiniBar { get; set; }
    public bool? HasCityView { get; set; }
    public bool? HasWiFi { get; set; }
    public bool? HasDesk { get; set; }
    public bool? HasHairDryer { get; set; }
    public bool? HasIron { get; set; }
    public bool? HasBathroom { get; set; }
    public bool? HasShower { get; set; }

    // Status
    public RoomStatus? Status { get; set; }
    public DateTime? PlannedRelease { get; set; }

    public string? MainImage { get; set; }

    [StringLength(500, ErrorMessage = "The note can have at most 500 characters")]
    public string? Note { get; set; }
}