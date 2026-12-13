public interface IArchiveService
{
    Task<int> ArchiveCompletedReservationsAsync(); 
    Task<bool> ArchiveReservationAsync(int reservationId, int archivedByReceptionistId);
    Task<bool> ArchiveGuestAsync(int guestId, int archivedByReceptionistId);
}