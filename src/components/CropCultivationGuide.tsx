import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Sprout, Droplets, Leaf, Sun, Scissors, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

interface CultivationStep {
  step: number;
  title: string;
  timing: string;
  description: string;
  tips: string[];
}

interface CultivationGuide {
  cropName: string;
  overview: string;
  steps: {
    landPreparation: CultivationStep;
    sowing: CultivationStep;
    irrigation: CultivationStep;
    manuresAndFertilizers: CultivationStep;
    weedingAndPestControl: CultivationStep;
    harvesting: CultivationStep;
  };
  totalDuration: string;
  bestPractices: string[];
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cropName: string;
  soilType?: string;
  hasBorewell?: boolean;
}

const stepIcons: Record<string, React.ReactNode> = {
  landPreparation: <Leaf className="w-5 h-5" />,
  sowing: <Sprout className="w-5 h-5" />,
  irrigation: <Droplets className="w-5 h-5" />,
  manuresAndFertilizers: <Sun className="w-5 h-5" />,
  weedingAndPestControl: <Leaf className="w-5 h-5" />,
  harvesting: <Scissors className="w-5 h-5" />,
};

const stepColors: Record<string, string> = {
  landPreparation: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  sowing: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  irrigation: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  manuresAndFertilizers: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  weedingAndPestControl: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  harvesting: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
};

export const CropCultivationGuide = ({ open, onOpenChange, cropName, soilType, hasBorewell }: Props) => {
  const [loading, setLoading] = useState(false);
  const [guide, setGuide] = useState<CultivationGuide | null>(null);

  const loadCultivationGuide = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('crop-cultivation-guide', {
        body: { cropName, soilType, hasBorewell }
      });

      if (error) throw error;
      setGuide(data);
    } catch (err: any) {
      console.error('Error loading cultivation guide:', err);
      toast.error('Failed to load cultivation guide');
    } finally {
      setLoading(false);
    }
  };

  // Load guide when dialog opens
  const handleOpenChange = (isOpen: boolean) => {
    onOpenChange(isOpen);
    if (isOpen && !guide) {
      loadCultivationGuide();
    }
  };

  const stepOrder = [
    'landPreparation',
    'sowing',
    'irrigation',
    'manuresAndFertilizers',
    'weedingAndPestControl',
    'harvesting'
  ] as const;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display flex items-center gap-2">
            <Sprout className="w-6 h-6 text-primary" />
            {cropName} - Cultivation Guide
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
            <p className="text-muted-foreground">Generating cultivation guide...</p>
          </div>
        ) : guide ? (
          <div className="space-y-6">
            {/* Overview */}
            <Card className="p-4 bg-primary/5 border-primary/20">
              <p className="text-sm text-muted-foreground">{guide.overview}</p>
              <div className="mt-3 flex items-center gap-2">
                <Badge variant="outline">Total Duration: {guide.totalDuration}</Badge>
              </div>
            </Card>

            {/* Steps */}
            <div className="space-y-4">
              {stepOrder.map((stepKey) => {
                const step = guide.steps[stepKey];
                if (!step) return null;
                
                return (
                  <Card key={stepKey} className="p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${stepColors[stepKey]}`}>
                        {stepIcons[stepKey]}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold text-primary">
                            Step {step.step}: {step.title}
                          </h3>
                          <Badge variant="secondary" className="text-xs">
                            {step.timing}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{step.description}</p>
                        
                        {step.tips && step.tips.length > 0 && (
                          <div className="bg-muted/50 rounded-lg p-3">
                            <p className="text-xs font-medium mb-2 text-muted-foreground">Tips:</p>
                            <ul className="space-y-1">
                              {step.tips.map((tip, idx) => (
                                <li key={idx} className="text-xs flex items-start gap-2">
                                  <CheckCircle2 className="w-3 h-3 text-green-600 mt-0.5 flex-shrink-0" />
                                  <span>{tip}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {/* Best Practices */}
            {guide.bestPractices && guide.bestPractices.length > 0 && (
              <Card className="p-4 bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                <h3 className="font-semibold text-green-700 dark:text-green-400 mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" />
                  Best Practices
                </h3>
                <ul className="space-y-2">
                  {guide.bestPractices.map((practice, idx) => (
                    <li key={idx} className="text-sm flex items-start gap-2">
                      <span className="w-5 h-5 bg-green-200 dark:bg-green-800 text-green-700 dark:text-green-300 rounded-full flex items-center justify-center text-xs flex-shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-muted-foreground">{practice}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            <Button onClick={loadCultivationGuide} variant="outline" className="w-full">
              Regenerate Guide
            </Button>
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-muted-foreground mb-4">Click below to generate the cultivation guide</p>
            <Button onClick={loadCultivationGuide}>Generate Guide</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
