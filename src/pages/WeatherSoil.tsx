import { useState, useEffect } from 'react';
import { Navigation } from '@/components/Navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  CloudRain, 
  Droplets, 
  Wind, 
  Thermometer, 
  Gauge,
  Loader2,
  RefreshCw,
  MapPin
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const WeatherSoil = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    loadLocationAndData();
  }, []);

  const loadLocationAndData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from('farmer_profiles')
      .select('location_lat, location_lng')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profile?.location_lat && profile?.location_lng) {
      const loc = {
        lat: Number(profile.location_lat),
        lng: Number(profile.location_lng),
      };
      setLocation(loc);
      await fetchData(loc);
    }
  };

  const fetchData = async (loc: { lat: number; lng: number }) => {
    setLoading(true);
    
    try {
      const { data: result, error } = await supabase.functions.invoke('weather-soil-data', {
        body: { lat: loc.lat, lng: loc.lng },
      });

      if (error) throw error;
      
      setData(result);
      toast.success('Data updated successfully');
    } catch (error: any) {
      console.error('Error fetching data:', error);
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    if (location) {
      fetchData(location);
    }
  };

  if (!location) {
    return (
      <div className="min-h-screen bg-gradient-warm">
        <Navigation />
        <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="p-8 text-center">
            <MapPin className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-primary mb-2">
              Location Required
            </h3>
            <p className="text-muted-foreground mb-4">
              Please set your farm location first to get weather and soil data
            </p>
            <Button onClick={() => window.location.href = '/location'}>
              Set Location
            </Button>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-warm">
      <Navigation />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-primary mb-2">
              Weather & Soil Data
            </h1>
            <p className="text-muted-foreground">
              Real-time environmental data for your farm
            </p>
          </div>
          <Button
            onClick={handleRefresh}
            disabled={loading}
            variant="outline"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {loading && !data ? (
          <Card className="p-12 text-center">
            <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Loading data...</p>
          </Card>
        ) : data ? (
          <div className="space-y-6">
            {/* Current Weather */}
            <Card className="p-6">
              <h2 className="text-xl font-display font-semibold text-primary mb-4 flex items-center gap-2">
                <CloudRain className="w-5 h-5" />
                Current Weather
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gradient-accent rounded-lg p-4 text-center">
                  <Thermometer className="w-8 h-8 text-primary mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground mb-1">Temperature</p>
                  <p className="text-2xl font-bold text-primary">
                    {data.weather.main.temp.toFixed(1)}°C
                  </p>
                </div>
                <div className="bg-muted rounded-lg p-4 text-center">
                  <Droplets className="w-8 h-8 text-primary mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground mb-1">Humidity</p>
                  <p className="text-2xl font-bold text-primary">
                    {data.weather.main.humidity}%
                  </p>
                </div>
                <div className="bg-muted rounded-lg p-4 text-center">
                  <Wind className="w-8 h-8 text-primary mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground mb-1">Wind Speed</p>
                  <p className="text-2xl font-bold text-primary">
                    {data.weather.wind.speed.toFixed(1)} m/s
                  </p>
                </div>
                <div className="bg-muted rounded-lg p-4 text-center">
                  <Gauge className="w-8 h-8 text-primary mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground mb-1">Pressure</p>
                  <p className="text-2xl font-bold text-primary">
                    {data.weather.main.pressure} hPa
                  </p>
                </div>
              </div>
            </Card>

            {/* 3-Day Forecast */}
            <Card className="p-6">
              <h2 className="text-xl font-display font-semibold text-primary mb-4">
                3-Day Forecast
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {data.forecast.map((day: any, index: number) => (
                  <div key={index} className="bg-muted rounded-lg p-4">
                    <p className="font-semibold text-primary mb-2">Day {day.day}</p>
                    <p className="text-sm text-muted-foreground mb-2">{day.condition}</p>
                    <div className="flex justify-between text-sm">
                      <span>High: {day.temp_max}°C</span>
                      <span>Low: {day.temp_min}°C</span>
                    </div>
                    <div className="flex justify-between text-sm mt-2">
                      <span>Humidity: {day.humidity}%</span>
                      <span>Rain: {day.rainfall_prob}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Soil Data */}
            <Card className="p-6">
              <h2 className="text-xl font-display font-semibold text-primary mb-4">
                Soil Analysis
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="bg-gradient-hero text-white rounded-lg p-4 text-center">
                  <p className="text-sm opacity-90 mb-1">Soil Type</p>
                  <p className="text-lg font-bold">{data.soil.type}</p>
                </div>
                <div className="bg-muted rounded-lg p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-1">pH Level</p>
                  <p className="text-2xl font-bold text-primary">{data.soil.pH}</p>
                </div>
                <div className="bg-muted rounded-lg p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-1">Moisture</p>
                  <p className="text-2xl font-bold text-primary">{data.soil.moisture}%</p>
                </div>
                <div className="bg-muted rounded-lg p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-1">Organic Matter</p>
                  <p className="text-2xl font-bold text-primary">{data.soil.organicMatter}%</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-muted rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Nitrogen (N)</p>
                  <p className="text-lg font-semibold text-primary">{data.soil.nitrogen}%</p>
                </div>
                <div className="bg-muted rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Phosphorus (P)</p>
                  <p className="text-lg font-semibold text-primary">{data.soil.phosphorus}%</p>
                </div>
                <div className="bg-muted rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Potassium (K)</p>
                  <p className="text-lg font-semibold text-primary">{data.soil.potassium}%</p>
                </div>
              </div>
            </Card>
          </div>
        ) : null}
      </main>
    </div>
  );
};

export default WeatherSoil;