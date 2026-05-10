import { Weather } from '../types';

export const WeatherService = {
  getLiveWeather: async (lat: number, lon: number): Promise<Weather | null> => {
    try {
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=relativehumidity_2m`
      );
      const data = await response.json();

      if (data && data.current_weather) {
        // Approximate humidity from the first hourly reading as current_weather doesn't have humidity directly by default
        const humidity = data.hourly?.relativehumidity_2m?.[0] || 50; 

        return {
          temperature: data.current_weather.temperature,
          weatherCode: data.current_weather.weathercode,
          humidity,
        };
      }
      return null;
    } catch (error) {
      console.error('Error fetching weather:', error);
      return null;
    }
  },

  getWeatherIcon: (code: number): string => {
    // WMO Weather interpretation codes
    if (code === 0) return 'sunny';
    if (code > 0 && code <= 3) return 'partly-sunny';
    if (code >= 45 && code <= 48) return 'cloudy'; // Fog
    if (code >= 51 && code <= 67) return 'rainy'; // Drizzle/Rain
    if (code >= 71 && code <= 77) return 'snow'; // Snow
    if (code >= 80 && code <= 82) return 'rainy'; // Showers
    if (code >= 95) return 'thunderstorm'; // Thunderstorm
    return 'cloud'; // Default
  },
};
