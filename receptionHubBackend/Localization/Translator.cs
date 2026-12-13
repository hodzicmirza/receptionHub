using System.Text.RegularExpressions;

namespace receptionHubBackend.Localization;

/// <summary>
/// Translates user-facing backend messages from English to Bosnian.
/// Messages in the code are in English; they are translated only on output,
/// when the client sends Accept-Language: bs.
/// </summary>
public static class Translator
{
    public static bool IsBosnian(HttpContext? ctx)
    {
        var language = ctx?.Request.Headers.AcceptLanguage.ToString();
        return !string.IsNullOrEmpty(language)
            && (language.TrimStart().StartsWith("bs", StringComparison.OrdinalIgnoreCase)
                || language.TrimStart().StartsWith("hr", StringComparison.OrdinalIgnoreCase)
                || language.TrimStart().StartsWith("sr", StringComparison.OrdinalIgnoreCase));
    }

    /// <summary>Returns the text in the request's language (English or Bosnian).</summary>
    public static string Translate(string text, HttpContext? ctx) => Localize(text, IsBosnian(ctx));

    public static string Localize(string text, bool bosnian)
    {
        if (string.IsNullOrEmpty(text))
            return text;
        if (bosnian && Dictionary.TryGetValue(text, out var translation))
            return translation;
        foreach (var (pattern, replacement) in Patterns)
        {
            var m = pattern.Match(text);
            if (m.Success)
                return replacement(m, bosnian);
        }
        return text;
    }

    /// <summary>Display name of a status or document type code (e.g. "OutOfOrder", "IdCard").</summary>
    public static string DisplayName(string status, bool bosnian) =>
        Statuses.TryGetValue(status, out var names) ? (bosnian ? names.Bs : names.En) : status;

    private static readonly Dictionary<string, (string En, string Bs)> Statuses = new()
    {
        // Room
        ["Available"] = ("Available", "Slobodna"),
        ["Occupied"] = ("Occupied", "Zauzeta"),
        ["Reserved"] = ("Reserved", "Rezervisana"),
        ["Cleaning"] = ("Cleaning", "Čišćenje"),
        ["OutOfOrder"] = ("Out of order", "Kvar"),
        // Reservation
        ["Confirmed"] = ("Confirmed", "Potvrđena"),
        ["CheckedIn"] = ("Checked in", "Prijavljena"),
        ["CheckedOut"] = ("Checked out", "Odjavljena"),
        ["Cancelled"] = ("Cancelled", "Otkazana"),
        ["NoShow"] = ("No-show", "Nije se pojavio"),
        // Document types
        ["IdCard"] = ("ID card", "Lična karta"),
        ["Passport"] = ("Passport", "Pasoš"),
        ["DrivingLicence"] = ("Driving licence", "Vozačka dozvola"),
        ["Companion"] = ("Companion", "Pratilac"),
    };

    private static string G(Match m, int i) => m.Groups[i].Value;

    private static readonly (Regex, Func<Match, bool, string>)[] Patterns =
    [
        (
            R(@"^Status changed to (\w+)$"),
            (m, bs) => bs ? $"Status promijenjen u {DisplayName(G(m, 1), true)}" : $"Status changed to {DisplayName(G(m, 1), false)}"
        ),
        (
            R(@"^The status cannot be changed from '(\w+)' to '(\w+)'$"),
            (m, bs) => bs
                ? $"Nije dozvoljena promjena statusa iz '{DisplayName(G(m, 1), true)}' u '{DisplayName(G(m, 2), true)}'"
                : $"The status cannot be changed from '{DisplayName(G(m, 1), false)}' to '{DisplayName(G(m, 2), false)}'"
        ),
        (
            R(@"^Room number (.+) already exists$"),
            (m, bs) => bs ? $"Soba sa brojem {G(m, 1)} već postoji" : m.Value
        ),
        (
            R(@"^Room number (.+) was not found$"),
            (m, bs) => bs ? $"Soba broj {G(m, 1)} nije pronađena" : m.Value
        ),
        (
            R(@"^Room (\S+) takes at most (\d+) guests \(selected (\d+)\)$"),
            (m, bs) => bs ? $"Soba {G(m, 1)} prima najviše {G(m, 2)} gostiju (odabrano {G(m, 3)})" : m.Value
        ),
        (
            R(@"^Room (\S+) \(reservation (\S+)\) expects a guest arrival today\.$"),
            (m, bs) => bs ? $"Soba {G(m, 1)} (Rezervacija {G(m, 2)}) danas očekuje dolazak." : m.Value
        ),
        (
            R(@"^Room (\S+) \(reservation (\S+)\) is vacated today( \(check-out by 11:00\))?\.$"),
            (m, bs) => bs
                ? $"Soba {G(m, 1)} (Rezervacija {G(m, 2)}) se danas oslobađa{(m.Groups[3].Success ? " (odjava do 11:00)" : "")}."
                : m.Value
        ),
        (
            R(@"^New reservation (\S+) from Booking\.com for room (\S+), (\S+) - (\S+)\.$"),
            (m, bs) => bs ? $"Pristigla je nova rezervacija {G(m, 1)} sa Booking.com za sobu {G(m, 2)}, {G(m, 3)} - {G(m, 4)}." : m.Value
        ),
    ];

    private static Regex R(string pattern) => new(pattern, RegexOptions.Compiled | RegexOptions.CultureInvariant);

    private static readonly Dictionary<string, string> Dictionary = new(StringComparer.Ordinal)
    {
        [" + EXTRA BED"] = " + POMOĆNI KREVET",
        ["A cancellation reason is required"] = "Razlog otkazivanja je obavezan",
        ["A database error occurred"] = "Došlo je do greške sa bazom",
        ["A guest cannot check in before the arrival date"] = "Gost se ne može prijaviti prije datuma dolaska",
        ["A guest is checked in to this room - check them out first"] = "U sobi je prijavljen gost - prvo uradite odjavu (check-out)",
        ["Additional info:"] = "Dodatno:",
        ["Adults:"] = "Odrasli:",
        ["Another guest is still checked in to this room - check them out first"] = "U sobi je još uvijek prijavljen drugi gost - prvo ga odjavite",
        ["Archiving failed"] = "Arhiviranje nije uspjelo",
        ["ArchivingBackgroundService"] = "AutomatskoArhiviranjeService",
        ["ArchivingBackgroundService started"] = "AutomatskoArhiviranjeService pokrenut",
        ["Arrival date:"] = "Datum dolaska:",
        ["Booking channel:"] = "Način rezervacije:",
        ["Booking reservation simulated"] = "Uspješno simulirana Booking rezervacija",
        ["Booking sync: no free room for the simulated dates."] = "Booking sync: nema slobodne sobe za simulirani termin.",
        ["Cancelled"] = "Otkazana",
        ["Cancelled and completed reservations cannot be changed"] = "Otkazane i završene rezervacije se ne mogu mijenjati",
        ["Checked in"] = "Prijavljena",
        ["Checked out"] = "Odjavljena",
        ["Children:"] = "Djeca:",
        ["Company name:"] = "Naziv firme:",
        ["Confirmed"] = "Potvrđena",
        ["ConnectionStrings:DefaultConnection is not configured. Use user-secrets."] = "ConnectionStrings:DefaultConnection nije konfigurisan! Koristi user-secrets.",
        ["Contact person:"] = "Kontakt osoba:",
        ["Could not create the guest"] = "Došlo je do greške pri kreiranju gosta",
        ["Could not create the record"] = "Došlo je do greške pri kreiranju",
        ["Could not create the room"] = "Došlo je do greške pri kreiranju sobe",
        ["Could not generate the PDF"] = "Došlo je do greške pri generisanju PDF-a",
        ["Could not generate the invoice"] = "Došlo je do greške pri generisanju fakture",
        ["Could not load the Booking.com status"] = "Ne mogu dohvatiti status booking-a",
        ["Could not load the guests"] = "Došlo je do greške pri dohvatanju gostiju",
        ["Could not load the logs"] = "Došlo je do greške pri dohvatanju logova",
        ["Could not load the rooms"] = "Došlo je do greške pri dohvatanju soba",
        ["Could not load the staff"] = "Došlo je do greške pri dohvatanju recepcionera",
        ["Country"] = "Država",
        ["Country:"] = "Država:",
        ["Created by receptionist ID:"] = "Kreirao recepcioner ID:",
        ["Created:"] = "Datum kreiranja:",
        ["DISCOUNT %"] = "POPUST %",
        ["DOUBLE BED"] = "BRAČNI KREVET",
        ["Date:"] = "Datum:",
        ["Departure date:"] = "Datum odlaska:",
        ["Details updated"] = "Podaci uspješno ažurirani",
        ["Discount:"] = "Popust:",
        ["Document type is required"] = "Tip dokumenta je obavezan",
        ["Document type:"] = "Tip dokumenta:",
        ["Enter at least a phone number or an email"] = "Potrebno je unijeti barem broj telefona ili email",
        ["Error adding a guest to the reservation"] = "Greška pri dodavanju gosta u rezervaciju",
        ["Error creating guest"] = "Greška pri kreiranju gosta",
        ["Error creating receptionist"] = "Greška pri kreiranju recepcionera",
        ["Error creating room"] = "Greška pri kreiranju sobe",
        ["Error generating the guest list PDF"] = "Greška pri generisanju PDF liste gostiju",
        ["Error generating the occupied rooms PDF"] = "Greška pri generisanju PDF fakture za zauzete sobe",
        ["Error generating the room status sheet PDF"] = "Greška pri generisanju PDF šablona za sobe",
        ["Error in ArchivingBackgroundService"] = "Greška u AutomatskoArhiviranjeService",
        ["Error in RoomStatusBackgroundService"] = "Greška u RoomStatusBackgroundService",
        ["Error loading VIP guests"] = "Greška pri dohvatanju VIP gostiju",
        ["Error loading free rooms"] = "Greška pri dohvatanju slobodnih soba",
        ["Error loading guest stats"] = "Greška pri dohvatanju statistike gostiju",
        ["Error loading guests"] = "Greška pri dohvatanju gostiju",
        ["Error loading logs"] = "Greška pri dohvatanju logova",
        ["Error loading notifications"] = "Greška pri dohvaćanju notifikacija",
        ["Error loading receptionists"] = "Greška pri dohvatanju recepcionera",
        ["Error loading rooms"] = "Greška pri dohvatanju soba",
        ["Error loading rooms by status"] = "Greška pri dohvatanju soba po statusu",
        ["Error loading rooms by type"] = "Greška pri dohvatanju soba po tipu",
        ["Error searching guests"] = "Greška pri pretrazi gostiju",
        ["Error simulating a Booking reservation"] = "Greška pri simulaciji booking rezervacije",
        ["Error while syncing with Booking.com"] = "Greška prilikom sinhronizacije sa Booking.com",
        ["Failed to write log entry: {Message}"] = "Neuspješan upis loga: {Poruka}",
        ["Fill in all fields"] = "Popunite sva polja",
        ["Fill in all fields correctly"] = "Popunite ispravno sva polja",
        ["Fill in all required fields"] = "Popunite sva obavezna polja",
        ["Fill in the required fields"] = "Popunite tražena polja",
        ["First and last name are required for individuals"] = "Za fizička lica ime i prezime su obavezni",
        ["First name is required"] = "Ime je obavezno",
        ["Full name"] = "Ime i prezime",
        ["Full name:"] = "Ime i prezime:",
        ["GUEST"] = "GOST",
        ["GUESTS"] = "BROJ OSOBA",
        ["Generated the occupied rooms PDF"] = "Generisan PDF za zauzete sobe",
        ["Germany"] = "Njemačka",
        ["Guest "] = "Gost ",
        ["Guest ID is required"] = "Gost ID je obavezan",
        ["Guest ID:"] = "ID Gosta:",
        ["Guest archived"] = "Gost uspješno arhiviran",
        ["Guest checked in"] = "Gost uspješno prijavljen (check-in)",
        ["Guest checked out - the room is now being cleaned"] = "Gost uspješno odjavljen (check-out) - soba je na čišćenju",
        ["Guest deleted"] = "Gost uspješno obrisan",
        ["Guest details"] = "Podaci o gostu",
        ["Guest list"] = "Lista gostiju",
        ["Guest marked as VIP"] = "Gost označen kao VIP",
        ["Guest not found"] = "Gost nije pronađen",
        ["Guest removed from the reservation"] = "Gost uspješno uklonjen iz rezervacije",
        ["Guest type"] = "Tip gosta",
        ["Guest type is required"] = "Tip gosta je obavezan",
        ["Guest type:"] = "Tip gosta:",
        ["Guest's VIP status removed"] = "Gost uklonjen VIP status",
        ["Guests:"] = "Gosti:",
        ["Invalid token"] = "Neispravan token",
        ["Jwt:Key is not configured"] = "JWT Key nije konfigurisan",
        ["Jwt:Key is not configured. Use user-secrets."] = "JWT Key nije konfigurisan! Koristi user-secrets.",
        ["Jwt:Key must be at least 32 bytes (256 bits)."] = "JWT Key mora imati najmanje 32 bajta (256 bita).",
        ["Last name is required"] = "Prezime je obavezno",
        ["Link not found"] = "Veza nije pronađena",
        ["Link updated"] = "Veza uspješno ažurirana",
        ["Log entry not found"] = "Log nije pronađen",
        ["Main guest"] = "Glavni gost",
        ["Main guest set"] = "Glavni gost uspješno postavljen",
        ["NIGHTS"] = "BROJ NOĆENJA",
        ["Name"] = "Ime/Prezime",
        ["New Booking reservation!"] = "Nova Booking Rezervacija!",
        ["Nights:"] = "Broj noćenja:",
        ["No reason given"] = "Bez navedenog razloga",
        ["No rooms are occupied right now"] = "Nema trenutno zauzetih soba",
        ["No-show"] = "Nije se pojavio",
        ["None active"] = "Nema aktivnih",
        ["Not assigned"] = "Nije dodijeljen",
        ["Number:"] = "Broj:",
        ["OCCUPIED AND RESERVED ROOMS"] = "LISTA ZAUZETIH I REZERVISANIH SOBA",
        ["One or more of the selected guests do not exist"] = "Jedan ili više odabranih gostiju ne postoji",
        ["Only cancelled reservations can be deleted"] = "Možete obrisati samo otkazane rezervacije",
        ["PRICE"] = "CIJENA",
        ["Paid online"] = "Plaćeno online",
        ["Password changed"] = "Lozinka uspješno promijenjena",
        ["Password confirmation is required"] = "Potvrda lozinke je obavezna",
        ["Password is required"] = "Lozinka je obavezna",
        ["Phone number:"] = "Broj telefona:",
        ["Price is required"] = "Cijena je obavezna",
        ["Price per night:"] = "Cijena po noći:",
        ["Printed:"] = "Datum štampe:",
        ["RESERVATION CONFIRMATION"] = "POTVRDA REZERVACIJE",
        ["RESERVATION REPORT"] = "IZVJEŠTAJ REZERVACIJA",
        ["Reservation ID is required"] = "Rezervacija ID je obavezan",
        ["Reservation cancelled"] = "Rezervacija uspješno otkazana",
        ["Reservation deleted"] = "Rezervacija uspješno obrisana",
        ["Reservation not found"] = "Rezervacija nije pronađena",
        ["Reservation updated"] = "Rezervacija uspješno ažurirana",
        ["Role is required"] = "Pozicija je obavezna",
        ["Room ID is required"] = "Soba ID je obavezan",
        ["Room deleted"] = "Soba uspješno obrisana",
        ["Room is required"] = "Soba je obavezna",
        ["Room not found"] = "Soba nije pronađena",
        ["Room number is required"] = "Broj sobe je obavezan",
        ["Room type is required"] = "Tip sobe je obavezan",
        ["Room updated"] = "Soba uspješno ažurirana",
        ["Room:"] = "Soba:",
        ["Saved new Booking reservation: {BookingId}"] = "Uspješno spremljena nova Booking rezervacija: {BookingId}",
        ["Signed out"] = "Uspješno odjavljeni",
        ["Simulated reservation from Booking.com"] = "Simulirana rezervacija sa Booking.com",
        ["Something went wrong"] = "Došlo je do greške",
        ["Something went wrong on the server"] = "Došlo je do greške na serveru",
        ["Special requests:"] = "Posebni zahtjevi:",
        ["Staff member deleted"] = "Recepcioner uspješno obrisan",
        ["Staff member not found"] = "Recepcioner nije pronađen",
        ["Starting automatic archiving of completed reservations..."] = "Pokretanje automatskog arhiviranja završenih rezervacija...",
        ["Status is required"] = "Status je obavezan",
        ["Switzerland"] = "Švicarska",
        ["TOTAL:"] = "UKUPNO:",
        ["TWIN BEDS"] = "ODVOJENI KREVETI",
        ["The arrival date cannot be in the past"] = "Datum dolaska ne može biti u prošlosti",
        ["The arrival date is required"] = "Datum dolaska je obavezan",
        ["The companion's name is required"] = "Ime pratioca je obavezno",
        ["The company name can have at most 100 characters"] = "Naziv firme može imati najviše 100 karaktera",
        ["The company name is required for companies"] = "Za pravna lica naziv firme je obavezan",
        ["The company name is required for companies."] = "Naziv firme je obavezan za pravna lica.",
        ["The contact person can have at most 100 characters"] = "Kontakt osoba može imati najviše 100 karaktera",
        ["The country can have at most 100 characters"] = "Država može imati najviše 100 karaktera",
        ["The current password is required"] = "Stara lozinka je obavezna",
        ["The current password is wrong"] = "Pogrešna stara lozinka",
        ["The departure date is required"] = "Datum odlaska je obavezan",
        ["The departure date must be after the arrival date"] = "Datum odlaska mora biti nakon datuma dolaska",
        ["The description can have at most 500 characters"] = "Opis može imati najviše 500 karaktera",
        ["The discount must be between 0 and 100%"] = "Popust mora biti između 0 i 100%",
        ["The document image is too large (max ~6 MB)"] = "Slika dokumenta je prevelika (maksimalno ~6 MB)",
        ["The document must be an image (JPG, PNG, WEBP) or a PDF"] = "Dokument mora biti slika (JPG, PNG, WEBP) ili PDF",
        ["The document scan is required"] = "Slika dokumenta je obavezna",
        ["The document type can have at most 50 characters"] = "Tip dokumenta može imati najviše 50 karaktera",
        ["The email can have at most 100 characters"] = "Email može imati najviše 100 karaktera",
        ["The email is not valid"] = "Email nije ispravnog formata",
        ["The first name is required for individuals."] = "Ime je obavezno za fizička lica.",
        ["The first name must be between 2 and 50 characters"] = "Ime mora biti između 2 i 50 karaktera",
        ["The guest has no document attached"] = "Gost nema priložen dokument",
        ["The last name must be between 2 and 50 characters"] = "Prezime mora biti između 2 i 50 karaktera",
        ["The main guest must be one of the reservation's guests"] = "Glavni gost mora biti među gostima rezervacije",
        ["The maximum number of guests is required"] = "Maksimalan broj gostiju je obavezan",
        ["The maximum number of guests must be between 1 and 6"] = "Maksimalan broj gostiju mora biti između 1 i 6",
        ["The new password is required"] = "Nova lozinka je obavezna",
        ["The new password must have at least 8 characters"] = "Nova lozinka mora imati najmanje 8 karaktera",
        ["The note can have at most 500 characters"] = "Napomena može imati najviše 500 karaktera",
        ["The number of beds must be between 1 and 4"] = "Broj kreveta mora biti između 1 i 4",
        ["The password must contain at least one letter and one digit"] = "Lozinka mora sadržavati barem jedno slovo i jedan broj",
        ["The password must have at least 8 characters"] = "Lozinka mora imati najmanje 8 karaktera",
        ["The passwords do not match"] = "Lozinke se ne poklapaju",
        ["The phone number can have at most 20 characters"] = "Broj telefona može imati najviše 20 karaktera",
        ["The phone number is not valid"] = "Broj telefona nije ispravnog formata",
        ["The price must be between 10 and 1000 BAM"] = "Cijena mora biti između 10 i 1000 BAM",
        ["The reason can have at most 500 characters"] = "Razlog može imati najviše 500 karaktera",
        ["The reservation already has that status"] = "Rezervacija već ima taj status",
        ["The room has reservation history and cannot be deleted. Mark it as 'Out of order' instead."] = "Soba ima historiju rezervacija i ne može se obrisati. Označite je kao 'Kvar' (van upotrebe).",
        ["The room is not available for the selected dates"] = "Soba nije dostupna za odabrani period",
        ["The room is out of order - move the reservation to another room"] = "Soba je u kvaru - premjestite rezervaciju u drugu sobu",
        ["The room number must be between 1 and 10 characters"] = "Broj sobe mora biti između 1 i 10 karaktera",
        ["The search failed"] = "Došlo je do greške pri pretrazi",
        ["The search term must have at least 2 characters"] = "Termin za pretragu mora imati najmanje 2 karaktera",
        ["The short description can have at most 200 characters"] = "Kratki opis može imati najviše 200 karaktera",
        ["The staff member has reservation history, so they were deactivated instead of deleted"] = "Recepcioner ima historiju rezervacija pa je deaktiviran umjesto brisanja",
        ["The user account is no longer valid"] = "Korisnički račun više nije važeći",
        ["The username may contain only letters, digits and . _ -"] = "Korisničko ime smije sadržavati samo slova, brojeve i . _ -",
        ["The username must be between 2 and 50 characters"] = "Korisnicko ime recepcionera mora biti između 2 i 50 karaktera",
        ["The username must have 3-50 characters"] = "Korisničko ime mora imati 3-50 karaktera",
        ["There are no available rooms for the simulation."] = "Nema slobodnih soba za simulaciju.",
        ["There are no reservations for the selected period."] = "Nema rezervacija za odabrani period.",
        ["This email already exists"] = "Email već postoji",
        ["This email is used by another user"] = "Email već koristi drugi korisnik",
        ["This guest is already on the reservation"] = "Ovaj gost je već dodan u rezervaciju",
        ["This reservation already has a main guest"] = "Ova rezervacija već ima glavnog gosta",
        ["This username already exists"] = "Korisničko ime već postoji",
        ["Today - Guest arrival"] = "Danas - Dolazak gosta",
        ["Today - Guest departure"] = "Danas - Odlazak gosta",
        ["Too many requests. Try again in a minute."] = "Previše zahtjeva. Pokušajte ponovo za minutu.",
        ["Total:"] = "Ukupno:",
        ["Unknown"] = "Nepoznato",
        ["User action"] = "Korisnička akcija",
        ["User signed out"] = "Korisnik se odjavio",
        ["Username is required"] = "Korisničko ime je obavezno",
        ["VIP guest:"] = "VIP gost:",
        ["VIP status removed"] = "uklonjen VIP status",
        ["Wrong username or password"] = "Pogrešno korisničko ime ili lozinka",
        ["You cannot archive a guest who has active reservations"] = "Ne možete arhivirati gosta koji ima aktivne rezervacije",
        ["You cannot deactivate yourself or change your own role"] = "Ne možete deaktivirati sebe niti promijeniti vlastitu poziciju",
        ["You cannot delete a guest who has active reservations"] = "Ne možete obrisati gosta koji ima aktivne rezervacije",
        ["You cannot delete a room that has active reservations"] = "Ne možete obrisati sobu koja ima aktivne rezervacije",
        ["You cannot delete yourself"] = "Ne možete obrisati sami sebe",
        ["available-rooms"] = "dostupne-sobe",
        ["marked as VIP"] = "označen kao VIP",
        ["useI18n must be used inside I18nProvider"] = "useI18n mora biti unutar I18nProvider",
        ["{Message}"] = "{Poruka}",
        ["Phone"] = "Telefon",
        ["Type"] = "Tip",
        ["Arrival"] = "Dolazak",
        ["Departure"] = "Odlazak",
        ["Note"] = "Napomena",
        ["Room"] = "Soba",
        ["Created"] = "Kreiran",
        ["Yes"] = "Da",
        ["No"] = "Ne",
        ["Individual"] = "Fizičko lice",
        ["Company"] = "Pravno lice",
        ["Direct"] = "Direktno",
        ["BookingCom"] = "Booking.com",
        ["Single"] = "Jednokrevetna",
        ["Double"] = "Dvokrevetna",
        ["Triple"] = "Trokrevetna",
        ["Apartment"] = "Apartman",
        ["Period:"] = "Period:",
        ["From:"] = "Od:",
        ["To:"] = "Do:",
        ["The capture link has expired. Create a new QR code."] = "Link za slikanje je istekao. Napravite novi QR kod.",
        ["The photo must be a JPEG, PNG or WebP image"] = "Fotografija mora biti JPEG, PNG ili WebP slika",
        ["The photo is too large (max 6 MB)"] = "Fotografija je prevelika (maksimalno 6 MB)",
        ["A photo has already been sent with this link."] = "Fotografija je već poslana preko ovog linka.",
        ["Photo sent. You can return to the computer."] = "Fotografija je poslana. Možete se vratiti na računar.",
        ["One or more validation errors occurred."] = "Došlo je do jedne ili više grešaka validacije.",
    };
}
