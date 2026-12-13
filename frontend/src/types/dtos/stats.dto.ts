export interface GuestStatsDto {
  total: number;
  today: number;
  thisMonth: number;
  individuals: number;
  companies: number;
  vip: number;
  topCountries: CountryStats[];
}

export interface CountryStats {
  country: string;
  number: number;
}
export interface DailyItem {
  reservationId: number;
  reservationNumber: string;
  roomNumber: string;
  arrivalDate: string;
  departureDate: string;
  guests: number;
  guest: string | null;
  isLate: boolean;
}

export interface MonthlyDataPoint {
  month: string;
  year: number;
  nights: number;
  guests: number;
  revenue: number;
  occupancy: number;
}

export interface DashboardStatsDto {
  today: string;
  arrivals: DailyItem[];
  departures: DailyItem[];
  guestsInHotel: number;
  rooms: {
    total: number;
    inFunction: number;
    free: number;
    occupied: number;
    reserved: number;
    cleaning: number;
    outOfOrder: number;
  };
  occupancyTonight: number;
  occupiedTonight: number;
  revenueThisMonth: number;
  revenueLastMonth: number;
  nightsThisMonth: number;
  monthly: MonthlyDataPoint[];
}
