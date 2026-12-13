export enum GuestType {
  Individual = 1,
  Company = 2
}

export interface GuestDto {
  guestId: number;
  guestType: GuestType;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  contactPerson?: string;
  phoneNumber?: string;
  email?: string;
  country?: string;
  documentType?: string;
  documentImage?: string;
  isVip: boolean;   // the backend uses "IsVip" -> camelCase: "isVip"
  hasDocument?: boolean; // the list does not send the image, only a flag that it exists
  extraInfo?: string;
  createdAt: string;
  receptionistId: number;
  reservationCount?: number;
}

export interface CreateGuestDto {
  guestType: GuestType;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  contactPerson?: string;
  phoneNumber?: string;
  email?: string;
  country?: string;
  documentType?: string;
  documentImage?: string;
  isVip?: boolean;
  extraInfo?: string;
}

export interface UpdateGuestDto {
  firstName?: string;
  lastName?: string;
  companyName?: string;
  contactPerson?: string;
  phoneNumber?: string;
  email?: string;
  country?: string;
  documentType?: string;
  documentImage?: string;
  isVip?: boolean;
  extraInfo?: string;
}

export interface PagedGuestsResponse {
  data: GuestDto[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}