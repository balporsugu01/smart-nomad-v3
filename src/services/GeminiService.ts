import { Weather } from '../types';

export const GeminiService = {
  // Stubbed out for future real implementation
  // async getAIRecommendations(query: string) { ... }

  getSmartRecommendation: (weather: Weather | null): string | null => {
    if (!weather) return null;

    if (weather.temperature > 30) {
      return 'The weather is very hot! We dynamically recommend checking out Indoor activities like museums or shopping malls.';
    }

    if (weather.humidity > 70 || [51, 61, 71, 95].includes(weather.weatherCode)) { // Approximating rainy/humid conditions
      return 'Looks like it might be rainy or very humid. Indoor activities are recommended for today!';
    }

    if (weather.temperature < 5) {
       return 'It is quite cold outside! Bundle up, or consider some cozy indoor activities.';
    }

    return 'The weather looks great for outdoor exploring!';
  },
};
