import { section } from "../types";

export const common = section(
  {
    loading: "Učitavanje...",
    noResults: "Nema rezultata",
    save: "Sačuvaj",
    cancel: "Odustani",
    delete: "Obriši",
    edit: "Uredi",
    close: "Zatvori",
    details: "Detalji",
    search: "Pretraži",
    actions: "Akcije",
    status: "Status",
    allStatuses: "Svi statusi",
    all: "Svi",
    da: "Da",
    ne: "Ne",
    previous: "Prethodna",
    next: "Sljedeća",
    page: "Stranica {page} od {total}",
    currency: "KM",
    language: "Jezik",
    bosnian: "Bosanski",
    english: "English",
    confirmDelete: "Potvrdite brisanje",
    actionIrreversible: "Ova radnja se ne može poništiti.",
    error: "Došlo je do greške",
  },
  {
    loading: "Loading...",
    noResults: "No results",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    close: "Close",
    details: "Details",
    search: "Search",
    actions: "Actions",
    status: "Status",
    allStatuses: "All statuses",
    all: "All",
    da: "Yes",
    ne: "No",
    previous: "Previous",
    next: "Next",
    page: "Page {page} of {total}",
    currency: "BAM",
    language: "Language",
    bosnian: "Bosanski",
    english: "English",
    confirmDelete: "Confirm deletion",
    actionIrreversible: "This action cannot be undone.",
    error: "Something went wrong",
  }
);

export const layout = section(
  {
    nav: {
      dashboard: "Dashboard",
      reservations: "Rezervacije",
      newReservation: "Nova rezervacija",
      rooms: "Sobe",
      guests: "Gosti",
      receptionists: "Recepcioneri",
      profile: "Profil",
      settings: "Postavke",
    },
    subtitle: "Hospitality Suite",
    footer: "ReceptionHub · Sofisticirano upravljanje gostoprimstvom",
    notifications: "Notifikacije",
    markAllRead: "Označi sve pročitano",
    noNotifications: "Nema novih notifikacija",
    myAccount: "Moj račun",
    signOut: "Odjava",
    role: { Admin: "Administrator", Receptionist: "Recepcioner" },
    notFound: "Ups! Stranica nije pronađena.",
    backToHome: "Nazad na početnu",
  },
  {
    nav: {
      dashboard: "Dashboard",
      reservations: "Reservations",
      newReservation: "New reservation",
      rooms: "Rooms",
      guests: "Guests",
      receptionists: "Staff",
      profile: "Profile",
      settings: "Settings",
    },
    subtitle: "Hospitality Suite",
    footer: "ReceptionHub · Sophisticated hospitality management",
    notifications: "Notifications",
    markAllRead: "Mark all as read",
    noNotifications: "No new notifications",
    myAccount: "My account",
    signOut: "Log out",
    role: { Admin: "Administrator", Receptionist: "Receptionist" },
    notFound: "Oops! Page not found.",
    backToHome: "Back to home",
  }
);

export const statuses = section(
  {
    room: { 1: "Slobodna", 2: "Zauzeta", 3: "Rezervisana", 4: "Čišćenje", 5: "Kvar / Van funkcije" },
    roomShort: { 1: "Slobodna", 2: "Zauzeta", 3: "Rezervisana", 4: "Čišćenje", 5: "Kvar" },
    reservation: { 1: "Potvrđena", 2: "Prijavljena", 3: "Odjavljena", 4: "Otkazana", 5: "Nije se pojavio" },
    inProgress: "U toku",
    roomType: { 1: "Jednokrevetna", 2: "Dvokrevetna", 3: "Trokrevetna", 4: "Apartman" },
    guestType: { 1: "Fizičko lice", 2: "Pravno lice" },
    paymentMethod: { 1: "Gotovina", 2: "Kartica", 3: "Virman" },
  },
  {
    room: { 1: "Available", 2: "Occupied", 3: "Reserved", 4: "Cleaning", 5: "Out of order" },
    roomShort: { 1: "Available", 2: "Occupied", 3: "Reserved", 4: "Cleaning", 5: "Out of order" },
    reservation: { 1: "Confirmed", 2: "Checked in", 3: "Checked out", 4: "Cancelled", 5: "No-show" },
    inProgress: "In progress",
    roomType: { 1: "Single", 2: "Double", 3: "Triple", 4: "Apartment" },
    guestType: { 1: "Individual", 2: "Company" },
    paymentMethod: { 1: "Cash", 2: "Card", 3: "Bank transfer" },
  }
);

export const errors = section(
  {
    forbidden: "Nemate dozvolu za ovu akciju",
    tooManyRequests: "Previše zahtjeva. Pokušajte ponovo za minutu.",
    serverUnavailable: "Server nije dostupan. Provjerite konekciju.",
  },
  {
    forbidden: "You do not have permission for this action",
    tooManyRequests: "Too many requests. Try again in a minute.",
    serverUnavailable: "The server is not reachable. Check your connection.",
  }
);
