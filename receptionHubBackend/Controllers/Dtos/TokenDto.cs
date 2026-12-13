namespace receptionHubBackend.Controllers.Dtos
{
    public class TokenDto
    {
        public string Token { get; set; } = null!;
        public DateTime Istice { get; set; }
        public string Tip { get; set; } = "Bearer";
        public int IdRecepcionera { get; set; }
        public string Ime { get; set; } = null!;
        public string Prezime { get; set; } = null!;
        public string KorisnickoIme { get; set; } = null!;
        // Šalje se kao string (npr. "Admin" ili "Recepcioner") da bi frontend mogao koristiti
        public string Pozicija { get; set; } = null!;
    }
}
