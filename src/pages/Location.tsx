import { useState, useEffect } from 'react';
import { Navigation } from '@/components/Navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MapPin, Loader2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const Location = () => {
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<{
    lat: number;
    lng: number;
    address?: string;
  } | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadSavedLocation();
  }, []);

  const loadSavedLocation = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('farmer_profiles')
      .select('location_lat, location_lng, location_address')
      .eq('user_id', user.id)
      .maybeSingle();

    if (data?.location_lat && data?.location_lng) {
      setLocation({
        lat: Number(data.location_lat),
        lng: Number(data.location_lng),
        address: data.location_address || undefined,
      });
      setSaved(true);
    }
  };

  const requestLocation = async () => {
    setLoading(true);
    
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        // Reverse geocode to get address
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await response.json();
          
          setLocation({
            lat: latitude,
            lng: longitude,
            address: data.display_name,
          });

          toast.success('Location captured successfully!');
        } catch (error) {
          setLocation({
            lat: latitude,
            lng: longitude,
          });
          toast.success('Location captured (address unavailable)');
        }
        
        setLoading(false);
      },
      (error) => {
        console.error('Error getting location:', error);
        toast.error('Failed to get location. Please enable location permissions.');
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const saveLocation = async () => {
    if (!location) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setLoading(true);

    const { error } = await supabase
      .from('farmer_profiles')
      .update({
        location_lat: location.lat,
        location_lng: location.lng,
        location_address: location.address,
      })
      .eq('user_id', user.id);

    if (error) {
      toast.error('Failed to save location');
    } else {
      toast.success('Location saved successfully!');
      setSaved(true);
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-warm">
      <Navigation />
      
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold text-primary mb-2">
            Farm Location
          </h1>
          <p className="text-muted-foreground">
            Enable location access to get personalized weather, soil, and crop recommendations
          </p>
        </div>

        <Card className="p-6">
          {!location ? (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <MapPin className="w-10 h-10 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-primary mb-2">
                Enable Location Access
              </h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                We need your location to provide accurate weather forecasts, soil data, 
                and crop recommendations specific to your farm.
              </p>
              <Button
                onClick={requestLocation}
                disabled={loading}
                className="bg-gradient-hero hover:opacity-90"
                size="lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Getting Location...
                  </>
                ) : (
                  <>
                    <MapPin className="mr-2 h-5 w-5" />
                    Allow Location Access
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div>
              <div className="flex items-start gap-4 mb-6">
                <div className="w-12 h-12 bg-accent rounded-xl flex items-center justify-center flex-shrink-0">
                  {saved ? (
                    <CheckCircle className="w-6 h-6 text-primary" />
                  ) : (
                    <MapPin className="w-6 h-6 text-primary" />
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-primary mb-1">
                    {saved ? 'Location Saved' : 'Location Captured'}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    {location.address || 'Address not available'}
                  </p>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-muted rounded-lg p-3">
                      <p className="text-xs text-muted-foreground mb-1">Latitude</p>
                      <p className="font-mono text-sm font-semibold">{location.lat.toFixed(6)}</p>
                    </div>
                    <div className="bg-muted rounded-lg p-3">
                      <p className="text-xs text-muted-foreground mb-1">Longitude</p>
                      <p className="font-mono text-sm font-semibold">{location.lng.toFixed(6)}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Map placeholder */}
              <div className="aspect-video bg-muted rounded-lg mb-4 flex items-center justify-center overflow-hidden">
                <iframe
                  width="100%"
                  height="100%"
                  frameBorder="0"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${location.lng-0.01},${location.lat-0.01},${location.lng+0.01},${location.lat+0.01}&marker=${location.lat},${location.lng}`}
                  style={{ border: 0 }}
                />
              </div>

              <div className="flex gap-3">
                {!saved && (
                  <Button
                    onClick={saveLocation}
                    disabled={loading}
                    className="flex-1 bg-gradient-hero hover:opacity-90"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Save Location'
                    )}
                  </Button>
                )}
                <Button
                  onClick={requestLocation}
                  variant="outline"
                  disabled={loading}
                  className="flex-1"
                >
                  <MapPin className="mr-2 h-4 w-4" />
                  Update Location
                </Button>
              </div>
            </div>
          )}
        </Card>
      </main>
    </div>
  );
};

export default Location;