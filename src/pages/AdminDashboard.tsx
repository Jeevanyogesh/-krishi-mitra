import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { 
  Users, 
  DollarSign, 
  Bell, 
  AlertTriangle, 
  ShoppingCart, 
  Trash2, 
  Edit, 
  Send, 
  Eye,
  Shield,
  MapPin,
  Phone,
  Mail,
  Droplets,
  LandPlot,
  RefreshCw,
  Plus,
  X,
  LogOut,
  Leaf
} from 'lucide-react';
import { format } from 'date-fns';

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
}

interface Expense {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  description: string | null;
  expense_date: string;
  created_at: string;
}

interface MarketplaceListing {
  id: string;
  user_id: string;
  title: string;
  category: string;
  quantity: number;
  unit: string;
  price_per_unit: number;
  is_active: boolean | null;
  created_at: string;
}

interface SeasonalAlert {
  id: string;
  title: string;
  description: string;
  alert_type: string;
  severity: string;
  season: string;
  is_active: boolean | null;
  valid_from: string;
  valid_until: string;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  notification_type: string;
  is_public: boolean;
  target_user_id: string | null;
  is_read: boolean;
  created_at: string;
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [alerts, setAlerts] = useState<SeasonalAlert[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedFarmer, setSelectedFarmer] = useState<FarmerProfile | null>(null);
  const [showFarmerDialog, setShowFarmerDialog] = useState(false);
  const [showNotificationDialog, setShowNotificationDialog] = useState(false);
  const [showAlertDialog, setShowAlertDialog] = useState(false);
  const [editingFarmer, setEditingFarmer] = useState<FarmerProfile | null>(null);
  
  // Notification form state
  const [notificationForm, setNotificationForm] = useState({
    title: '',
    message: '',
    notification_type: 'info',
    is_public: true,
    target_user_id: ''
  });

  // Alert form state
  const [alertForm, setAlertForm] = useState({
    title: '',
    description: '',
    alert_type: 'weather',
    severity: 'info',
    season: '',
    valid_from: '',
    valid_until: ''
  });

  useEffect(() => {
    checkAdminAccess();
  }, []);

  const checkAdminAccess = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      toast.error('Please login first');
      navigate('/auth');
      return;
    }

    // Check if user has admin role
    const { data: roles, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin');

    if (error || !roles || roles.length === 0) {
      toast.error('Access denied. Admin privileges required.');
      navigate('/dashboard');
      return;
    }

    setIsAdmin(true);
    loadAllData();
  };

  const loadAllData = async () => {
    setLoading(true);
    await Promise.all([
      loadFarmers(),
      loadExpenses(),
      loadListings(),
      loadAlerts(),
      loadNotifications()
    ]);
    setLoading(false);
  };

  const loadFarmers = async () => {
    const { data, error } = await supabase
      .from('farmer_profiles')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setFarmers(data);
    if (error) console.error('Error loading farmers:', error);
  };

  const loadExpenses = async () => {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setExpenses(data);
    if (error) console.error('Error loading expenses:', error);
  };

  const loadListings = async () => {
    const { data, error } = await supabase
      .from('marketplace_listings')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setListings(data);
    if (error) console.error('Error loading listings:', error);
  };

  const loadAlerts = async () => {
    const { data, error } = await supabase
      .from('seasonal_alerts')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setAlerts(data);
    if (error) console.error('Error loading alerts:', error);
  };

  const loadNotifications = async () => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (data) setNotifications(data);
    if (error) console.error('Error loading notifications:', error);
  };

  const handleUpdateFarmer = async () => {
    if (!editingFarmer) return;

    const { error } = await supabase
      .from('farmer_profiles')
      .update({
        full_name: editingFarmer.full_name,
        age: editingFarmer.age,
        phone: editingFarmer.phone,
        acres: editingFarmer.acres,
        has_borewell: editingFarmer.has_borewell,
        location_address: editingFarmer.location_address
      })
      .eq('id', editingFarmer.id);

    if (error) {
      toast.error('Failed to update farmer');
      console.error(error);
    } else {
      toast.success('Farmer updated successfully');
      setShowFarmerDialog(false);
      setEditingFarmer(null);
      loadFarmers();
    }
  };

  const handleDeleteFarmer = async (id: string) => {
    if (!confirm('Are you sure you want to delete this farmer profile?')) return;

    const { error } = await supabase
      .from('farmer_profiles')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('Failed to delete farmer');
      console.error(error);
    } else {
      toast.success('Farmer deleted successfully');
      loadFarmers();
    }
  };

  const handleSendNotification = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase
      .from('notifications')
      .insert({
        title: notificationForm.title,
        message: notificationForm.message,
        notification_type: notificationForm.notification_type,
        is_public: notificationForm.is_public,
        target_user_id: notificationForm.is_public ? null : notificationForm.target_user_id || null,
        created_by: user?.id
      });

    if (error) {
      toast.error('Failed to send notification');
      console.error(error);
    } else {
      toast.success('Notification sent successfully');
      setShowNotificationDialog(false);
      setNotificationForm({
        title: '',
        message: '',
        notification_type: 'info',
        is_public: true,
        target_user_id: ''
      });
      loadNotifications();
    }
  };

  const handleDeleteNotification = async (id: string) => {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('Failed to delete notification');
    } else {
      toast.success('Notification deleted');
      loadNotifications();
    }
  };

  const handleCreateAlert = async () => {
    const { error } = await supabase
      .from('seasonal_alerts')
      .insert([{
        title: alertForm.title,
        description: alertForm.description,
        alert_type: alertForm.alert_type as "weather" | "planting" | "harvest" | "disease" | "pest" | "market" | "irrigation" | "fertilizer",
        severity: alertForm.severity as "info" | "warning" | "critical",
        season: alertForm.season,
        valid_from: alertForm.valid_from,
        valid_until: alertForm.valid_until,
        is_active: true
      }]);

    if (error) {
      toast.error('Failed to create alert');
      console.error(error);
    } else {
      toast.success('Alert created successfully');
      setShowAlertDialog(false);
      setAlertForm({
        title: '',
        description: '',
        alert_type: 'weather',
        severity: 'info',
        season: '',
        valid_from: '',
        valid_until: ''
      });
      loadAlerts();
    }
  };

  const handleToggleAlert = async (id: string, currentStatus: boolean | null) => {
    const { error } = await supabase
      .from('seasonal_alerts')
      .update({ is_active: !currentStatus })
      .eq('id', id);

    if (error) {
      toast.error('Failed to update alert');
    } else {
      toast.success('Alert updated');
      loadAlerts();
    }
  };

  const handleDeleteAlert = async (id: string) => {
    const { error } = await supabase
      .from('seasonal_alerts')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('Failed to delete alert');
    } else {
      toast.success('Alert deleted');
      loadAlerts();
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success('Logged out successfully');
    navigate('/');
  };

  const getTotalExpenses = () => expenses.reduce((sum, e) => sum + e.amount, 0);
  const getActiveListings = () => listings.filter(l => l.is_active).length;
  const getActiveAlerts = () => alerts.filter(a => a.is_active).length;

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'destructive';
      case 'warning': return 'secondary';
      default: return 'default';
    }
  };

  const getNotificationTypeColor = (type: string) => {
    switch (type) {
      case 'error': return 'destructive';
      case 'warning': return 'secondary';
      case 'success': return 'default';
      default: return 'outline';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="mt-4 text-muted-foreground">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Admin Header */}
      <header className="bg-card border-b border-border shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
                <Shield className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-display font-bold text-foreground">Admin Dashboard</h1>
                <p className="text-xs text-muted-foreground">Krishi Mitra Management</p>
              </div>
            </div>
            <Button variant="outline" onClick={handleLogout} size="sm">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Farmers</p>
                  <p className="text-3xl font-bold text-foreground">{farmers.length}</p>
                </div>
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  <Users className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Transactions</p>
                  <p className="text-3xl font-bold text-foreground">₹{getTotalExpenses().toLocaleString()}</p>
                </div>
                <div className="w-12 h-12 bg-secondary/10 rounded-full flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-secondary-foreground" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Listings</p>
                  <p className="text-3xl font-bold text-foreground">{getActiveListings()}</p>
                </div>
                <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center">
                  <ShoppingCart className="w-6 h-6 text-accent-foreground" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Alerts</p>
                  <p className="text-3xl font-bold text-foreground">{getActiveAlerts()}</p>
                </div>
                <div className="w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-destructive" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="farmers" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="farmers" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Farmers</span>
            </TabsTrigger>
            <TabsTrigger value="transactions" className="flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              <span className="hidden sm:inline">Transactions</span>
            </TabsTrigger>
            <TabsTrigger value="listings" className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">Listings</span>
            </TabsTrigger>
            <TabsTrigger value="alerts" className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              <span className="hidden sm:inline">Alerts</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Notifications</span>
            </TabsTrigger>
          </TabsList>

          {/* Farmers Tab */}
          <TabsContent value="farmers">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>All Farmers ({farmers.length})</span>
                  <Button variant="outline" size="sm" onClick={loadFarmers}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh
                  </Button>
                </CardTitle>
                <CardDescription>View and manage all registered farmers</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Age</TableHead>
                        <TableHead>Phone</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Acres</TableHead>
                        <TableHead>Borewell</TableHead>
                        <TableHead>Joined</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {farmers.map((farmer) => (
                        <TableRow key={farmer.id}>
                          <TableCell className="font-medium">{farmer.full_name}</TableCell>
                          <TableCell>{farmer.age || '-'}</TableCell>
                          <TableCell>
                            {farmer.phone ? (
                              <div className="flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                {farmer.phone}
                              </div>
                            ) : '-'}
                          </TableCell>
                          <TableCell>
                            {farmer.location_address ? (
                              <div className="flex items-center gap-1 max-w-xs truncate">
                                <MapPin className="w-3 h-3 flex-shrink-0" />
                                <span className="truncate">{farmer.location_address}</span>
                              </div>
                            ) : '-'}
                          </TableCell>
                          <TableCell>
                            {farmer.acres ? (
                              <div className="flex items-center gap-1">
                                <LandPlot className="w-3 h-3" />
                                {farmer.acres}
                              </div>
                            ) : '-'}
                          </TableCell>
                          <TableCell>
                            {farmer.has_borewell !== null && (
                              <Badge variant={farmer.has_borewell ? 'default' : 'secondary'}>
                                <Droplets className="w-3 h-3 mr-1" />
                                {farmer.has_borewell ? 'Yes' : 'No'}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {farmer.created_at ? format(new Date(farmer.created_at), 'PP') : '-'}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedFarmer(farmer);
                                  setEditingFarmer({ ...farmer });
                                  setShowFarmerDialog(true);
                                }}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteFarmer(farmer.id)}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setNotificationForm(prev => ({
                                    ...prev,
                                    is_public: false,
                                    target_user_id: farmer.user_id
                                  }));
                                  setShowNotificationDialog(true);
                                }}
                              >
                                <Send className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Transactions Tab */}
          <TabsContent value="transactions">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>All Transactions ({expenses.length})</span>
                  <Button variant="outline" size="sm" onClick={loadExpenses}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh
                  </Button>
                </CardTitle>
                <CardDescription>View all farmer expenses and transactions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Farmer ID</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {expenses.map((expense) => (
                        <TableRow key={expense.id}>
                          <TableCell className="font-mono text-xs">{expense.user_id.slice(0, 8)}...</TableCell>
                          <TableCell>
                            <Badge variant="outline">{expense.category}</Badge>
                          </TableCell>
                          <TableCell className="font-medium">₹{expense.amount.toLocaleString()}</TableCell>
                          <TableCell className="max-w-xs truncate">{expense.description || '-'}</TableCell>
                          <TableCell>{format(new Date(expense.expense_date), 'PP')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Listings Tab */}
          <TabsContent value="listings">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>All Marketplace Listings ({listings.length})</span>
                  <Button variant="outline" size="sm" onClick={loadListings}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh
                  </Button>
                </CardTitle>
                <CardDescription>View all marketplace listings from farmers</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Posted</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {listings.map((listing) => (
                        <TableRow key={listing.id}>
                          <TableCell className="font-medium">{listing.title}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{listing.category}</Badge>
                          </TableCell>
                          <TableCell>{listing.quantity} {listing.unit}</TableCell>
                          <TableCell>₹{listing.price_per_unit}/{listing.unit}</TableCell>
                          <TableCell>
                            <Badge variant={listing.is_active ? 'default' : 'secondary'}>
                              {listing.is_active ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell>{format(new Date(listing.created_at), 'PP')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Alerts Tab */}
          <TabsContent value="alerts">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Seasonal Alerts ({alerts.length})</span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={loadAlerts}>
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Refresh
                    </Button>
                    <Button size="sm" onClick={() => setShowAlertDialog(true)}>
                      <Plus className="w-4 h-4 mr-2" />
                      Create Alert
                    </Button>
                  </div>
                </CardTitle>
                <CardDescription>Manage system-wide seasonal alerts</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Severity</TableHead>
                        <TableHead>Season</TableHead>
                        <TableHead>Valid Until</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {alerts.map((alert) => (
                        <TableRow key={alert.id}>
                          <TableCell className="font-medium">{alert.title}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{alert.alert_type}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getSeverityColor(alert.severity) as any}>
                              {alert.severity}
                            </Badge>
                          </TableCell>
                          <TableCell>{alert.season}</TableCell>
                          <TableCell>{format(new Date(alert.valid_until), 'PP')}</TableCell>
                          <TableCell>
                            <Switch
                              checked={alert.is_active ?? false}
                              onCheckedChange={() => handleToggleAlert(alert.id, alert.is_active)}
                            />
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteAlert(alert.id)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Notifications ({notifications.length})</span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={loadNotifications}>
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Refresh
                    </Button>
                    <Button size="sm" onClick={() => setShowNotificationDialog(true)}>
                      <Plus className="w-4 h-4 mr-2" />
                      Send Notification
                    </Button>
                  </div>
                </CardTitle>
                <CardDescription>Send public or private notifications to farmers</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Message</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Visibility</TableHead>
                        <TableHead>Sent</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {notifications.map((notification) => (
                        <TableRow key={notification.id}>
                          <TableCell className="font-medium">{notification.title}</TableCell>
                          <TableCell className="max-w-xs truncate">{notification.message}</TableCell>
                          <TableCell>
                            <Badge variant={getNotificationTypeColor(notification.notification_type) as any}>
                              {notification.notification_type}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={notification.is_public ? 'default' : 'secondary'}>
                              {notification.is_public ? 'Public' : 'Private'}
                            </Badge>
                          </TableCell>
                          <TableCell>{format(new Date(notification.created_at), 'PP')}</TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteNotification(notification.id)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Edit Farmer Dialog */}
        <Dialog open={showFarmerDialog} onOpenChange={setShowFarmerDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Farmer Details</DialogTitle>
              <DialogDescription>Update farmer profile information</DialogDescription>
            </DialogHeader>
            {editingFarmer && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input
                    value={editingFarmer.full_name}
                    onChange={(e) => setEditingFarmer({ ...editingFarmer, full_name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Age</Label>
                    <Input
                      type="number"
                      value={editingFarmer.age || ''}
                      onChange={(e) => setEditingFarmer({ ...editingFarmer, age: parseInt(e.target.value) || null })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Acres</Label>
                    <Input
                      type="number"
                      value={editingFarmer.acres || ''}
                      onChange={(e) => setEditingFarmer({ ...editingFarmer, acres: parseFloat(e.target.value) || null })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input
                    value={editingFarmer.phone || ''}
                    onChange={(e) => setEditingFarmer({ ...editingFarmer, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Location Address</Label>
                  <Input
                    value={editingFarmer.location_address || ''}
                    onChange={(e) => setEditingFarmer({ ...editingFarmer, location_address: e.target.value })}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={editingFarmer.has_borewell ?? false}
                    onCheckedChange={(checked) => setEditingFarmer({ ...editingFarmer, has_borewell: checked })}
                  />
                  <Label>Has Borewell</Label>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowFarmerDialog(false)}>Cancel</Button>
              <Button onClick={handleUpdateFarmer}>Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Send Notification Dialog */}
        <Dialog open={showNotificationDialog} onOpenChange={setShowNotificationDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Send Notification</DialogTitle>
              <DialogDescription>Send a public or private notification to farmers</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={notificationForm.title}
                  onChange={(e) => setNotificationForm({ ...notificationForm, title: e.target.value })}
                  placeholder="Notification title"
                />
              </div>
              <div className="space-y-2">
                <Label>Message</Label>
                <Textarea
                  value={notificationForm.message}
                  onChange={(e) => setNotificationForm({ ...notificationForm, message: e.target.value })}
                  placeholder="Notification message..."
                  rows={4}
                />
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select
                  value={notificationForm.notification_type}
                  onValueChange={(value) => setNotificationForm({ ...notificationForm, notification_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="success">Success</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={notificationForm.is_public}
                  onCheckedChange={(checked) => setNotificationForm({ ...notificationForm, is_public: checked })}
                />
                <Label>Public notification (visible to all farmers)</Label>
              </div>
              {!notificationForm.is_public && (
                <div className="space-y-2">
                  <Label>Target Farmer</Label>
                  <Select
                    value={notificationForm.target_user_id}
                    onValueChange={(value) => setNotificationForm({ ...notificationForm, target_user_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a farmer" />
                    </SelectTrigger>
                    <SelectContent>
                      {farmers.map((farmer) => (
                        <SelectItem key={farmer.user_id} value={farmer.user_id}>
                          {farmer.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNotificationDialog(false)}>Cancel</Button>
              <Button onClick={handleSendNotification}>
                <Send className="w-4 h-4 mr-2" />
                Send
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Alert Dialog */}
        <Dialog open={showAlertDialog} onOpenChange={setShowAlertDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Seasonal Alert</DialogTitle>
              <DialogDescription>Create a new system-wide alert for farmers</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={alertForm.title}
                  onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })}
                  placeholder="Alert title"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={alertForm.description}
                  onChange={(e) => setAlertForm({ ...alertForm, description: e.target.value })}
                  placeholder="Alert description..."
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select
                    value={alertForm.alert_type}
                    onValueChange={(value) => setAlertForm({ ...alertForm, alert_type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weather">Weather</SelectItem>
                      <SelectItem value="planting">Planting</SelectItem>
                      <SelectItem value="harvest">Harvest</SelectItem>
                      <SelectItem value="disease">Disease</SelectItem>
                      <SelectItem value="pest">Pest</SelectItem>
                      <SelectItem value="market">Market</SelectItem>
                      <SelectItem value="irrigation">Irrigation</SelectItem>
                      <SelectItem value="fertilizer">Fertilizer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Severity</Label>
                  <Select
                    value={alertForm.severity}
                    onValueChange={(value) => setAlertForm({ ...alertForm, severity: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="info">Info</SelectItem>
                      <SelectItem value="warning">Warning</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Season</Label>
                <Input
                  value={alertForm.season}
                  onChange={(e) => setAlertForm({ ...alertForm, season: e.target.value })}
                  placeholder="e.g., Winter 2024"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Valid From</Label>
                  <Input
                    type="date"
                    value={alertForm.valid_from}
                    onChange={(e) => setAlertForm({ ...alertForm, valid_from: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Valid Until</Label>
                  <Input
                    type="date"
                    value={alertForm.valid_until}
                    onChange={(e) => setAlertForm({ ...alertForm, valid_until: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAlertDialog(false)}>Cancel</Button>
              <Button onClick={handleCreateAlert}>
                <Plus className="w-4 h-4 mr-2" />
                Create Alert
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default AdminDashboard;
