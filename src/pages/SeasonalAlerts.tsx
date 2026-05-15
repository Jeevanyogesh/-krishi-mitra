import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { 
  AlertTriangle, 
  Cloud, 
  Leaf, 
  Bug, 
  Droplets, 
  Calendar as CalendarIcon, 
  Bell, 
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle,
  Clock,
  ThermometerSun,
  Sprout,
  TrendingUp,
  Phone,
  Shield,
  Loader2
} from "lucide-react";

interface SeasonalData {
  currentSeason: { name: string; description: string };
  weatherAlerts: Array<{
    title: string;
    severity: string;
    description: string;
    duration: string;
    precautions: string[];
    preventiveMeasures: string[];
  }>;
  plantingGuide: Array<{
    crop: string;
    bestTime: string;
    soilPreparation: string;
    seedRate: string;
    spacing: string;
    waterRequirement: string;
  }>;
  diseaseRisks: Array<{
    disease: string;
    affectedCrops: string[];
    symptoms: string;
    riskLevel: string;
    preventiveMeasures: string[];
    treatment: string;
  }>;
  pestAlerts: Array<{
    pest: string;
    affectedCrops: string[];
    signs: string;
    preventiveMeasures: string[];
    organicControl: string;
    chemicalControl: string;
  }>;
  irrigationTips: {
    frequency: string;
    bestTime: string;
    waterConservation: string[];
    droughtMeasures: string[];
  };
  fertilizerSchedule: Array<{
    stage: string;
    fertilizer: string;
    quantity: string;
    applicationMethod: string;
  }>;
  harvestingTips: Array<{
    crop: string;
    signs: string;
    bestTime: string;
    storageGuide: string;
  }>;
  marketInsights: {
    demandForecast: string;
    priceTrend: string;
    bestSellTime: string;
  };
  emergencyContacts: {
    agriculturalHelpline: string;
    weatherAlertService: string;
  };
}

interface Reminder {
  id: string;
  title: string;
  description: string | null;
  reminder_date: string;
  reminder_time: string | null;
  is_recurring: boolean;
  is_completed: boolean;
}

export default function SeasonalAlerts() {
  const [loading, setLoading] = useState(false);
  const [seasonalData, setSeasonalData] = useState<SeasonalData | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [newReminder, setNewReminder] = useState({ title: "", description: "", date: "", time: "" });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [location, setLocation] = useState("");
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }
    setUser(user);
    loadProfile(user.id);
    loadReminders(user.id);
    fetchSeasonalAlerts();
  };

  const loadProfile = async (userId: string) => {
    const { data } = await supabase
      .from("farmer_profiles")
      .select("location_address")
      .eq("user_id", userId)
      .single();
    
    if (data?.location_address) {
      setLocation(data.location_address);
    }
  };

  const loadReminders = async (userId: string) => {
    const { data, error } = await supabase
      .from("farmer_reminders")
      .select("*")
      .eq("user_id", userId)
      .order("reminder_date", { ascending: true });

    if (error) {
      console.error("Error loading reminders:", error);
      return;
    }
    setReminders(data || []);
  };

  const fetchSeasonalAlerts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("seasonal-alerts", {
        body: { 
          location: location || "India",
          month: new Date().toLocaleString('default', { month: 'long' }),
          crops: ["rice", "wheat", "vegetables", "pulses"]
        }
      });

      if (error) throw error;
      if (data?.alerts) {
        setSeasonalData(data.alerts);
        toast({ title: "Alerts Updated", description: "Seasonal alerts have been refreshed." });
      }
    } catch (error: any) {
      console.error("Error fetching alerts:", error);
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const addReminder = async () => {
    if (!newReminder.title || !newReminder.date || !user) return;

    const { error } = await supabase
      .from("farmer_reminders")
      .insert({
        user_id: user.id,
        title: newReminder.title,
        description: newReminder.description || null,
        reminder_date: newReminder.date,
        reminder_time: newReminder.time || null,
        is_recurring: false,
        is_completed: false
      });

    if (error) {
      toast({ title: "Error", description: "Failed to add reminder", variant: "destructive" });
      return;
    }

    toast({ title: "Reminder Added", description: "Your reminder has been saved." });
    setNewReminder({ title: "", description: "", date: "", time: "" });
    setDialogOpen(false);
    loadReminders(user.id);
  };

  const toggleReminder = async (id: string, completed: boolean) => {
    const { error } = await supabase
      .from("farmer_reminders")
      .update({ is_completed: !completed })
      .eq("id", id);

    if (!error && user) {
      loadReminders(user.id);
    }
  };

  const deleteReminder = async (id: string) => {
    const { error } = await supabase
      .from("farmer_reminders")
      .delete()
      .eq("id", id);

    if (!error && user) {
      loadReminders(user.id);
      toast({ title: "Deleted", description: "Reminder removed." });
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case "critical": return "bg-destructive text-destructive-foreground";
      case "warning": return "bg-yellow-500 text-white";
      default: return "bg-primary text-primary-foreground";
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk.toLowerCase()) {
      case "high": return "text-destructive";
      case "medium": return "text-yellow-600";
      default: return "text-green-600";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <Navigation />
      
      <main className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Seasonal Alerts & Reminders</h1>
            <p className="text-muted-foreground mt-1">
              Stay informed about weather, planting seasons, and farming activities
            </p>
          </div>
          <Button onClick={fetchSeasonalAlerts} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Refresh Alerts
          </Button>
        </div>

        {/* Current Season Banner */}
        {seasonalData?.currentSeason && (
          <Card className="mb-6 bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                <Sprout className="h-8 w-8 text-primary" />
                <div>
                  <h2 className="text-xl font-semibold text-foreground">{seasonalData.currentSeason.name}</h2>
                  <p className="text-muted-foreground">{seasonalData.currentSeason.description}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="weather" className="space-y-6">
          <TabsList className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-9 gap-1 h-auto p-1">
            <TabsTrigger value="weather" className="text-xs"><Cloud className="h-3 w-3 mr-1" />Weather</TabsTrigger>
            <TabsTrigger value="planting" className="text-xs"><Leaf className="h-3 w-3 mr-1" />Planting</TabsTrigger>
            <TabsTrigger value="diseases" className="text-xs"><AlertTriangle className="h-3 w-3 mr-1" />Diseases</TabsTrigger>
            <TabsTrigger value="pests" className="text-xs"><Bug className="h-3 w-3 mr-1" />Pests</TabsTrigger>
            <TabsTrigger value="irrigation" className="text-xs"><Droplets className="h-3 w-3 mr-1" />Irrigation</TabsTrigger>
            <TabsTrigger value="fertilizer" className="text-xs"><Sprout className="h-3 w-3 mr-1" />Fertilizer</TabsTrigger>
            <TabsTrigger value="harvest" className="text-xs"><CheckCircle className="h-3 w-3 mr-1" />Harvest</TabsTrigger>
            <TabsTrigger value="market" className="text-xs"><TrendingUp className="h-3 w-3 mr-1" />Market</TabsTrigger>
            <TabsTrigger value="reminders" className="text-xs"><Bell className="h-3 w-3 mr-1" />Reminders</TabsTrigger>
          </TabsList>

          {/* Weather Alerts */}
          <TabsContent value="weather" className="space-y-4">
            <div className="grid gap-4">
              {loading ? (
                <Card><CardContent className="py-8 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" /></CardContent></Card>
              ) : seasonalData?.weatherAlerts?.map((alert, idx) => (
                <Card key={idx} className="border-l-4" style={{ borderLeftColor: alert.severity === 'critical' ? 'hsl(var(--destructive))' : alert.severity === 'warning' ? '#eab308' : 'hsl(var(--primary))' }}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <ThermometerSun className="h-5 w-5" />
                        {alert.title}
                      </CardTitle>
                      <Badge className={getSeverityColor(alert.severity)}>{alert.severity}</Badge>
                    </div>
                    <CardDescription>{alert.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm"><Clock className="h-4 w-4 inline mr-1" />Duration: {alert.duration}</p>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-medium text-sm mb-2 flex items-center gap-1"><Shield className="h-4 w-4" />Precautions</h4>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          {alert.precautions?.map((p, i) => <li key={i}>• {p}</li>)}
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-medium text-sm mb-2">Preventive Measures</h4>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          {alert.preventiveMeasures?.map((m, i) => <li key={i}>• {m}</li>)}
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Planting Guide */}
          <TabsContent value="planting" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              {seasonalData?.plantingGuide?.map((crop, idx) => (
                <Card key={idx}>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Leaf className="h-5 w-5 text-primary" />
                      {crop.crop}
                    </CardTitle>
                    <CardDescription>Best Time: {crop.bestTime}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p><strong>Soil Preparation:</strong> {crop.soilPreparation}</p>
                    <p><strong>Seed Rate:</strong> {crop.seedRate}</p>
                    <p><strong>Spacing:</strong> {crop.spacing}</p>
                    <p><strong>Water Requirement:</strong> {crop.waterRequirement}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Disease Risks */}
          <TabsContent value="diseases" className="space-y-4">
            <div className="grid gap-4">
              {seasonalData?.diseaseRisks?.map((disease, idx) => (
                <Card key={idx}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{disease.disease}</CardTitle>
                      <Badge variant="outline" className={getRiskColor(disease.riskLevel)}>
                        {disease.riskLevel} Risk
                      </Badge>
                    </div>
                    <CardDescription>Affects: {disease.affectedCrops?.join(", ")}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-medium text-sm mb-1">Symptoms</h4>
                      <p className="text-sm text-muted-foreground">{disease.symptoms}</p>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-medium text-sm mb-2">Preventive Measures</h4>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          {disease.preventiveMeasures?.map((m, i) => <li key={i}>• {m}</li>)}
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-medium text-sm mb-1">Treatment</h4>
                        <p className="text-sm text-muted-foreground">{disease.treatment}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Pest Alerts */}
          <TabsContent value="pests" className="space-y-4">
            <div className="grid gap-4">
              {seasonalData?.pestAlerts?.map((pest, idx) => (
                <Card key={idx}>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Bug className="h-5 w-5 text-orange-500" />
                      {pest.pest}
                    </CardTitle>
                    <CardDescription>Affects: {pest.affectedCrops?.join(", ")}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-medium text-sm mb-1">Signs of Infestation</h4>
                      <p className="text-sm text-muted-foreground">{pest.signs}</p>
                    </div>
                    <div className="grid md:grid-cols-3 gap-4">
                      <div>
                        <h4 className="font-medium text-sm mb-2">Prevention</h4>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          {pest.preventiveMeasures?.map((m, i) => <li key={i}>• {m}</li>)}
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-medium text-sm mb-1">Organic Control</h4>
                        <p className="text-sm text-muted-foreground">{pest.organicControl}</p>
                      </div>
                      <div>
                        <h4 className="font-medium text-sm mb-1">Chemical Control</h4>
                        <p className="text-sm text-muted-foreground">{pest.chemicalControl}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Irrigation Tips */}
          <TabsContent value="irrigation" className="space-y-4">
            {seasonalData?.irrigationTips && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Droplets className="h-5 w-5 text-blue-500" />
                    Irrigation Guidelines
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium mb-1">Frequency</h4>
                      <p className="text-muted-foreground">{seasonalData.irrigationTips.frequency}</p>
                    </div>
                    <div>
                      <h4 className="font-medium mb-1">Best Time</h4>
                      <p className="text-muted-foreground">{seasonalData.irrigationTips.bestTime}</p>
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium mb-2">Water Conservation Tips</h4>
                      <ul className="text-muted-foreground space-y-1">
                        {seasonalData.irrigationTips.waterConservation?.map((tip, i) => <li key={i}>• {tip}</li>)}
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-medium mb-2">Drought Measures</h4>
                      <ul className="text-muted-foreground space-y-1">
                        {seasonalData.irrigationTips.droughtMeasures?.map((m, i) => <li key={i}>• {m}</li>)}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Fertilizer Schedule */}
          <TabsContent value="fertilizer" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              {seasonalData?.fertilizerSchedule?.map((item, idx) => (
                <Card key={idx}>
                  <CardHeader>
                    <CardTitle className="text-lg">{item.stage}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p><strong>Fertilizer:</strong> {item.fertilizer}</p>
                    <p><strong>Quantity:</strong> {item.quantity}</p>
                    <p><strong>Application:</strong> {item.applicationMethod}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Harvesting Tips */}
          <TabsContent value="harvest" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              {seasonalData?.harvestingTips?.map((item, idx) => (
                <Card key={idx}>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-500" />
                      {item.crop}
                    </CardTitle>
                    <CardDescription>Best Time: {item.bestTime}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p><strong>Signs of Readiness:</strong> {item.signs}</p>
                    <p><strong>Storage:</strong> {item.storageGuide}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Market Insights */}
          <TabsContent value="market" className="space-y-4">
            {seasonalData?.marketInsights && (
              <div className="grid md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-primary" />
                      Market Insights
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-medium mb-1">Demand Forecast</h4>
                      <p className="text-muted-foreground">{seasonalData.marketInsights.demandForecast}</p>
                    </div>
                    <div>
                      <h4 className="font-medium mb-1">Price Trend</h4>
                      <p className="text-muted-foreground">{seasonalData.marketInsights.priceTrend}</p>
                    </div>
                    <div>
                      <h4 className="font-medium mb-1">Best Sell Time</h4>
                      <p className="text-muted-foreground">{seasonalData.marketInsights.bestSellTime}</p>
                    </div>
                  </CardContent>
                </Card>
                {seasonalData?.emergencyContacts && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Phone className="h-5 w-5 text-primary" />
                        Emergency Contacts
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="font-medium mb-1">Agricultural Helpline</h4>
                        <p className="text-muted-foreground">{seasonalData.emergencyContacts.agriculturalHelpline}</p>
                      </div>
                      <div>
                        <h4 className="font-medium mb-1">Weather Alert Service</h4>
                        <p className="text-muted-foreground">{seasonalData.emergencyContacts.weatherAlertService}</p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>

          {/* Personal Reminders */}
          <TabsContent value="reminders" className="space-y-4">
            <div className="grid md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold">Your Reminders</h3>
                  <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm"><Plus className="h-4 w-4 mr-1" />Add Reminder</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New Reminder</DialogTitle>
                        <DialogDescription>Set a reminder for farming activities</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label>Title</Label>
                          <Input 
                            placeholder="e.g., Apply fertilizer to paddy field"
                            value={newReminder.title}
                            onChange={(e) => setNewReminder({ ...newReminder, title: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label>Description (optional)</Label>
                          <Textarea 
                            placeholder="Additional details..."
                            value={newReminder.description}
                            onChange={(e) => setNewReminder({ ...newReminder, description: e.target.value })}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Date</Label>
                            <Input 
                              type="date"
                              value={newReminder.date}
                              onChange={(e) => setNewReminder({ ...newReminder, date: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>Time (optional)</Label>
                            <Input 
                              type="time"
                              value={newReminder.time}
                              onChange={(e) => setNewReminder({ ...newReminder, time: e.target.value })}
                            />
                          </div>
                        </div>
                        <Button onClick={addReminder} className="w-full">Save Reminder</Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>

                {reminders.length === 0 ? (
                  <Card>
                    <CardContent className="py-8 text-center text-muted-foreground">
                      <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No reminders yet. Add your first farming reminder!</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-2">
                    {reminders.map((reminder) => (
                      <Card key={reminder.id} className={reminder.is_completed ? "opacity-60" : ""}>
                        <CardContent className="py-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Checkbox 
                                checked={reminder.is_completed}
                                onCheckedChange={() => toggleReminder(reminder.id, reminder.is_completed)}
                              />
                              <div>
                                <p className={`font-medium ${reminder.is_completed ? "line-through" : ""}`}>
                                  {reminder.title}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {new Date(reminder.reminder_date).toLocaleDateString()}
                                  {reminder.reminder_time && ` at ${reminder.reminder_time}`}
                                </p>
                                {reminder.description && (
                                  <p className="text-sm text-muted-foreground mt-1">{reminder.description}</p>
                                )}
                              </div>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => deleteReminder(reminder.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <CalendarIcon className="h-4 w-4" />
                      Calendar
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      className="rounded-md"
                    />
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
