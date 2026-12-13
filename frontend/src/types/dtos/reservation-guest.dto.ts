export interface ReservationGuestDto {
  id: number;
  reservationId: number;
  guestId: number;
  guestFirstName?: string;
  guestLastName?: string;
  companyName?: string;
  isMainGuest: boolean;
  specialNotes?: string;
  reservationNumber?: string;
}

export interface CreateReservationGuestDto {
  reservationId: number;
  guestId: number;
  isMainGuest?: boolean;
  specialNotes?: string;
}

export interface UpdateReservationGuestDto {
  isMainGuest?: boolean;
  specialNotes?: string;
}