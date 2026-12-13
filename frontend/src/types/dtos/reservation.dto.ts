// ========== ENUMS ==========

export enum BookingChannel {
  Direct = 1,
  Phone = 2,
  Email = 3,
  BookingCom = 4,
}

// Must match the backend: Confirmed=1, CheckedIn=2, CheckedOut=3, Cancelled=4, NoShow=5
export enum ReservationStatus {
  Confirmed = 1,
  CheckedIn = 2,
  CheckedOut = 3,
  Cancelled = 4,
  NoShow = 5
}

// ========== INTERFACES ==========

export interface ReservationDto {
  reservationId: number;
  reservationNumber?: string;
  roomId: number;
  roomNumber?: string;
  receptionistId: number;
  receptionistName?: string;
  arrivalDate: string; // ISO date string
  departureDate: string; // ISO date string
  nights: number;
  adults: number;
  children: number;
  totalGuests: number;
  pricePerNight: number;
  discount?: number;
  totalPrice: number;
  bookingChannel: BookingChannel;
  externalReservationNumber?: string;
  status: ReservationStatus;
  specialRequests?: string;
  note?: string;
  documentImage?: string;
  createdAt: string; // ISO datetime string
  guests?: ReservationGuestDto[];
}

export interface ReservationSummaryDto {
  reservationId: number;
  reservationNumber?: string;
  roomId?: number;
  roomNumber?: string;
  arrivalDate: string;
  departureDate: string;
  nights: number;
  totalGuests: number;
  totalPrice: number;
  status: ReservationStatus;
  bookingChannel?: BookingChannel;
  mainGuestName?: string;
}

export interface ReservationGuestDto {
  id: number;
  guestId: number;
  guestFirstName?: string;
  companyName?: string;
  isMainGuest: boolean;
  specialNotes?: string;
}

export interface CreateReservationDto {
  roomId: number;
  arrivalDate: string; // ISO date string
  departureDate: string; // ISO date string
  adults: number;
  children?: number;
  pricePerNight: number;
  discount?: number;
  bookingChannel: BookingChannel;
  externalReservationNumber?: string;
  specialRequests?: string;
  note?: string;
  documentImage?: string;
  guestIds?: number[];
  mainGuestId?: number;
  companions?: { firstName: string; lastName?: string }[];
}

export interface AvailableRoomDto {
  roomId: number;
  roomNumber: string;
  roomType: number;
  maxGuests: number;
  hasExtraBed: boolean;
  pricePerNightBam: number;
  shortDescription?: string;
  description?: string;
  status: number;
}

export interface UpdateReservationDto {
  roomId?: number;
  arrivalDate?: string;
  departureDate?: string;
  adults?: number;
  children?: number;
  pricePerNight?: number;
  discount?: number;
  bookingChannel?: BookingChannel;
  externalReservationNumber?: string;
  status?: ReservationStatus;
  specialRequests?: string;
  note?: string;
  documentImage?: string;
}

export interface ReservationStatusDto {
  status: ReservationStatus;
  reason?: string;
}

export interface CancelReservationDto {
  reason: string;
}

// Paged response from the server
export interface PagedReservationsResponse {
  data: ReservationSummaryDto[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}
