namespace receptionHubBackend.Controllers.Dtos
{
    public class TokenDto
    {
        public string Token { get; set; } = null!;
        public DateTime ExpiresAt { get; set; }
        public string Type { get; set; } = "Bearer";
        public int ReceptionistId { get; set; }
        public string FirstName { get; set; } = null!;
        public string LastName { get; set; } = null!;
        public string Username { get; set; } = null!;
        // Sent as a string (e.g. "Admin" or "Receptionist") for the frontend
        public string Role { get; set; } = null!;
    }
}
