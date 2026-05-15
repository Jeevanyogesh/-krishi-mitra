import { useState, useEffect } from 'react';
import { Navigation } from '@/components/Navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Wheat, Loader2, MapPin, Droplets, Sun, TrendingUp, 
  Leaf, AlertCircle, RefreshCw, IndianRupee, Calendar,
  ChevronRight
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { CropCultivationGuide } from '@/components/CropCultivationGuide';

interface CropRecommendation {
  name: string;
  suitabilityScore: number;
  bestSowingSeason: string;
  waterRequirement: string;
  estimatedYieldPerAcre: string;
  pricePerQuintal: number;
  estimatedCostPerAcre: number;
  profitEstimate: number;
  growthDuration: string;
  reasoning: string;
}

interface LivestockRecommendation {
  name: string;
  type: string;
  initialInvestment: number;
  monthlyProfit: number;
  suitability: string;
  reasoning: string;
}

interface Recommendations {
  crops: CropRecommendation[];
  livestock: LivestockRecommendation[];
  overallAdvice: string;
}

const Crops = () => {
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<Recommendations | null>(null);
  const [farmerData, setFarmerData] = useState<any>(null);
  const [weatherSoilData, setWeatherSoilData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedCrop, setSelectedCrop] = useState<string | null>(null);
  const [showCultivationGuide, setShowCultivationGuide] = useState(false);

  useEffect(() => {
    loadDataAndRecommendations();
  }, []);

  const loadDataAndRecommendations = async () => {
    setLoading(true);
    setError(null);

    try {
      // Get farmer profile
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('Please log in to view crop recommendations');
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('farmer_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!profile?.location_lat || !profile?.location_lng) {
        setError('Please set your farm location first to get personalized recommendations');
        setLoading(false);
        return;
      }

      setFarmerData(profile);

      // Fetch weather and soil data
      const { data: wsData, error: wsError } = await supabase.functions.invoke('weather-soil-data', {
        body: { lat: profile.location_lat, lng: profile.location_lng }
      });

      if (wsError) throw wsError;
      setWeatherSoilData(wsData);

      // Get AI crop recommendations
      const { data: recData, error: recError } = await supabase.functions.invoke('crop-recommendations', {
        body: {
          location: {
            lat: profile.location_lat,
            lng: profile.location_lng,
            address: profile.location_address
          },
          weather: {
            temp: wsData.weather?.main?.temp,
            humidity: wsData.weather?.main?.humidity,
            rainfall: wsData.forecast?.[0]?.rainfall_prob
          },
          soil: wsData.soil,
          acres: profile.acres,
          hasBorewell: profile.has_borewell
        }
      });

      if (recError) throw recError;
      setRecommendations(recData);
      toast.success('Recommendations generated successfully!');
    } catch (err: any) {
      console.error('Error loading recommendations:', err);
      setError(err.message || 'Failed to load recommendations');
      toast.error('Failed to generate recommendations');
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-orange-600';
  };

  const getWaterBadgeVariant = (req: string) => {
    if (req === 'Low') return 'secondary';
    if (req === 'Medium') return 'default';
    return 'destructive';
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-warm">
        <Navigation />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
            <p className="text-muted-foreground">Analyzing your farm conditions...</p>
            <p className="text-sm text-muted-foreground mt-2">Generating AI-powered recommendations</p>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-warm">
        <Navigation />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="p-8 text-center">
            <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-primary mb-2">Unable to Generate Recommendations</h2>
            <p className="text-muted-foreground mb-6">{error}</p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => window.location.href = '/location'} variant="outline">
                <MapPin className="w-4 h-4 mr-2" />
                Set Location
              </Button>
              <Button onClick={loadDataAndRecommendations}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </div>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-warm">
      <Navigation />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-display font-bold text-primary mb-2">
                AI Crop Recommendations
              </h1>
              <p className="text-muted-foreground">
                Personalized suggestions based on your farm conditions
              </p>
            </div>
            <Button onClick={loadDataAndRecommendations} variant="outline" size="sm">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Farm Conditions Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-accent/20 rounded-lg flex items-center justify-center">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Land Area</p>
                <p className="font-semibold">{farmerData?.acres || 'N/A'} Acres</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-accent/20 rounded-lg flex items-center justify-center">
                <Sun className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Temperature</p>
                <p className="font-semibold">{weatherSoilData?.weather?.main?.temp?.toFixed(1) || 'N/A'}°C</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-accent/20 rounded-lg flex items-center justify-center">
                <Leaf className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Soil Type</p>
                <p className="font-semibold">{weatherSoilData?.soil?.type || 'N/A'}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-accent/20 rounded-lg flex items-center justify-center">
                <Droplets className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Borewell</p>
                <p className="font-semibold">{farmerData?.has_borewell ? 'Available' : 'Not Available'}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* AI Advice Banner */}
        {recommendations?.overallAdvice && (
          <Card className="p-4 mb-8 bg-primary/5 border-primary/20">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                <Wheat className="w-4 h-4 text-primary-foreground" />
              </div>
              <div>
                <p className="font-medium text-primary mb-1">AI Expert Advice</p>
                <p className="text-sm text-muted-foreground">{recommendations.overallAdvice}</p>
              </div>
            </div>
          </Card>
        )}

        <Tabs defaultValue="crops" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
            <TabsTrigger value="crops">Recommended Crops</TabsTrigger>
            <TabsTrigger value="livestock">Livestock & Poultry</TabsTrigger>
          </TabsList>

          <TabsContent value="crops">
            <div className="grid gap-4">
              {recommendations?.crops?.map((crop, index) => (
                <Card key={index} className="p-6 hover:shadow-lg transition-shadow">
                  <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                    {/* Crop Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-12 h-12 bg-accent rounded-xl flex items-center justify-center">
                          <Wheat className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-primary">{crop.name}</h3>
                          <div className="flex items-center gap-2">
                            <Badge variant={getWaterBadgeVariant(crop.waterRequirement)}>
                              <Droplets className="w-3 h-3 mr-1" />
                              {crop.waterRequirement} Water
                            </Badge>
                            <Badge variant="outline">
                              <Calendar className="w-3 h-3 mr-1" />
                              {crop.growthDuration}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      {/* Suitability Score */}
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-muted-foreground">Suitability Score</span>
                          <span className={`font-bold ${getScoreColor(crop.suitabilityScore)}`}>
                            {crop.suitabilityScore}/100
                          </span>
                        </div>
                        <Progress value={crop.suitabilityScore} className="h-2" />
                      </div>

                      <p className="text-sm text-muted-foreground mb-2">{crop.reasoning}</p>
                      <p className="text-xs text-muted-foreground">
                        <span className="font-medium">Best Sowing:</span> {crop.bestSowingSeason}
                      </p>
                    </div>

                    {/* Financial Info */}
                    <div className="lg:w-72 bg-muted/50 rounded-xl p-4">
                      <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-primary" />
                        Financial Estimate (per acre)
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Expected Yield</span>
                          <span className="font-medium">{crop.estimatedYieldPerAcre}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Price/Quintal</span>
                          <span className="font-medium">{formatCurrency(crop.pricePerQuintal)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Est. Cost</span>
                          <span className="font-medium text-destructive">{formatCurrency(crop.estimatedCostPerAcre)}</span>
                        </div>
                        <div className="border-t pt-2 flex justify-between">
                          <span className="font-medium">Est. Profit</span>
                          <span className="font-bold text-green-600 flex items-center">
                            <IndianRupee className="w-3 h-3" />
                            {crop.profitEstimate.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                      <Button 
                        className="w-full mt-4" 
                        size="sm"
                        onClick={() => {
                          setSelectedCrop(crop.name);
                          setShowCultivationGuide(true);
                        }}
                      >
                        Cultivation Guide
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="livestock">
            <div className="grid md:grid-cols-2 gap-4">
              {recommendations?.livestock?.map((item, index) => (
                <Card key={index} className="p-6 hover:shadow-lg transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-accent rounded-xl flex items-center justify-center flex-shrink-0">
                      <span className="text-2xl">
                        {item.type === 'bird' ? '🐔' : item.type === 'aquaculture' ? '🐟' : '🐄'}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-primary">{item.name}</h3>
                        <Badge variant={item.suitability === 'High' ? 'default' : item.suitability === 'Medium' ? 'secondary' : 'outline'}>
                          {item.suitability} Suitability
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-4">{item.reasoning}</p>
                      
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="bg-muted/50 rounded-lg p-3">
                          <p className="text-xs text-muted-foreground">Initial Investment</p>
                          <p className="font-semibold">{formatCurrency(item.initialInvestment)}</p>
                        </div>
                        <div className="bg-green-50 dark:bg-green-950/30 rounded-lg p-3">
                          <p className="text-xs text-muted-foreground">Monthly Profit</p>
                          <p className="font-semibold text-green-600">{formatCurrency(item.monthlyProfit)}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* Cultivation Guide Dialog */}
        {selectedCrop && (
          <CropCultivationGuide
            open={showCultivationGuide}
            onOpenChange={setShowCultivationGuide}
            cropName={selectedCrop}
            soilType={weatherSoilData?.soil?.type}
            hasBorewell={farmerData?.has_borewell}
          />
        )}
      </main>
    </div>
  );
};

export default Crops;
