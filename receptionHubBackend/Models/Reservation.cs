using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Models;

public class Reservation
{
    [Key]
    public int ReservationId { get; set; }

    // Reservation number - the unique reference shown to guests
    [Required]
    [StringLength(20)]
    public string? ReservationNumber { get; set; } // Npr. "R-2024-0001"

    // Foreign keys
    [Required]
    public ICollection<ReservationGuest> ReservationGuests { get; set; } = new List<ReservationGuest>();

    [Required]
    public int RoomId { get; set; } // Room being booked

    [Required]
    public int ReceptionistId { get; set; } // Who created the reservation

    // Dates
    [Required(ErrorMessage = "The arrival date is required")]
    [DataType(DataType.Date)]
    public DateTime ArrivalDate { get; set; } // Check-in

    [Required(ErrorMessage = "The departure date is required")]
    [DataType(DataType.Date)]
    public DateTime DepartureDate { get; set; } // Check-out

    // Number of nights (calculated)
    public int Nights => receptionHubBackend.Services.HotelTime.Nights(ArrivalDate, DepartureDate);

    // Guests
    [Required]
    [Range(1, 10)]
    public int Adults { get; set; } = 1;

    [Range(0, 5)]
    public int Children { get; set; } = 0;

    public int TotalGuests => Adults + Children;

    // Prices
    [Required]
    [DataType(DataType.Currency)]
    public decimal PricePerNight { get; set; } // Price at the time of booking

    [DataType(DataType.Currency)]
    public decimal? Discount { get; set; } // Discount (if approved by the receptionist)

    [DataType(DataType.Currency)]
    public decimal TotalPrice { get; set; } // (PricePerNight * Nights) - Discount

    // Booking channel
    [Required]
    public BookingChannel BookingChannel { get; set; }

    // IF FROM BOOKING.COM
    public string? ExternalReservationNumber { get; set; }
    
    [DataType(DataType.Currency)]
    public decimal? BookingCommission { get; set; } // Amount paid to Booking.com
    
    public string? BookingPaymentStatus { get; set; } // Npr. "Paid online", "Pay at hotel"
    
    public string? GuestLanguage { get; set; } // Npr. "en-gb"
    
    public bool IsGeniusMember { get; set; } = false;

    // Statuses
    [Required]
    public ReservationStatus Status { get; set; } = ReservationStatus.Confirmed;

    // Special requests
    [StringLength(500)]
    public string? SpecialRequests { get; set; }

    [StringLength(500)]
    public string? Note { get; set; }

    public string? DocumentImage { get; set; } // Base64 image of the ID document

    // History
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CancelledAt { get; set; }
    public string? CancellationReason { get; set; }
    public DateTime? UpdatedAt { get; set; }

    // Navigation properties (for Entity Framework)
    public virtual Room? Room { get; set; }
    public virtual Receptionist? Receptionist { get; set; }
}