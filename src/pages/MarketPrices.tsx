import { useState, useEffect } from 'react';
import { Navigation } from '@/components/Navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  TrendingUp, TrendingDown, Minus, Loader2, RefreshCw, Search,
  IndianRupee, BarChart3, ArrowUpRight, ArrowDownRight, Brain,
  Calendar, Package, ShoppingCart
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';

interface CropPrice {
  name: string;
  basePrice: number;
  unit: string;
  trend: string;
  currentPrice: number;
  priceChange: number;
  priceHistory: { date: string; price: number; formattedDate: string }[];
  demand: string;
  supply: string;
}

interface PricePrediction {
  predictedPrice: number;
  confidence: string;
  trend: string;
  bestSellMonth: string;
  analysis: string;
  factors: string[];
}

const MarketPrices = () => {
  const [loading, setLoading] = useState(true);
  const [crops, setCrops] = useState<CropPrice[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCrop, setSelectedCrop] = useState<CropPrice | null>(null);
  const [prediction, setPrediction] = useState<PricePrediction | null>(null);
  const [predictLoading, setPredictLoading] = useState(false);
  const [chartDialogOpen, setChartDialogOpen] = useState(false);

  useEffect(() => {
    fetchMarketPrices();
  }, []);

  const fetchMarketPrices = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('market-prices', {
        body: { action: 'list' }
      });

      if (error) throw error;
      setCrops(data.crops);
    } catch (err: any) {
      console.error('Error fetching prices:', err);
      toast.error('Failed to load market prices');
    } finally {
      setLoading(false);
    }
  };

  const getPricePrediction = async (crop: CropPrice) => {
    setSelectedCrop(crop);
    setChartDialogOpen(true);
    setPredictLoading(true);
    setPrediction(null);

    try {
      const { data, error } = await supabase.functions.invoke('market-prices', {
        body: { action: 'predict', crop }
      });

      if (error) throw error;
      setPrediction(data);
    } catch (err: any) {
      console.error('Error getting prediction:', err);
      toast.error('Failed to get AI prediction');
    } finally {
      setPredictLoading(false);
    }
  };

  const getTrendIcon = (change: number) => {
    if (change > 0) return <TrendingUp className="w-4 h-4 text-green-600" />;
    if (change < 0) return <TrendingDown className="w-4 h-4 text-red-600" />;
    return <Minus className="w-4 h-4 text-muted-foreground" />;
  };

  const getTrendColor = (change: number) => {
    if (change > 0) return 'text-green-600';
    if (change < 0) return 'text-red-600';
    return 'text-muted-foreground';
  };

  const getDemandBadge = (demand: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      'Very High': 'default',
      'High': 'default',
      'Medium': 'secondary',
      'Low': 'outline'
    };
    return variants[demand] || 'secondary';
  };

  const filteredCrops = crops.filter(crop =>
    crop.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
            <p className="text-muted-foreground">Loading market prices...</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-warm">
      <Navigation />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-primary mb-2">
              Daily Market Prices
            </h1>
            <p className="text-muted-foreground">
              Live commodity prices with AI-powered predictions
            </p>
          </div>
          <div className="flex gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search crops..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 w-64"
              />
            </div>
            <Button onClick={fetchMarketPrices} variant="outline" size="icon">
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="p-4 bg-green-50 dark:bg-green-950/30 border-green-200">
            <div className="flex items-center gap-3">
              <ArrowUpRight className="w-8 h-8 text-green-600" />
              <div>
                <p className="text-xs text-muted-foreground">Rising</p>
                <p className="text-2xl font-bold text-green-600">
                  {crops.filter(c => c.priceChange > 0).length}
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-4 bg-red-50 dark:bg-red-950/30 border-red-200">
            <div className="flex items-center gap-3">
              <ArrowDownRight className="w-8 h-8 text-red-600" />
              <div>
                <p className="text-xs text-muted-foreground">Falling</p>
                <p className="text-2xl font-bold text-red-600">
                  {crops.filter(c => c.priceChange < 0).length}
                </p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Package className="w-8 h-8 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Commodities</p>
                <p className="text-2xl font-bold">{crops.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <Calendar className="w-8 h-8 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Updated</p>
                <p className="text-sm font-semibold">
                  {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Price Cards Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCrops.map((crop, index) => (
            <Card key={index} className="p-5 hover:shadow-lg transition-all cursor-pointer group" onClick={() => getPricePrediction(crop)}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-primary group-hover:text-primary/80">{crop.name}</h3>
                  <p className="text-xs text-muted-foreground">per {crop.unit}</p>
                </div>
                <div className={`flex items-center gap-1 ${getTrendColor(crop.priceChange)}`}>
                  {getTrendIcon(crop.priceChange)}
                  <span className="text-sm font-medium">{crop.priceChange > 0 ? '+' : ''}{crop.priceChange}%</span>
                </div>
              </div>

              <div className="flex items-end justify-between mb-4">
                <div>
                  <p className="text-3xl font-bold flex items-center">
                    <IndianRupee className="w-6 h-6" />
                    {crop.currentPrice.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="h-16 w-24">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={crop.priceHistory.slice(-7)}>
                      <defs>
                        <linearGradient id={`gradient-${index}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={crop.priceChange >= 0 ? "#22c55e" : "#ef4444"} stopOpacity={0.3}/>
                          <stop offset="95%" stopColor={crop.priceChange >= 0 ? "#22c55e" : "#ef4444"} stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <Area 
                        type="monotone" 
                        dataKey="price" 
                        stroke={crop.priceChange >= 0 ? "#22c55e" : "#ef4444"}
                        fill={`url(#gradient-${index})`}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  <Badge variant={getDemandBadge(crop.demand)} className="text-xs">
                    <ShoppingCart className="w-3 h-3 mr-1" />
                    {crop.demand}
                  </Badge>
                </div>
                <Button variant="ghost" size="sm" className="text-xs">
                  <Brain className="w-3 h-3 mr-1" />
                  AI Predict
                </Button>
              </div>
            </Card>
          ))}
        </div>

        {/* Price Chart Dialog */}
        <Dialog open={chartDialogOpen} onOpenChange={setChartDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" />
                {selectedCrop?.name} - 30 Day Price Trend
              </DialogTitle>
            </DialogHeader>

            {selectedCrop && (
              <div className="space-y-6">
                {/* Price Chart */}
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={selectedCrop.priceHistory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="formattedDate" 
                        tick={{ fontSize: 12 }}
                        stroke="hsl(var(--muted-foreground))"
                      />
                      <YAxis 
                        tick={{ fontSize: 12 }}
                        stroke="hsl(var(--muted-foreground))"
                        tickFormatter={(value) => `₹${value}`}
                      />
                      <Tooltip 
                        formatter={(value: number) => [formatCurrency(value), 'Price']}
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--card))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="price" 
                        stroke="hsl(var(--primary))"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Current Stats */}
                <div className="grid grid-cols-3 gap-4">
                  <Card className="p-4 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Current Price</p>
                    <p className="text-xl font-bold">{formatCurrency(selectedCrop.currentPrice)}</p>
                  </Card>
                  <Card className="p-4 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Demand</p>
                    <Badge variant={getDemandBadge(selectedCrop.demand)}>{selectedCrop.demand}</Badge>
                  </Card>
                  <Card className="p-4 text-center">
                    <p className="text-xs text-muted-foreground mb-1">Supply</p>
                    <p className="font-semibold">{selectedCrop.supply}</p>
                  </Card>
                </div>

                {/* AI Prediction */}
                <Card className="p-5 bg-primary/5 border-primary/20">
                  <div className="flex items-center gap-2 mb-4">
                    <Brain className="w-5 h-5 text-primary" />
                    <h4 className="font-semibold">AI Price Prediction</h4>
                  </div>

                  {predictLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      <span className="ml-2 text-muted-foreground">Analyzing market trends...</span>
                    </div>
                  ) : prediction ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-background rounded-lg p-3">
                          <p className="text-xs text-muted-foreground">Predicted Price</p>
                          <p className="text-lg font-bold text-primary">{formatCurrency(prediction.predictedPrice)}</p>
                        </div>
                        <div className="bg-background rounded-lg p-3">
                          <p className="text-xs text-muted-foreground">Confidence</p>
                          <Badge variant={prediction.confidence === 'High' ? 'default' : 'secondary'}>
                            {prediction.confidence}
                          </Badge>
                        </div>
                        <div className="bg-background rounded-lg p-3">
                          <p className="text-xs text-muted-foreground">Trend</p>
                          <p className={`font-semibold ${prediction.trend === 'Bullish' ? 'text-green-600' : prediction.trend === 'Bearish' ? 'text-red-600' : ''}`}>
                            {prediction.trend}
                          </p>
                        </div>
                        <div className="bg-background rounded-lg p-3">
                          <p className="text-xs text-muted-foreground">Best Time to Sell</p>
                          <p className="font-semibold">{prediction.bestSellMonth}</p>
                        </div>
                      </div>

                      <div className="bg-background rounded-lg p-4">
                        <p className="text-sm font-medium mb-2">Analysis</p>
                        <p className="text-sm text-muted-foreground">{prediction.analysis}</p>
                      </div>

                      <div>
                        <p className="text-sm font-medium mb-2">Key Factors</p>
                        <div className="flex flex-wrap gap-2">
                          {prediction.factors.map((factor, i) => (
                            <Badge key={i} variant="outline">{factor}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">Click to generate AI prediction</p>
                  )}
                </Card>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default MarketPrices;
