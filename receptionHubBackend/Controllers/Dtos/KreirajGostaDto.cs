using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class KreirajGostaDto : IValidatableObject
{
    [Required(ErrorMessage = "Tip gosta je obavezan")]
    public TipGosta TipGosta { get; set; }

    [StringLength(50, MinimumLength = 2, ErrorMessage = "Ime mora biti između 2 i 50 karaktera")]
    public string? Ime { get; set; }

    [StringLength(50, MinimumLength = 2, ErrorMessage = "Prezime mora biti između 2 i 50 karaktera")]
    public string? Prezime { get; set; }

    [StringLength(100, ErrorMessage = "Naziv firme može imati najviše 100 karaktera")]
    public string? NazivFirme { get; set; }

    [StringLength(100, ErrorMessage = "Kontakt osoba može imati najviše 100 karaktera")]
    public string? KontaktOsoba { get; set; }

    [Phone(ErrorMessage = "Broj telefona nije ispravnog formata")]
    [StringLength(20, ErrorMessage = "Broj telefona može imati najviše 20 karaktera")]
    public string? BrojTelefona { get; set; }

    [EmailAddress(ErrorMessage = "Email nije ispravnog formata")]
    [StringLength(100, ErrorMessage = "Email može imati najviše 100 karaktera")]
    public string? Email { get; set; }

    [StringLength(100, ErrorMessage = "Država može imati najviše 100 karaktera")]
    public string? Drzava { get; set; }

    [Required(ErrorMessage = "Tip dokumenta je obavezan")]
    [StringLength(50, ErrorMessage = "Tip dokumenta može imati najviše 50 karaktera")]
    public string TipDokumenta { get; set; } = null!;

    [Required(ErrorMessage = "Slika dokumenta je obavezna")]
    public string SlikaDokumenta { get; set; } = null!;

    public bool VIPGost { get; set; } = false;

    [StringLength(500, ErrorMessage = "Napomena može imati najviše 500 karaktera")]
    public string? Dodatno { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (TipGosta == TipGosta.PravnoLice && string.IsNullOrWhiteSpace(NazivFirme))
        {
            yield return new ValidationResult("Naziv firme je obavezan za pravna lica.", new[] { nameof(NazivFirme) });
        }
        if (TipGosta == TipGosta.FizickoLice && string.IsNullOrWhiteSpace(Ime))
        {
            yield return new ValidationResult("Ime je obavezno za fizička lica.", new[] { nameof(Ime) });
        }
    }
}