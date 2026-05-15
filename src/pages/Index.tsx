import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Leaf, CloudRain, Sprout, TrendingUp, Shield, MessageSquare, MapPin, DollarSign } from 'lucide-react';

const Index = () => {
  const features = [
    {
      icon: CloudRain,
      title: 'Weather-Based Insights',
      description: 'Real-time weather data and 3-day forecasts to plan your farming activities',
    },
    {
      icon: Sprout,
      title: 'Soil Analysis',
      description: 'Detailed soil type, pH, and moisture data for optimal crop selection',
    },
    {
      icon: TrendingUp,
      title: 'Market Predictions',
      description: 'AI-powered price forecasting and profit estimation for your crops',
    },
    {
      icon: Shield,
      title: 'Disease Detection',
      description: 'Upload crop images to detect diseases and get treatment recommendations',
    },
    {
      icon: DollarSign,
      title: 'Expense Tracking',
      description: 'Manage farm expenses and track profitability in real-time',
    },
    {
      icon: MapPin,
      title: 'Market Discovery',
      description: 'Find nearby markets and buyers for your produce',
    },
    {
      icon: MessageSquare,
      title: 'AI Farm Assistant',
      description: '24/7 AI chatbot to answer all your farming questions',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-warm">
      {/* Hero Section */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero opacity-10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-32">
          <div className="text-center animate-fade-in">
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 bg-gradient-hero rounded-3xl flex items-center justify-center shadow-glow">
                <Leaf className="w-12 h-12 text-white animate-float" />
              </div>
            </div>
            <h1 className="text-5xl md:text-7xl font-display font-bold text-primary mb-6 leading-tight">
              Krishi Mitra
            </h1>
            <p className="text-2xl md:text-3xl text-foreground/80 mb-4">
              AI-Powered Smart Farming Assistant
            </p>
            <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mb-10">
              Maximize your harvest with intelligent crop recommendations, weather insights, 
              soil analysis, and market predictions powered by artificial intelligence
            </p>
            <div className="flex gap-4 justify-center">
              <Button asChild size="lg" className="bg-gradient-hero hover:opacity-90 text-white shadow-soft">
                <Link to="/auth">Get Started</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="border-2">
                <Link to="/auth">Sign In</Link>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-display font-bold text-primary mb-4">
            Everything You Need to Succeed
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            From crop planning to harvest, we provide comprehensive tools to help you make data-driven decisions
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card 
              key={index}
              className="p-6 hover:shadow-card transition-all duration-300 hover:-translate-y-1 bg-white border-border"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="w-14 h-14 bg-gradient-accent rounded-2xl flex items-center justify-center mb-4">
                <feature.icon className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-xl font-display font-semibold text-primary mb-2">
                {feature.title}
              </h3>
              <p className="text-muted-foreground">
                {feature.description}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-hero py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-display font-bold text-white mb-6">
            Start Growing Smarter Today
          </h2>
          <p className="text-xl text-white/90 mb-8">
            Join thousands of farmers who are already using Krishi Mitra to increase their yields and profits
          </p>
          <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90">
            <Link to="/auth">Create Free Account</Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-border py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-muted-foreground">
          <p>© 2024 Krishi Mitra. Empowering farmers with AI technology.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
