export enum RoomType {
  Single = 1,
  Double = 2,
  Triple = 3,
  Apartment = 4
}

export enum RoomStatus {
  Available = 1,
  Occupied = 2,
  Reserved = 3,
  Cleaning = 4,
  OutOfOrder = 5
}

export interface RoomDto {
  roomId: number;
  roomNumber: string;
  roomType: RoomType;
  maxGuests: number;
  bedCount: number;
  doubleBedCount?: number;
  singleBedCount?: number;
  hasExtraBed: boolean;
  pricePerNightBam: number;
  description?: string;
  shortDescription?: string;
  
  // Amenities
  hasTv: boolean;
  hasAirConditioning: boolean;
  hasMiniBar: boolean;
  hasCityView: boolean;
  hasWiFi: boolean;
  hasDesk: boolean;
  hasHairDryer: boolean;
  hasIron: boolean;
  hasBathroom: boolean;
  hasShower: boolean;
  
  // Status
  status: RoomStatus;
  plannedRelease?: string; // ISO date string
  
  // Images and notes
  mainImage?: string;
  note?: string;
  
  // Metadata
  createdAt: string;
  createdByReceptionistId?: number;
  updatedAt?: string;
  
  // Additional
  activeReservationCount: number;
}

export interface CreateRoomDto {
  roomNumber: string;
  roomType: RoomType;
  maxGuests: number;
  bedCount: number;
  doubleBedCount?: number;
  singleBedCount?: number;
  hasExtraBed?: boolean;
  pricePerNightBam: number;
  description?: string;
  shortDescription?: string;
  
  hasTv?: boolean;
  hasAirConditioning?: boolean;
  hasMiniBar?: boolean;
  hasCityView?: boolean;
  hasWiFi?: boolean;
  hasDesk?: boolean;
  hasHairDryer?: boolean;
  hasIron?: boolean;
  hasBathroom?: boolean;
  hasShower?: boolean;
  
  mainImage?: string;
  note?: string;
  status?: RoomStatus;
}

export interface UpdateRoomDto {
  roomNumber?: string;
  roomType?: RoomType;
  maxGuests?: number;
  bedCount?: number;
  doubleBedCount?: number;
  singleBedCount?: number;
  hasExtraBed?: boolean;
  pricePerNightBam?: number;
  description?: string;
  shortDescription?: string;
  
  hasTv?: boolean;
  hasAirConditioning?: boolean;
  hasMiniBar?: boolean;
  hasCityView?: boolean;
  hasWiFi?: boolean;
  hasDesk?: boolean;
  hasHairDryer?: boolean;
  hasIron?: boolean;
  hasBathroom?: boolean;
  hasShower?: boolean;
  
  status?: RoomStatus;
  plannedRelease?: string;
  
  mainImage?: string;
  note?: string;
}

export interface RoomStatusDto {
  status: RoomStatus;
  plannedRelease?: string;
}