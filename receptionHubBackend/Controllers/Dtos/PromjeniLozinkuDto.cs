using System;
using System.ComponentModel.DataAnnotations;

namespace receptionHubBackend.Controllers.Dtos;

public class PromjeniLozinkuDto
{
    [Required(ErrorMessage = "Stara lozinka je obavezna")]
    public string StaraLozinka { get; set; } = null!;

    [Required(ErrorMessage = "Nova lozinka je obavezna")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "Nova lozinka mora imati najmanje 8 karaktera")]
    [RegularExpression(@"^(?=.*[A-Za-z])(?=.*\d).+$", ErrorMessage = "Lozinka mora sadržavati barem jedno slovo i jedan broj")]
    public string NovaLozinka { get; set; } = null!;

    [Required(ErrorMessage = "Potvrda lozinke je obavezna")]
    [Compare("NovaLozinka", ErrorMessage = "Lozinke se ne poklapaju")]
    public string PotvrdaLozinke { get; set; } = null!;
}
