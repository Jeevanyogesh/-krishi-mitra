import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Plus, Search, MapPin, Phone, Package, IndianRupee, Trash2, Map, Eye } from "lucide-react";
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

const categories = [
  { value: 'crops', label: 'Crops' },
  { value: 'vegetables', label: 'Vegetables' },
  { value: 'fruits', label: 'Fruits' },
  { value: 'grains', label: 'Grains' },
  { value: 'livestock', label: 'Livestock' },
  { value: 'poultry', label: 'Poultry' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'other', label: 'Other' },
];

const units = ['kg', 'quintal', 'ton', 'piece', 'dozen', 'liter'];

export default function Marketplace() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [mapboxToken, setMapboxToken] = useState(() => localStorage.getItem('mapbox_token') || '');
  const [showMap, setShowMap] = useState(false);
  const [selectedListing, setSelectedListing] = useState<any>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    quantity: '',
    unit: 'kg',
    price_per_unit: '',
    location_address: '',
    contact_phone: '',
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

  const { data: listings, isLoading } = useQuery({
    queryKey: ['marketplace-listings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('marketplace_listings')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  const createListing = useMutation({
    mutationFn: async (data: typeof formData) => {
      if (!user) throw new Error('Not authenticated');
      
      const { error } = await supabase
        .from('marketplace_listings')
        .insert({
          user_id: user.id,
          title: data.title,
          description: data.description || null,
          category: data.category,
          quantity: parseFloat(data.quantity),
          unit: data.unit,
          price_per_unit: parseFloat(data.price_per_unit),
          location_address: data.location_address || null,
          contact_phone: data.contact_phone || null,
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketplace-listings'] });
      setIsDialogOpen(false);
      setFormData({
        title: '',
        description: '',
        category: '',
        quantity: '',
        unit: 'kg',
        price_per_unit: '',
        location_address: '',
        contact_phone: '',
      });
      toast.success('Listing created successfully!');
    },
    onError: (error) => {
      toast.error('Failed to create listing: ' + error.message);
    },
  });

  const deleteListing = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('marketplace_listings')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketplace-listings'] });
      toast.success('Listing deleted');
    },
    onError: (error) => {
      toast.error('Failed to delete: ' + error.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.category || !formData.quantity || !formData.price_per_unit) {
      toast.error('Please fill in all required fields');
      return;
    }
    createListing.mutate(formData);
  };

  const saveMapboxToken = () => {
    localStorage.setItem('mapbox_token', mapboxToken);
    toast.success('Mapbox token saved');
  };

  const filteredListings = listings?.filter(listing => {
    const matchesSearch = listing.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      listing.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || listing.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Initialize map when showing map view
  useEffect(() => {
    if (!showMap || !mapContainer.current || !mapboxToken) return;

    mapboxgl.accessToken = mapboxToken;
    
    try {
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/streets-v12',
        center: [78.9629, 20.5937], // India center
        zoom: 4,
      });

      map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

      // Add markers for listings with coordinates
      filteredListings?.forEach(listing => {
        if (listing.location_lat && listing.location_lng) {
          const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
            <div class="p-2">
              <h3 class="font-semibold">${listing.title}</h3>
              <p class="text-sm">₹${listing.price_per_unit}/${listing.unit}</p>
              <p class="text-xs text-gray-500">${listing.location_address || 'No address'}</p>
            </div>
          `);

          new mapboxgl.Marker({ color: '#16a34a' })
            .setLngLat([listing.location_lng, listing.location_lat])
            .setPopup(popup)
            .addTo(map.current!);
        }
      });
    } catch (error) {
      console.error('Map initialization error:', error);
      toast.error('Invalid Mapbox token');
    }

    return () => {
      map.current?.remove();
    };
  }, [showMap, mapboxToken, filteredListings]);

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      crops: 'bg-green-500/20 text-green-700',
      vegetables: 'bg-emerald-500/20 text-emerald-700',
      fruits: 'bg-orange-500/20 text-orange-700',
      grains: 'bg-amber-500/20 text-amber-700',
      livestock: 'bg-red-500/20 text-red-700',
      poultry: 'bg-pink-500/20 text-pink-700',
      dairy: 'bg-blue-500/20 text-blue-700',
      other: 'bg-gray-500/20 text-gray-700',
    };
    return colors[category] || colors.other;
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="container mx-auto px-4 py-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Marketplace</h1>
            <p className="text-muted-foreground">Buy and sell crops, livestock, and farm products</p>
          </div>
          
          {user && (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Listing
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Listing</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g., Fresh Tomatoes"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Category *</Label>
                    <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map(cat => (
                          <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity *</Label>
                      <Input
                        id="quantity"
                        type="number"
                        value={formData.quantity}
                        onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                        placeholder="100"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="unit">Unit</Label>
                      <Select value={formData.unit} onValueChange={(v) => setFormData({ ...formData, unit: v })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {units.map(u => (
                            <SelectItem key={u} value={u}>{u}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="price">Price per Unit (₹) *</Label>
                    <Input
                      id="price"
                      type="number"
                      value={formData.price_per_unit}
                      onChange={(e) => setFormData({ ...formData, price_per_unit: e.target.value })}
                      placeholder="50"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Describe your product..."
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      value={formData.location_address}
                      onChange={(e) => setFormData({ ...formData, location_address: e.target.value })}
                      placeholder="Village, District, State"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Contact Phone</Label>
                    <Input
                      id="phone"
                      value={formData.contact_phone}
                      onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                      placeholder="+91 9876543210"
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={createListing.isPending}>
                    {createListing.isPending ? 'Creating...' : 'Create Listing'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search listings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-full md:w-48">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map(cat => (
                <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant={showMap ? "default" : "outline"}
            onClick={() => setShowMap(!showMap)}
            className="shrink-0"
          >
            <Map className="w-4 h-4 mr-2" />
            {showMap ? 'Hide Map' : 'Show Map'}
          </Button>
        </div>

        {/* Mapbox Token Input */}
        {showMap && !mapboxToken && (
          <Card className="border-amber-500/50 bg-amber-500/10">
            <CardContent className="pt-4">
              <p className="text-sm text-amber-700 mb-3">
                Enter your Mapbox public token to view the map. Get one at{' '}
                <a href="https://mapbox.com" target="_blank" rel="noopener noreferrer" className="underline">
                  mapbox.com
                </a>
              </p>
              <div className="flex gap-2">
                <Input
                  placeholder="pk.eyJ1..."
                  value={mapboxToken}
                  onChange={(e) => setMapboxToken(e.target.value)}
                  className="flex-1"
                />
                <Button onClick={saveMapboxToken}>Save</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Map View */}
        {showMap && mapboxToken && (
          <Card className="overflow-hidden">
            <div ref={mapContainer} className="h-[400px] w-full" />
          </Card>
        )}

        {/* Listings Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 bg-muted rounded w-3/4 mb-4" />
                  <div className="h-3 bg-muted rounded w-1/2 mb-2" />
                  <div className="h-3 bg-muted rounded w-2/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredListings?.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No listings found</h3>
              <p className="text-muted-foreground">
                {user ? 'Be the first to create a listing!' : 'Login to create your first listing'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredListings?.map(listing => (
              <Card key={listing.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{listing.title}</CardTitle>
                      <Badge className={getCategoryColor(listing.category)}>
                        {categories.find(c => c.value === listing.category)?.label}
                      </Badge>
                    </div>
                    {user?.id === listing.user_id && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => deleteListing.mutate(listing.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {listing.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {listing.description}
                    </p>
                  )}
                  
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1">
                      <Package className="w-4 h-4 text-muted-foreground" />
                      <span>{listing.quantity} {listing.unit}</span>
                    </div>
                    <div className="flex items-center gap-1 text-primary font-semibold">
                      <IndianRupee className="w-4 h-4" />
                      <span>{listing.price_per_unit}/{listing.unit}</span>
                    </div>
                  </div>

                  {listing.location_address && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="w-4 h-4 shrink-0" />
                      <span className="truncate">{listing.location_address}</span>
                    </div>
                  )}

                  {listing.contact_phone && (
                    <div className="flex items-center gap-1 text-sm">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                      <a href={`tel:${listing.contact_phone}`} className="text-primary hover:underline">
                        {listing.contact_phone}
                      </a>
                    </div>
                  )}

                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="w-full mt-2">
                        <Eye className="w-4 h-4 mr-2" />
                        View Details
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>{listing.title}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <Badge className={getCategoryColor(listing.category)}>
                          {categories.find(c => c.value === listing.category)?.label}
                        </Badge>
                        
                        {listing.description && (
                          <p className="text-muted-foreground">{listing.description}</p>
                        )}

                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">Quantity:</span>
                            <p className="font-medium">{listing.quantity} {listing.unit}</p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Price:</span>
                            <p className="font-medium text-primary">₹{listing.price_per_unit}/{listing.unit}</p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Total Value:</span>
                            <p className="font-medium">₹{(listing.quantity * listing.price_per_unit).toLocaleString()}</p>
                          </div>
                        </div>

                        {listing.location_address && (
                          <div>
                            <span className="text-sm text-muted-foreground">Location:</span>
                            <p className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {listing.location_address}
                            </p>
                          </div>
                        )}

                        {listing.contact_phone && (
                          <Button asChild className="w-full">
                            <a href={`tel:${listing.contact_phone}`}>
                              <Phone className="w-4 h-4 mr-2" />
                              Call Seller: {listing.contact_phone}
                            </a>
                          </Button>
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
