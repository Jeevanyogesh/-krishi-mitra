import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { lat, lng } = await req.json();
    console.log('Fetching weather and soil data for:', { lat, lng });

    // Fetch weather data from OpenWeatherMap
    // Note: For production, get your own API key from openweathermap.org
    const weatherApiKey = "demo"; // User should add their own key
    let weatherData = null;
    
    try {
      const weatherResponse = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&units=metric&appid=${weatherApiKey}`
      );
      
      if (weatherResponse.ok) {
        weatherData = await weatherResponse.json();
      }
    } catch (error) {
      console.log('Weather API not configured, using mock data');
    }

    // Generate mock/estimated data based on location
    const mockData = {
      weather: weatherData || {
        main: {
          temp: 28 + Math.random() * 5,
          humidity: 60 + Math.random() * 20,
          pressure: 1010 + Math.random() * 10,
        },
        wind: {
          speed: 3 + Math.random() * 5,
        },
        weather: [{
          main: "Clear",
          description: "clear sky",
          icon: "01d"
        }],
        clouds: {
          all: Math.floor(Math.random() * 30)
        }
      },
      soil: {
        type: determineSoilType(lat, lng),
        pH: (6.5 + Math.random() * 1.5).toFixed(1),
        moisture: (35 + Math.random() * 30).toFixed(1),
        nitrogen: (Math.random() * 100).toFixed(1),
        phosphorus: (Math.random() * 100).toFixed(1),
        potassium: (Math.random() * 100).toFixed(1),
        organicMatter: (2 + Math.random() * 3).toFixed(1),
      },
      forecast: generateForecast(),
    };

    return new Response(JSON.stringify(mockData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error('Error in weather-soil-data function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

function determineSoilType(lat: number, lng: number): string {
  // Simple heuristic based on lat/lng for Indian subcontinent
  if (lat > 20 && lat < 30) {
    return lng > 75 ? "Red Soil" : "Black Soil";
  } else if (lat > 10 && lat < 20) {
    return "Red Laterite Soil";
  } else if (lat > 30) {
    return "Alluvial Soil";
  }
  return "Sandy Loam";
}

function generateForecast() {
  const forecast = [];
  const conditions = ["Clear", "Partly Cloudy", "Cloudy", "Light Rain"];
  
  for (let i = 1; i <= 3; i++) {
    const baseTemp = 28 + Math.random() * 5;
    forecast.push({
      day: i,
      temp_max: (baseTemp + Math.random() * 3).toFixed(1),
      temp_min: (baseTemp - 5 - Math.random() * 3).toFixed(1),
      humidity: (60 + Math.random() * 20).toFixed(0),
      condition: conditions[Math.floor(Math.random() * conditions.length)],
      rainfall_prob: (Math.random() * 60).toFixed(0),
    });
  }
  
  return forecast;
}