namespace receptionHubBackend.Models.Enums;

public enum ReservationArchiveReason
{
    Completed = 1,        // The guest stayed and left - normal completion
    CancelledByGuest = 2,         // The guest cancelled before arrival
    CancelledByHotel = 3,        // The hotel cancelled (e.g. renovation, double booking)
    NoShow = 4,           // No-show - the guest did not arrive
    EarlyDeparture = 5,     // The guest left early
    ExtendedStay = 6,         // The guest extended the stay, so the original part is archived
    MovedToArchive = 7,      // Routine archiving of old data
    DeletedByAdmin = 8   // Archived manually by an admin
}