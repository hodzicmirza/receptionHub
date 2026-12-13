using System.ComponentModel.DataAnnotations;

namespace receptionHubBackend.Models;

public class Notifikacija
{
    [Key]
    public int Id { get; set; }

    [Required]
    public string Naslov { get; set; } = string.Empty;

    [Required]
    public string Poruka { get; set; } = string.Empty;

    public bool Procitana { get; set; } = false;

    public DateTime DatumKreiranja { get; set; } = DateTime.UtcNow;

    public string? Tip { get; set; } // npr. "Booking", "Sistem", "Upozorenje"

    public int? PovezaniId { get; set; }
    public string? PovezaniTip { get; set; } // "Soba", "Rezervacija", itd.
}
