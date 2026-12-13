using System.Text.RegularExpressions;

namespace receptionHubBackend.Lokalizacija;

/// <summary>
/// Prevodi korisničke poruke backend-a (bosanski → engleski).
/// Poruke u kodu ostaju na bosanskom; prevod se radi samo na izlazu,
/// kada klijent pošalje Accept-Language: en.
/// </summary>
public static class Prevodilac
{
    public static bool JeEngleski(HttpContext? ctx)
    {
        var jezik = ctx?.Request.Headers.AcceptLanguage.ToString();
        return !string.IsNullOrEmpty(jezik) && jezik.TrimStart().StartsWith("en", StringComparison.OrdinalIgnoreCase);
    }

    public static string Prevedi(string tekst, HttpContext? ctx) => JeEngleski(ctx) ? UEngleski(tekst) : tekst;

    public static string UEngleski(string tekst)
    {
        if (string.IsNullOrEmpty(tekst))
            return tekst;
        if (Rjecnik.TryGetValue(tekst, out var prevod))
            return prevod;
        foreach (var (uzorak, zamjena) in Uzorci)
        {
            var m = uzorak.Match(tekst);
            if (m.Success)
                return zamjena(m);
        }
        return tekst;
    }

    private static readonly Dictionary<string, string> StatusiSobe = new()
    {
        ["Slobodna"] = "Available",
        ["Zauzeta"] = "Occupied",
        ["Rezervisana"] = "Reserved",
        ["Ciscenje"] = "Cleaning",
        ["Kvar"] = "Out of order",
    };

    private static readonly Dictionary<string, string> StatusiRezervacije = new()
    {
        ["Potvrdjena"] = "Confirmed",
        ["Prijavljena"] = "Checked in",
        ["Odjavljena"] = "Checked out",
        ["Otkazana"] = "Cancelled",
        ["NijeSePojavio"] = "No-show",
    };

    private static string S(Dictionary<string, string> mapa, string kljuc) =>
        mapa.TryGetValue(kljuc, out var v) ? v : kljuc;

    private static readonly (Regex, Func<Match, string>)[] Uzorci =
    [
        (R(@"^Status promijenjen u (.+)$"), m => $"Status changed to {S(StatusiSobe, m.Groups[1].Value)}"),
        (R(@"^Soba sa brojem (.+) već postoji$"), m => $"Room number {m.Groups[1].Value} already exists"),
        (R(@"^Soba broj (.+) nije pronađena$"), m => $"Room number {m.Groups[1].Value} was not found"),
        (
            R(@"^Nije dozvoljena promjena statusa iz '(.+)' u '(.+)'$"),
            m => $"The status cannot be changed from '{S(StatusiRezervacije, m.Groups[1].Value)}' to '{S(StatusiRezervacije, m.Groups[2].Value)}'"
        ),
        (
            R(@"^Soba (\S+) \(Rezervacija (\S+)\) danas očekuje dolazak\.$"),
            m => $"Room {m.Groups[1].Value} (reservation {m.Groups[2].Value}) expects a guest arrival today."
        ),
        (
            R(@"^Soba (\S+) \(Rezervacija (\S+)\) se danas oslobađa( \(odjava do 11:00\))?\.$"),
            m => $"Room {m.Groups[1].Value} (reservation {m.Groups[2].Value}) is vacated today{(m.Groups[3].Success ? " (check-out by 11:00)" : "")}."
        ),
        (
            R(@"^Pristigla je nova rezervacija (\S+) sa Booking\.com za sobu (\S+), (\S+) - (\S+)\.$"),
            m => $"New reservation {m.Groups[1].Value} from Booking.com for room {m.Groups[2].Value}, {m.Groups[3].Value} - {m.Groups[4].Value}."
        ),
    ];

    private static Regex R(string uzorak) => new(uzorak, RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private static readonly Dictionary<string, string> Rjecnik = new(StringComparer.Ordinal)
    {
        // Opšte
        ["Došlo je do greške"] = "Something went wrong",
        ["Došlo je do greške na serveru"] = "Something went wrong on the server",
        ["Došlo je do greške sa bazom"] = "A database error occurred",
        ["Došlo je do greške pri pretrazi"] = "The search failed",
        ["Došlo je do greške pri kreiranju"] = "Could not create the record",
        ["Došlo je do greške pri kreiranju sobe"] = "Could not create the room",
        ["Došlo je do greške pri kreiranju gosta"] = "Could not create the guest",
        ["Došlo je do greške pri generisanju PDF-a"] = "Could not generate the PDF",
        ["Došlo je do greške pri generisanju fakture"] = "Could not generate the invoice",
        ["Došlo je do greške pri dohvatanju soba"] = "Could not load the rooms",
        ["Došlo je do greške pri dohvatanju recepcionera"] = "Could not load the staff",
        ["Došlo je do greške pri dohvatanju logova"] = "Could not load the logs",
        ["Došlo je do greške pri dohvatanju gostiju"] = "Could not load the guests",
        ["Previše zahtjeva. Pokušajte ponovo za minutu."] = "Too many requests. Try again in a minute.",
        ["Popunite sva obavezna polja"] = "Fill in all required fields",
        ["Popunite ispravno sva polja"] = "Fill in all fields correctly",
        ["Popunite tražena polja"] = "Fill in the required fields",
        ["Popunite sva polja"] = "Fill in all fields",
        ["Termin za pretragu mora imati najmanje 2 karaktera"] = "The search term must have at least 2 characters",
        ["Log nije pronađen"] = "Log entry not found",
        ["Arhiviranje nije uspjelo"] = "Archiving failed",
        ["Nema rezervacija za odabrani period."] = "There are no reservations for the selected period.",
        ["Nema trenutno zauzetih soba"] = "No rooms are occupied right now",

        // Autentifikacija i lozinke
        ["Pogrešno korisničko ime ili lozinka"] = "Wrong username or password",
        ["Pogrešna stara lozinka"] = "The current password is wrong",
        ["Uspješno odjavljeni"] = "Signed out",
        ["Lozinka je obavezna"] = "Password is required",
        ["Lozinka mora imati najmanje 8 karaktera"] = "The password must have at least 8 characters",
        ["Lozinka mora sadržavati barem jedno slovo i jedan broj"] = "The password must contain at least one letter and one digit",
        ["Stara lozinka je obavezna"] = "The current password is required",
        ["Nova lozinka je obavezna"] = "The new password is required",
        ["Nova lozinka mora imati najmanje 8 karaktera"] = "The new password must have at least 8 characters",
        ["Potvrda lozinke je obavezna"] = "Password confirmation is required",
        ["Lozinke se ne poklapaju"] = "The passwords do not match",
        ["Lozinka uspješno promijenjena"] = "Password changed",
        ["Korisničko ime je obavezno"] = "Username is required",
        ["Korisnicko ime je obavezno"] = "Username is required",
        ["Korisnicko ime recepcionera je obavezno"] = "Username is required",
        ["Korisnicko ime recepcionera mora biti između 2 i 50 karaktera"] = "The username must be between 2 and 50 characters",
        ["Korisničko ime mora imati 3-50 karaktera"] = "The username must have 3-50 characters",
        ["Korisničko ime smije sadržavati samo slova, brojeve i . _ -"] = "The username may contain only letters, digits and . _ -",
        ["Korisničko ime već postoji"] = "This username already exists",

        // Recepcioneri
        ["Recepcioner nije pronađen"] = "Staff member not found",
        ["Recepcioner uspješno obrisan"] = "Staff member deleted",
        ["Recepcioner ima historiju rezervacija pa je deaktiviran umjesto brisanja"] = "The staff member has reservation history, so they were deactivated instead of deleted",
        ["Ne možete obrisati sami sebe"] = "You cannot delete yourself",
        ["Ne možete deaktivirati sebe niti promijeniti vlastitu poziciju"] = "You cannot deactivate yourself or change your own role",
        ["Pozicija je obavezna"] = "Role is required",
        ["Podaci uspješno ažurirani"] = "Details updated",
        ["Email već postoji"] = "This email already exists",
        ["Email već koristi drugi korisnik"] = "This email is used by another user",

        // Validacija ličnih podataka
        ["Ime je obavezno"] = "First name is required",
        ["Prezime je obavezno"] = "Last name is required",
        ["Ime mora biti između 2 i 50 karaktera"] = "The first name must be between 2 and 50 characters",
        ["Prezime mora biti između 2 i 50 karaktera"] = "The last name must be between 2 and 50 characters",
        ["Email nije ispravnog formata"] = "The email is not valid",
        ["Email može imati najviše 100 karaktera"] = "The email can have at most 100 characters",
        ["Broj telefona nije ispravnog formata"] = "The phone number is not valid",
        ["Broj telefona može imati najviše 20 karaktera"] = "The phone number can have at most 20 characters",
        ["Država može imati najviše 100 karaktera"] = "The country can have at most 100 characters",

        // Gosti
        ["Gost nije pronađen"] = "Guest not found",
        ["Gost uspješno obrisan"] = "Guest deleted",
        ["Gost uspješno arhiviran"] = "Guest archived",
        ["Gost označen kao VIP"] = "Guest marked as VIP",
        ["Gost uklonjen VIP status"] = "Guest's VIP status removed",
        ["Gost nema priložen dokument"] = "The guest has no document attached",
        ["Gost ID je obavezan"] = "Guest ID is required",
        ["Tip gosta je obavezan"] = "Guest type is required",
        ["Tip dokumenta je obavezan"] = "Document type is required",
        ["Tip dokumenta može imati najviše 50 karaktera"] = "The document type can have at most 50 characters",
        ["Slika dokumenta je obavezna"] = "The document scan is required",
        ["Naziv firme može imati najviše 100 karaktera"] = "The company name can have at most 100 characters",
        ["Kontakt osoba može imati najviše 100 karaktera"] = "The contact person can have at most 100 characters",
        ["Za pravna lica naziv firme je obavezan"] = "The company name is required for companies",
        ["Za fizička lica ime i prezime su obavezni"] = "First and last name are required for individuals",
        ["Potrebno je unijeti barem broj telefona ili email"] = "Enter at least a phone number or an email",
        ["Ne možete obrisati gosta koji ima aktivne rezervacije"] = "You cannot delete a guest who has active reservations",
        ["Ne možete arhivirati gosta koji ima aktivne rezervacije"] = "You cannot archive a guest who has active reservations",
        ["Ime pratioca je obavezno"] = "The companion's name is required",

        // Sobe
        ["Soba nije pronađena"] = "Room not found",
        ["Soba uspješno obrisana"] = "Room deleted",
        ["Soba uspješno ažurirana"] = "Room updated",
        ["Soba je obavezna"] = "Room is required",
        ["Soba ID je obavezan"] = "Room ID is required",
        ["Broj sobe je obavezan"] = "Room number is required",
        ["Broj sobe mora biti između 1 i 10 karaktera"] = "The room number must be between 1 and 10 characters",
        ["Tip sobe je obavezan"] = "Room type is required",
        ["Cijena je obavezna"] = "Price is required",
        ["Cijena mora biti između 10 i 1000 BAM"] = "The price must be between 10 and 1000 BAM",
        ["Maksimalan broj gostiju je obavezan"] = "The maximum number of guests is required",
        ["Maksimalan broj gostiju mora biti između 1 i 6"] = "The maximum number of guests must be between 1 and 6",
        ["Broj kreveta mora biti između 1 i 4"] = "The number of beds must be between 1 and 4",
        ["Kratki opis može imati najviše 200 karaktera"] = "The short description can have at most 200 characters",
        ["Opis može imati najviše 500 karaktera"] = "The description can have at most 500 characters",
        ["Status je obavezan"] = "Status is required",
        ["Ne možete obrisati sobu koja ima aktivne rezervacije"] = "You cannot delete a room that has active reservations",
        ["Soba ima historiju rezervacija i ne može se obrisati. Označite je kao 'Kvar' (van upotrebe)."] = "The room has reservation history and cannot be deleted. Mark it as 'Out of order' instead.",
        ["U sobi je prijavljen gost - prvo uradite odjavu (check-out)"] = "A guest is checked in to this room - check them out first",
        ["U sobi je još uvijek prijavljen drugi gost - prvo ga odjavite"] = "Another guest is still checked in to this room - check them out first",
        ["Soba je u kvaru - premjestite rezervaciju u drugu sobu"] = "The room is out of order - move the reservation to another room",

        // Rezervacije
        ["Rezervacija nije pronađena"] = "Reservation not found",
        ["Rezervacija uspješno obrisana"] = "Reservation deleted",
        ["Rezervacija uspješno ažurirana"] = "Reservation updated",
        ["Rezervacija već ima taj status"] = "The reservation already has that status",
        ["Rezervacija ID je obavezan"] = "Reservation ID is required",
        ["Soba nije dostupna za odabrani period"] = "The room is not available for the selected dates",
        ["Datum dolaska je obavezan"] = "The arrival date is required",
        ["Datum odlaska je obavezan"] = "The departure date is required",
        ["Datum dolaska ne može biti u prošlosti"] = "The arrival date cannot be in the past",
        ["Datum odlaska mora biti nakon datuma dolaska"] = "The departure date must be after the arrival date",
        ["Popust mora biti između 0 i 100%"] = "The discount must be between 0 and 100%",
        ["Napomena može imati najviše 500 karaktera"] = "The note can have at most 500 characters",
        ["Razlog otkazivanja je obavezan"] = "A cancellation reason is required",
        ["Razlog može imati najviše 500 karaktera"] = "The reason can have at most 500 characters",
        ["Otkazane i završene rezervacije se ne mogu mijenjati"] = "Cancelled and completed reservations cannot be changed",
        ["Možete obrisati samo otkazane rezervacije"] = "Only cancelled reservations can be deleted",
        ["Gost se ne može prijaviti prije datuma dolaska"] = "A guest cannot check in before the arrival date",
        ["Jedan ili više odabranih gostiju ne postoji"] = "One or more of the selected guests do not exist",
        ["Ova rezervacija već ima glavnog gosta"] = "This reservation already has a main guest",
        ["Ovaj gost je već dodan u rezervaciju"] = "This guest is already on the reservation",
        ["Glavni gost mora biti među gostima rezervacije"] = "The main guest must be one of the reservation's guests",
        ["Glavni gost uspješno postavljen"] = "Main guest set",
        ["Gost uspješno uklonjen iz rezervacije"] = "Guest removed from the reservation",
        ["Veza nije pronađena"] = "Link not found",
        ["Veza uspješno ažurirana"] = "Link updated",

        // Booking i notifikacije
        ["Uspješno simulirana Booking rezervacija"] = "Booking reservation simulated",
        ["Nema slobodnih soba za simulaciju."] = "There are no available rooms for the simulation.",
        ["Nova Booking Rezervacija!"] = "New Booking reservation!",
        ["Danas - Dolazak gosta"] = "Today - Guest arrival",
        ["Danas - Odlazak gosta"] = "Today - Guest departure",
    };
}
