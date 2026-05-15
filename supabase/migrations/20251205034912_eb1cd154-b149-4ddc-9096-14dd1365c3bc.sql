-- Create enum for alert types
CREATE TYPE public.alert_type AS ENUM ('weather', 'planting', 'harvest', 'disease', 'pest', 'market', 'irrigation', 'fertilizer');

-- Create enum for alert severity
CREATE TYPE public.alert_severity AS ENUM ('info', 'warning', 'critical');

-- Create seasonal_alerts table for system-generated alerts
CREATE TABLE public.seasonal_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  alert_type alert_type NOT NULL,
  severity alert_severity NOT NULL DEFAULT 'info',
  season TEXT NOT NULL,
  region TEXT,
  precautions TEXT[],
  preventive_measures TEXT[],
  common_diseases TEXT[],
  affected_crops TEXT[],
  valid_from DATE NOT NULL,
  valid_until DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create farmer_reminders table for custom reminders
CREATE TABLE public.farmer_reminders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  reminder_date DATE NOT NULL,
  reminder_time TIME,
  is_recurring BOOLEAN DEFAULT false,
  recurrence_pattern TEXT,
  is_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.seasonal_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmer_reminders ENABLE ROW LEVEL SECURITY;

-- RLS policies for seasonal_alerts (public read)
CREATE POLICY "Anyone can view active alerts"
ON public.seasonal_alerts
FOR SELECT
USING (is_active = true);

-- RLS policies for farmer_reminders
CREATE POLICY "Users can view their own reminders"
ON public.farmer_reminders
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own reminders"
ON public.farmer_reminders
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reminders"
ON public.farmer_reminders
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reminders"
ON public.farmer_reminders
FOR DELETE
USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_farmer_reminders_updated_at
BEFORE UPDATE ON public.farmer_reminders
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();