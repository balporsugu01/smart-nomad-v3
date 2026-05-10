export interface Trip {
  id: string;
  title: string;
  baseLocation: {
    name: string;
    latitude: number;
    longitude: number;
  };
  startDate: string; // ISO String
  endDate: string; // ISO String
  baseCurrency: string;
  targetCurrency: string;
  days: TripDay[];
}

export interface TripDay {
  id: string;
  date: string; // ISO String
  title: string;
  items: ItineraryItem[];
}

export interface ItineraryItem {
  id: string;
  title: string;
  description?: string;
  time?: string; // HH:mm
  location?: {
    name: string;
    latitude: number;
    longitude: number;
  };
  expense?: {
    amount: number;
    currency: string;
  };
  type?: 'activity' | 'dining' | 'transit' | 'accommodation' | 'other';
}

export interface UserProfile {
  name: string;
}

export interface Weather {
  temperature: number;
  humidity: number;
  weatherCode: number;
}
