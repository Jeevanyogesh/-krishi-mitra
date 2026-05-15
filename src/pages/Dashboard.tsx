import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Navigation } from '@/components/Navigation';
import { Card } from '@/components/ui/card';
import { CloudRain, Sprout, TrendingUp, MapPin, DollarSign, ShoppingCart } from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/auth');
      } else {
        setUser(session.user);
        loadProfile(session.user.id);
      }
    };

    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        navigate('/auth');
      } else {
        setUser(session.user);
        loadProfile(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const loadProfile = async (userId: string) => {
    const { data } = await supabase
      .from('farmer_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    
    setProfile(data);
  };

  if (!user) return null;

  const quickActions = [
    {
      icon: MapPin,
      title: 'Set Location',
      description: 'Enable GPS to get personalized recommendations',
      path: '/location',
      color: 'bg-gradient-accent',
    },
    {
      icon: CloudRain,
      title: 'Weather & Soil',
      description: 'View current weather and soil conditions',
      path: '/weather-soil',
      color: 'bg-blue-500',
    },
    {
      icon: Sprout,
      title: 'Crop Recommendations',
      description: 'AI-powered crop suggestions for your farm',
      path: '/crops',
      color: 'bg-gradient-hero',
    },
    {
      icon: TrendingUp,
      title: 'Market Prices',
      description: 'Today\'s market rates and trends',
      path: '/market',
      color: 'bg-secondary',
    },
    {
      icon: DollarSign,
      title: 'Track Expenses',
      description: 'Manage your farm expenses',
      path: '/expenses',
      color: 'bg-amber-500',
    },
    {
      icon: ShoppingCart,
      title: 'Marketplace',
      description: 'Sell your produce directly',
      path: '/marketplace',
      color: 'bg-purple-500',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-warm">
      <Navigation />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-display font-bold text-primary mb-2">
            Welcome back, {profile?.full_name || user.email?.split('@')[0]}! 👋
          </h1>
          <p className="text-muted-foreground">
            Let's make your farming more profitable and sustainable
          </p>
        </div>

        {/* Quick Stats */}
        {profile && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <Card className="p-4">
              <p className="text-sm text-muted-foreground mb-1">Total Land</p>
              <p className="text-2xl font-bold text-primary">{profile.acres} Acres</p>
            </Card>
            <Card className="p-4">
              <p className="text-sm text-muted-foreground mb-1">Borewell</p>
              <p className="text-2xl font-bold text-primary">
                {profile.has_borewell ? 'Available' : 'Not Available'}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-sm text-muted-foreground mb-1">Location</p>
              <p className="text-2xl font-bold text-primary">
                {profile.location_lat ? 'Set' : 'Not Set'}
              </p>
            </Card>
          </div>
        )}

        {/* Quick Actions */}
        <div>
          <h2 className="text-2xl font-display font-semibold text-primary mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickActions.map((action, index) => {
              const Icon = action.icon;
              return (
                <Link key={index} to={action.path}>
                  <Card className="p-6 hover:shadow-card transition-all duration-300 hover:-translate-y-1 cursor-pointer">
                    <div className={`w-12 h-12 ${action.color} rounded-xl flex items-center justify-center mb-4`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="text-lg font-display font-semibold text-primary mb-2">
                      {action.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {action.description}
                    </p>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;