export const GooglePlacesService = {
  searchLocation: async (query: string) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          query
        )}&format=json&limit=5`,
        {
          headers: {
            // Nominatim strictly requires a User-Agent. Without this, it returns a 403 Forbidden.
            'User-Agent': 'SmartNomadApp/3.0',
            // Optional but good practice to explicitly accept JSON
            'Accept': 'application/json' 
          }
        }
      );

      // Check if the HTTP request was successful before trying to parse
      if (!response.ok) {
        console.error(`HTTP Error: ${response.status} - ${response.statusText}`);
        return [];
      }

      // Read as text first to avoid crashing on JSON.parse if the response is HTML
      const text = await response.text();
      
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('Failed to parse JSON. API might have returned HTML instead.', parseError);
        console.error('Raw response:', text);
        return [];
      }
      
      return data.map((item: any) => ({
        name: item.display_name,
        latitude: parseFloat(item.lat),
        longitude: parseFloat(item.lon),
      }));
    } catch (error) {
      console.error('Error searching location:', error);
      return [];
    }
  },
};