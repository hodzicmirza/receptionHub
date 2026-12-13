namespace receptionHubBackend.Models.Enums;

public enum GuestArchiveReason
{
    StayCompleted = 1,           // The guest finished the stay and left
    CancelledBeforeArrival = 2,      // Reservation cancelled, the guest never arrived
    NoShow = 3,           // No-show - the guest did not arrive and did not cancel
    MovedToArchive = 4,       // Routine archiving of old data
    DeletedByAdmin = 5,   // Archived/deleted manually by an admin
}