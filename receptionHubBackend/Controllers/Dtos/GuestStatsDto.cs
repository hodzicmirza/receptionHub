namespace receptionHubBackend.Controllers.Dtos;

public class GuestStatsDto
{
    public int Total { get; set; }
    public int Today { get; set; }
    public int ThisMonth { get; set; }
    public int Individuals { get; set; }
    public int Companies { get; set; }
    public int VIP { get; set; }
    public List<CountryStats> TopCountries { get; set; } = new();
}

public class CountryStats
{
    public string Country { get; set; } = null!;
    public int Number { get; set; }
}