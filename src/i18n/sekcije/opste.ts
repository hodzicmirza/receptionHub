import { sekcija } from "../tipovi";

export const opste = sekcija(
  {
    ucitavanje: "Učitavanje...",
    nemaRezultata: "Nema rezultata",
    sacuvaj: "Sačuvaj",
    odustani: "Odustani",
    obrisi: "Obriši",
    uredi: "Uredi",
    zatvori: "Zatvori",
    detalji: "Detalji",
    pretrazi: "Pretraži",
    akcije: "Akcije",
    status: "Status",
    sviStatusi: "Svi statusi",
    svi: "Svi",
    da: "Da",
    ne: "Ne",
    prethodna: "Prethodna",
    sljedeca: "Sljedeća",
    stranica: "Stranica {stranica} od {ukupno}",
    valuta: "KM",
    jezik: "Jezik",
    bosanski: "Bosanski",
    engleski: "English",
    potvrdiBrisanje: "Potvrdite brisanje",
    radnjaNepovratna: "Ova radnja se ne može poništiti.",
    greska: "Došlo je do greške",
  },
  {
    ucitavanje: "Loading...",
    nemaRezultata: "No results",
    sacuvaj: "Save",
    odustani: "Cancel",
    obrisi: "Delete",
    uredi: "Edit",
    zatvori: "Close",
    detalji: "Details",
    pretrazi: "Search",
    akcije: "Actions",
    status: "Status",
    sviStatusi: "All statuses",
    svi: "All",
    da: "Yes",
    ne: "No",
    prethodna: "Previous",
    sljedeca: "Next",
    stranica: "Page {stranica} of {ukupno}",
    valuta: "BAM",
    jezik: "Language",
    bosanski: "Bosanski",
    engleski: "English",
    potvrdiBrisanje: "Confirm deletion",
    radnjaNepovratna: "This action cannot be undone.",
    greska: "Something went wrong",
  }
);

export const layout = sekcija(
  {
    nav: {
      dashboard: "Dashboard",
      rezervacije: "Rezervacije",
      novaRezervacija: "Nova rezervacija",
      sobe: "Sobe",
      gosti: "Gosti",
      recepcioneri: "Recepcioneri",
      profil: "Profil",
      postavke: "Postavke",
    },
    podnaslov: "Hospitality Suite",
    footer: "ReceptionHub · Sofisticirano upravljanje gostoprimstvom",
    notifikacije: "Notifikacije",
    oznaciSvePorocitano: "Označi sve pročitano",
    nemaNotifikacija: "Nema novih notifikacija",
    mojRacun: "Moj račun",
    odjava: "Odjava",
    pozicija: { Admin: "Administrator", Recepcioner: "Recepcioner" },
    nijePronadjeno: "Ups! Stranica nije pronađena.",
    nazadNaPocetnu: "Nazad na početnu",
  },
  {
    nav: {
      dashboard: "Dashboard",
      rezervacije: "Reservations",
      novaRezervacija: "New reservation",
      sobe: "Rooms",
      gosti: "Guests",
      recepcioneri: "Staff",
      profil: "Profile",
      postavke: "Settings",
    },
    podnaslov: "Hospitality Suite",
    footer: "ReceptionHub · Sophisticated hospitality management",
    notifikacije: "Notifications",
    oznaciSvePorocitano: "Mark all as read",
    nemaNotifikacija: "No new notifications",
    mojRacun: "My account",
    odjava: "Log out",
    pozicija: { Admin: "Administrator", Recepcioner: "Receptionist" },
    nijePronadjeno: "Oops! Page not found.",
    nazadNaPocetnu: "Back to home",
  }
);

export const statusi = sekcija(
  {
    soba: { 1: "Slobodna", 2: "Zauzeta", 3: "Rezervisana", 4: "Čišćenje", 5: "Kvar / Van funkcije" },
    sobaKratko: { 1: "Slobodna", 2: "Zauzeta", 3: "Rezervisana", 4: "Čišćenje", 5: "Kvar" },
    rezervacija: { 1: "Potvrđena", 2: "Prijavljena", 3: "Odjavljena", 4: "Otkazana", 5: "Nije se pojavio" },
    uToku: "U toku",
    tipSobe: { 1: "Jednokrevetna", 2: "Dvokrevetna", 3: "Trokrevetna", 4: "Apartman" },
    tipGosta: { 1: "Fizičko lice", 2: "Pravno lice" },
    nacinPlacanja: { 1: "Gotovina", 2: "Kartica", 3: "Virman" },
  },
  {
    soba: { 1: "Available", 2: "Occupied", 3: "Reserved", 4: "Cleaning", 5: "Out of order" },
    sobaKratko: { 1: "Available", 2: "Occupied", 3: "Reserved", 4: "Cleaning", 5: "Out of order" },
    rezervacija: { 1: "Confirmed", 2: "Checked in", 3: "Checked out", 4: "Cancelled", 5: "No-show" },
    uToku: "In progress",
    tipSobe: { 1: "Single", 2: "Double", 3: "Triple", 4: "Apartment" },
    tipGosta: { 1: "Individual", 2: "Company" },
    nacinPlacanja: { 1: "Cash", 2: "Card", 3: "Bank transfer" },
  }
);

export const greske = sekcija(
  {
    zabranjeno: "Nemate dozvolu za ovu akciju",
    previseZahtjeva: "Previše zahtjeva. Pokušajte ponovo za minutu.",
    serverNedostupan: "Server nije dostupan. Provjerite konekciju.",
  },
  {
    zabranjeno: "You do not have permission for this action",
    previseZahtjeva: "Too many requests. Try again in a minute.",
    serverNedostupan: "The server is not reachable. Check your connection.",
  }
);
