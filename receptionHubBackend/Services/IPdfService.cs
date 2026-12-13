using receptionHubBackend.Models;

namespace receptionHubBackend.Services;

public interface IPdfService
{
    Task<byte[]> GenerateGuestPdfAsync(Guest guest);
    Task<byte[]> GenerateGuestListPdfAsync(List<Guest> guests);
    Task<byte[]> GenerateReservationPdfAsync(Reservation reservation);
    Task<byte[]> GenerateReservationReportPdfAsync(List<Reservation> reservations, DateTime? from, DateTime? @to);
    Task<byte[]> GenerateOccupiedRoomsPdfAsync(List<Room> rooms);
    Task<byte[]> GenerateRoomStatusSheetPdfAsync(List<Room> rooms);
}
