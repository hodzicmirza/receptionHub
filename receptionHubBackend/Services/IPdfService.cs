using receptionHubBackend.Models;

namespace receptionHubBackend.Services;

public interface IPdfService
{
    Task<byte[]> GenerisiGostPdfAsync(Gost gost);
    Task<byte[]> GenerisiListuGostijuPdfAsync(List<Gost> gosti);
    Task<byte[]> GenerisiRezervacijuPdfAsync(Rezervacija rezervacija);
    Task<byte[]> GenerisiIzvjestajRezervacijaPdfAsync(List<Rezervacija> rezervacije, DateTime? od, DateTime? @do);
    Task<byte[]> GenerisiZauzeteSobePdfAsync(List<Soba> sobe);
    Task<byte[]> GenerisiStanjeSobaPrintPdfAsync(List<Soba> sobe);
}
