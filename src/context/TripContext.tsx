import React, { createContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-get-random-values';
import { Trip, ItineraryItem, TripDay } from '../types';
import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';

interface TripContextType {
  trips: Trip[];
  addTrip: (tripData: Omit<Trip, 'id' | 'days'>) => Promise<void>;
  updateTrip: (id: string, tripData: Partial<Trip>) => Promise<void>;
  deleteTrip: (id: string) => Promise<void>;
  addItineraryItem: (tripId: string, dayId: string, item: Omit<ItineraryItem, 'id'>) => Promise<void>;
  updateItineraryItem: (tripId: string, dayId: string, itemId: string, item: Partial<ItineraryItem>) => Promise<void>;
  deleteItineraryItem: (tripId: string, dayId: string, itemId: string) => Promise<void>;
  updateDayTitle: (tripId: string, dayId: string, title: string) => Promise<void>;
  exchangeRates: { [key: string]: number };
  fetchExchangeRates: (baseCurrency: string) => Promise<void>;
}

export const TripContext = createContext<TripContextType | undefined>(undefined);

const TRIPS_STORAGE_KEY = '@smartnomad_trips';
const RATES_STORAGE_KEY = '@smartnomad_rates';

export const TripProvider = ({ children }: { children: ReactNode }) => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [exchangeRates, setExchangeRates] = useState<{ [key: string]: number }>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const storedTrips = await AsyncStorage.getItem(TRIPS_STORAGE_KEY);
      if (storedTrips) {
        setTrips(JSON.parse(storedTrips));
      }

      const storedRates = await AsyncStorage.getItem(RATES_STORAGE_KEY);
      if (storedRates) {
         setExchangeRates(JSON.parse(storedRates));
      }
    } catch (e) {
      console.error('Failed to load data', e);
    }
  };

  const saveData = async (newTrips: Trip[]) => {
    try {
      await AsyncStorage.setItem(TRIPS_STORAGE_KEY, JSON.stringify(newTrips));
    } catch (e) {
      console.error('Failed to save data', e);
    }
  };

  const fetchExchangeRates = async (baseCurrency: string) => {
    try {
      // Using open.er-api.com for free exchange rates
      const response = await fetch(`https://open.er-api.com/v6/latest/${baseCurrency}`);
      const data = await response.json();
      if (data && data.rates) {
        setExchangeRates(data.rates);
        await AsyncStorage.setItem(RATES_STORAGE_KEY, JSON.stringify(data.rates));
      }
    } catch (error) {
      console.error('Error fetching exchange rates:', error);
    }
  };

  const addTrip = async (tripData: Omit<Trip, 'id' | 'days'>) => {
    const start = dayjs(tripData.startDate);
    const end = dayjs(tripData.endDate);
    const diff = end.diff(start, 'day');

    const days: TripDay[] = [];
    for (let i = 0; i <= diff; i++) {
      days.push({
        id: uuidv4(),
        date: start.add(i, 'day').toISOString(),
        title: `Day ${i + 1}`,
        items: [],
      });
    }

    const newTrip: Trip = {
      ...tripData,
      id: uuidv4(),
      days,
    };

    const newTrips = [...trips, newTrip];
    setTrips(newTrips);
    await saveData(newTrips);
    await fetchExchangeRates(newTrip.baseCurrency);
  };

  const updateTrip = async (id: string, tripData: Partial<Trip>) => {
    const newTrips = trips.map(t => (t.id === id ? { ...t, ...tripData } : t));
    setTrips(newTrips);
    await saveData(newTrips);
  };

  const deleteTrip = async (id: string) => {
    const newTrips = trips.filter(t => t.id !== id);
    setTrips(newTrips);
    await saveData(newTrips);
  };

  const addItineraryItem = async (tripId: string, dayId: string, item: Omit<ItineraryItem, 'id'>) => {
    const newItem: ItineraryItem = { ...item, id: uuidv4() };
    const newTrips = trips.map(trip => {
      if (trip.id === tripId) {
        return {
          ...trip,
          days: trip.days.map(day => {
            if (day.id === dayId) {
              return { ...day, items: [...day.items, newItem] };
            }
            return day;
          }),
        };
      }
      return trip;
    });
    setTrips(newTrips);
    await saveData(newTrips);
  };

  const updateItineraryItem = async (tripId: string, dayId: string, itemId: string, updatedItem: Partial<ItineraryItem>) => {
    const newTrips = trips.map(trip => {
      if (trip.id === tripId) {
        return {
          ...trip,
          days: trip.days.map(day => {
            if (day.id === dayId) {
              return {
                ...day,
                items: day.items.map(i => (i.id === itemId ? { ...i, ...updatedItem } : i)),
              };
            }
            return day;
          }),
        };
      }
      return trip;
    });
    setTrips(newTrips);
    await saveData(newTrips);
  };

  const deleteItineraryItem = async (tripId: string, dayId: string, itemId: string) => {
    const newTrips = trips.map(trip => {
      if (trip.id === tripId) {
        return {
          ...trip,
          days: trip.days.map(day => {
            if (day.id === dayId) {
              return {
                ...day,
                items: day.items.filter(i => i.id !== itemId),
              };
            }
            return day;
          }),
        };
      }
      return trip;
    });
    setTrips(newTrips);
    await saveData(newTrips);
  };

  const updateDayTitle = async (tripId: string, dayId: string, title: string) => {
     const newTrips = trips.map(trip => {
      if (trip.id === tripId) {
        return {
          ...trip,
          days: trip.days.map(day => {
            if (day.id === dayId) {
              return { ...day, title };
            }
            return day;
          }),
        };
      }
      return trip;
    });
    setTrips(newTrips);
    await saveData(newTrips);
  }

  return (
    <TripContext.Provider
      value={{
        trips,
        addTrip,
        updateTrip,
        deleteTrip,
        addItineraryItem,
        updateItineraryItem,
        deleteItineraryItem,
        updateDayTitle,
        exchangeRates,
        fetchExchangeRates,
      }}
    >
      {children}
    </TripContext.Provider>
  );
};
