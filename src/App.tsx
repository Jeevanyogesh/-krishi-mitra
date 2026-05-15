import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AIChatbot } from "@/components/AIChatbot";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Location from "./pages/Location";
import WeatherSoil from "./pages/WeatherSoil";
import Crops from "./pages/Crops";
import MarketPrices from "./pages/MarketPrices";
import Expenses from "./pages/Expenses";
import Marketplace from "./pages/Marketplace";
import Profile from "./pages/Profile";
import DiseaseDetection from "./pages/DiseaseDetection";
import SeasonalAlerts from "./pages/SeasonalAlerts";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/location" element={<Location />} />
          <Route path="/weather-soil" element={<WeatherSoil />} />
          <Route path="/crops" element={<Crops />} />
          <Route path="/market" element={<MarketPrices />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/disease-detection" element={<DiseaseDetection />} />
          <Route path="/seasonal-alerts" element={<SeasonalAlerts />} />
          <Route path="/admin" element={<AdminDashboard />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        <AIChatbot />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
