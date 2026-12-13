using System;
using System.ComponentModel.DataAnnotations;
using receptionHubBackend.Models.Enums;

namespace receptionHubBackend.Controllers.Dtos;

public class KreirajRecepcioneraDto
{
    [Required(ErrorMessage = "Ime je obavezno")]
    public string Ime { get; set; } = null!;

    [Required(ErrorMessage = "Prezime je obavezno")]
    public string Prezime { get; set; } = null!;

    [Required(ErrorMessage = "Korisničko ime je obavezno")]
    [StringLength(50, MinimumLength = 3, ErrorMessage = "Korisničko ime mora imati 3-50 karaktera")]
    [RegularExpression(@"^[A-Za-z0-9._-]+$", ErrorMessage = "Korisničko ime smije sadržavati samo slova, brojeve i . _ -")]
    public string KorisnickoIme { get; set; } = null!;

    [EmailAddress(ErrorMessage = "Email nije ispravnog formata")]
    public string? Email { get; set; }

    public string? BrojTelefona { get; set; }

    [Required(ErrorMessage = "Pozicija je obavezna")]
    public TipPozicije Pozicija { get; set; }

    [Required(ErrorMessage = "Lozinka je obavezna")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "Lozinka mora imati najmanje 8 karaktera")]
    [RegularExpression(@"^(?=.*[A-Za-z])(?=.*\d).+$", ErrorMessage = "Lozinka mora sadržavati barem jedno slovo i jedan broj")]
    public string Lozinka { get; set; } = null!;

    public string? SlikaProfila { get; set; }
    public string? Napomena { get; set; }
}
