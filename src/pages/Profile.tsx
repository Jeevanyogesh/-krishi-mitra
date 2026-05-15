import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, MapPin, Tractor, BarChart3, Save, Loader2, TrendingUp, Package, DollarSign } from "lucide-react";
import { toast } from "sonner";
import type { User as SupabaseUser } from "@supabase/supabase-js";

interface FarmerProfile {
  id: string;
  user_id: string;
  full_name: string;
  age: number | null;
  phone: string | null;
  acres: number | null;
  has_borewell: boolean | null;
  location_address: string | null;
  location_lat: number | null;
  location_lng: number | null;
  created_at: string | null;
  updated_at: string | null;
}

interface FarmStats {
  totalExpenses: number;
  totalListings: number;
  activeListings: number;
  expensesByCategory: { category: string; total: number }[];
  memberSince: string;
}

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<FarmerProfile | null>(null);
  const [stats, setStats] = useState<FarmStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form state
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("");
  const [phone, setPhone] = useState("");
  const [acres, setAcres] = useState("");
  const [hasBorewell, setHasBorewell] = useState(false);
  const [locationAddress, setLocationAddress] = useState("");

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate("/auth");
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate("/auth");
      } else {
        loadProfileAndStats(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const loadProfileAndStats = async (userId: string) => {
    setLoading(true);
    try {
      // Load profile
      const { data: profileData, error: profileError } = await supabase
        .from("farmer_profiles")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (profileError && profileError.code !== "PGRST116") {
        throw profileError;
      }

      if (profileData) {
        setProfile(profileData);
        setFullName(profileData.full_name || "");
        setAge(profileData.age?.toString() || "");
        setPhone(profileData.phone || "");
        setAcres(profileData.acres?.toString() || "");
        setHasBorewell(profileData.has_borewell || false);
        setLocationAddress(profileData.location_address || "");
      }

      // Load stats
      const [expensesResult, listingsResult] = await Promise.all([
        supabase.from("expenses").select("amount, category").eq("user_id", userId),
        supabase.from("marketplace_listings").select("is_active").eq("user_id", userId),
      ]);

      const totalExpenses = expensesResult.data?.reduce((sum, e) => sum + Number(e.amount), 0) || 0;
      
      const expensesByCategory: { [key: string]: number } = {};
      expensesResult.data?.forEach((e) => {
        expensesByCategory[e.category] = (expensesByCategory[e.category] || 0) + Number(e.amount);
      });

      const totalListings = listingsResult.data?.length || 0;
      const activeListings = listingsResult.data?.filter((l) => l.is_active).length || 0;

      setStats({
        totalExpenses,
        totalListings,
        activeListings,
        expensesByCategory: Object.entries(expensesByCategory).map(([category, total]) => ({
          category,
          total,
        })),
        memberSince: profileData?.created_at
          ? new Date(profileData.created_at).toLocaleDateString()
          : "N/A",
      });
    } catch (error: any) {
      toast.error("Failed to load profile: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const updates = {
        user_id: user.id,
        full_name: fullName,
        age: age ? parseInt(age) : null,
        phone: phone || null,
        acres: acres ? parseFloat(acres) : null,
        has_borewell: hasBorewell,
        location_address: locationAddress || null,
        updated_at: new Date().toISOString(),
      };

      if (profile) {
        const { error } = await supabase
          .from("farmer_profiles")
          .update(updates)
          .eq("user_id", user.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("farmer_profiles").insert(updates);
        if (error) throw error;
      }

      toast.success("Profile updated successfully!");
      loadProfileAndStats(user.id);
    } catch (error: any) {
      toast.error("Failed to save profile: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 dark:from-gray-900 dark:to-gray-800">
        <Navigation />
        <div className="flex items-center justify-center h-[calc(100vh-80px)]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 dark:from-gray-900 dark:to-gray-800">
      <Navigation />

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Farmer Profile</h1>
          <p className="text-muted-foreground mt-1">
            Manage your personal details and view farming statistics
          </p>
        </div>

        <Tabs defaultValue="personal" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:w-[400px]">
            <TabsTrigger value="personal" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Personal
            </TabsTrigger>
            <TabsTrigger value="farm" className="flex items-center gap-2">
              <Tractor className="h-4 w-4" />
              Farm Info
            </TabsTrigger>
            <TabsTrigger value="stats" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Statistics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="personal">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" />
                  Personal Details
                </CardTitle>
                <CardDescription>
                  Update your personal information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name *</Label>
                    <Input
                      id="fullName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="age">Age</Label>
                    <Input
                      id="age"
                      type="number"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="Enter your age"
                      min="18"
                      max="120"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Enter your phone number"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      value={user?.email || ""}
                      disabled
                      className="bg-muted"
                    />
                  </div>
                </div>
                <Button onClick={handleSaveProfile} disabled={saving || !fullName}>
                  {saving ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Changes
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="farm">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Tractor className="h-5 w-5 text-primary" />
                  Farm Information
                </CardTitle>
                <CardDescription>
                  Update your land and farm details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="acres">Total Land (Acres)</Label>
                    <Input
                      id="acres"
                      type="number"
                      value={acres}
                      onChange={(e) => setAcres(e.target.value)}
                      placeholder="Enter total acres"
                      min="0"
                      step="0.1"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="borewell">Private Borewell</Label>
                    <div className="flex items-center space-x-2 pt-2">
                      <Switch
                        id="borewell"
                        checked={hasBorewell}
                        onCheckedChange={setHasBorewell}
                      />
                      <Label htmlFor="borewell" className="text-sm text-muted-foreground">
                        {hasBorewell ? "Available" : "Not Available"}
                      </Label>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location" className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Farm Location Address
                  </Label>
                  <Input
                    id="location"
                    value={locationAddress}
                    onChange={(e) => setLocationAddress(e.target.value)}
                    placeholder="Enter your farm location/address"
                  />
                </div>
                <Button onClick={handleSaveProfile} disabled={saving || !fullName}>
                  {saving ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Changes
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="stats">
            <div className="grid gap-6">
              {/* Overview Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Total Expenses</p>
                        <p className="text-2xl font-bold text-foreground">
                          ₹{stats?.totalExpenses.toLocaleString() || 0}
                        </p>
                      </div>
                      <DollarSign className="h-8 w-8 text-red-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Total Listings</p>
                        <p className="text-2xl font-bold text-foreground">
                          {stats?.totalListings || 0}
                        </p>
                      </div>
                      <Package className="h-8 w-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Active Listings</p>
                        <p className="text-2xl font-bold text-foreground">
                          {stats?.activeListings || 0}
                        </p>
                      </div>
                      <TrendingUp className="h-8 w-8 text-green-500" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Member Since</p>
                        <p className="text-2xl font-bold text-foreground">
                          {stats?.memberSince || "N/A"}
                        </p>
                      </div>
                      <User className="h-8 w-8 text-purple-500" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Expenses by Category */}
              <Card>
                <CardHeader>
                  <CardTitle>Expenses by Category</CardTitle>
                  <CardDescription>Breakdown of your farming expenses</CardDescription>
                </CardHeader>
                <CardContent>
                  {stats?.expensesByCategory && stats.expensesByCategory.length > 0 ? (
                    <div className="space-y-3">
                      {stats.expensesByCategory.map((item) => (
                        <div key={item.category} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-primary" />
                            <span className="capitalize text-foreground">{item.category}</span>
                          </div>
                          <span className="font-medium text-foreground">
                            ₹{item.total.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-8">
                      No expenses recorded yet. Start tracking your expenses to see statistics.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Farm Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Farm Summary</CardTitle>
                  <CardDescription>Overview of your farm details</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 rounded-lg bg-muted">
                      <p className="text-sm text-muted-foreground">Total Land</p>
                      <p className="text-xl font-bold text-foreground">
                        {profile?.acres ? `${profile.acres} Acres` : "Not Set"}
                      </p>
                    </div>
                    <div className="p-4 rounded-lg bg-muted">
                      <p className="text-sm text-muted-foreground">Water Source</p>
                      <p className="text-xl font-bold text-foreground">
                        {profile?.has_borewell ? "Private Borewell" : "No Borewell"}
                      </p>
                    </div>
                    <div className="p-4 rounded-lg bg-muted">
                      <p className="text-sm text-muted-foreground">Location</p>
                      <p className="text-xl font-bold text-foreground truncate">
                        {profile?.location_address || "Not Set"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
