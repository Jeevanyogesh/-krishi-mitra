import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Navigation } from "@/components/Navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Upload,
  Camera,
  Loader2,
  AlertTriangle,
  CheckCircle,
  Leaf,
  Bug,
  FlaskConical,
  Shield,
  Zap,
  X,
  Image as ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import type { User } from "@supabase/supabase-js";

interface Remedy {
  type: string;
  treatment: string;
  application: string;
}

interface Diagnosis {
  detected: boolean;
  diseaseName: string;
  confidence: string;
  description: string;
  symptoms: string[];
  causes: string[];
  remedies: Remedy[];
  prevention: string[];
  affectedCrops: string[];
  severity: string;
  spreadRisk: string;
  actionUrgency: string;
}

export default function DiseaseDetection() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image size must be less than 10MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setSelectedImage(e.target?.result as string);
      setDiagnosis(null);
    };
    reader.readAsDataURL(file);
  };

  const analyzeImage = async () => {
    if (!selectedImage) {
      toast.error("Please upload an image first");
      return;
    }

    setAnalyzing(true);
    try {
      const response = await supabase.functions.invoke("disease-detection", {
        body: { imageBase64: selectedImage },
      });

      if (response.error) {
        throw new Error(response.error.message || "Analysis failed");
      }

      if (response.data?.error) {
        throw new Error(response.data.error);
      }

      setDiagnosis(response.data.diagnosis);
      toast.success("Analysis complete!");
    } catch (error: any) {
      console.error("Analysis error:", error);
      toast.error(error.message || "Failed to analyze image");
    } finally {
      setAnalyzing(false);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setDiagnosis(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity?.toLowerCase()) {
      case "severe":
        return "bg-red-500";
      case "moderate":
        return "bg-orange-500";
      case "mild":
        return "bg-yellow-500";
      default:
        return "bg-gray-500";
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency?.toLowerCase()) {
      case "immediate":
        return "destructive";
      case "soon":
        return "default";
      default:
        return "secondary";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 dark:from-gray-900 dark:to-gray-800">
      <Navigation />

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Bug className="h-8 w-8 text-primary" />
            Crop Disease Detection
          </h1>
          <p className="text-muted-foreground mt-1">
            Upload a leaf image to identify diseases and get treatment recommendations
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Camera className="h-5 w-5 text-primary" />
                Upload Leaf Image
              </CardTitle>
              <CardDescription>
                Take a clear photo of the affected leaf for accurate diagnosis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                ref={fileInputRef}
                className="hidden"
              />

              {!selectedImage ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-border rounded-xl p-12 text-center cursor-pointer hover:border-primary hover:bg-accent/50 transition-all"
                >
                  <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-lg font-medium text-foreground">
                    Click to upload or drag and drop
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    PNG, JPG up to 10MB
                  </p>
                </div>
              ) : (
                <div className="relative">
                  <img
                    src={selectedImage}
                    alt="Uploaded leaf"
                    className="w-full rounded-xl object-cover max-h-[400px]"
                  />
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2"
                    onClick={clearImage}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}

              <div className="flex gap-3">
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="outline"
                  className="flex-1"
                >
                  <ImageIcon className="h-4 w-4 mr-2" />
                  {selectedImage ? "Change Image" : "Select Image"}
                </Button>
                <Button
                  onClick={analyzeImage}
                  disabled={!selectedImage || analyzing}
                  className="flex-1"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4 mr-2" />
                      Analyze Disease
                    </>
                  )}
                </Button>
              </div>

              {/* Tips */}
              <div className="bg-muted rounded-lg p-4">
                <h4 className="font-medium text-foreground mb-2">Tips for best results:</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Use good lighting - natural daylight works best</li>
                  <li>• Focus on the affected area of the leaf</li>
                  <li>• Include both healthy and affected parts if possible</li>
                  <li>• Avoid blurry or shaky images</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Results Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Leaf className="h-5 w-5 text-primary" />
                Diagnosis Results
              </CardTitle>
              <CardDescription>
                AI-powered analysis and treatment recommendations
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!diagnosis && !analyzing && (
                <div className="text-center py-12 text-muted-foreground">
                  <Bug className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>Upload a leaf image and click "Analyze Disease" to get started</p>
                </div>
              )}

              {analyzing && (
                <div className="text-center py-12">
                  <Loader2 className="h-16 w-16 mx-auto mb-4 animate-spin text-primary" />
                  <p className="text-foreground font-medium">Analyzing your image...</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Our AI is identifying potential diseases
                  </p>
                </div>
              )}

              {diagnosis && (
                <div className="space-y-4">
                  {/* Disease Status */}
                  <div className={`p-4 rounded-lg ${diagnosis.detected ? "bg-red-50 dark:bg-red-950/30" : "bg-green-50 dark:bg-green-950/30"}`}>
                    <div className="flex items-center gap-3">
                      {diagnosis.detected ? (
                        <AlertTriangle className="h-8 w-8 text-red-500" />
                      ) : (
                        <CheckCircle className="h-8 w-8 text-green-500" />
                      )}
                      <div>
                        <h3 className="text-xl font-bold text-foreground">
                          {diagnosis.diseaseName}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline">
                            Confidence: {diagnosis.confidence}
                          </Badge>
                          {diagnosis.detected && (
                            <>
                              <Badge className={getSeverityColor(diagnosis.severity)}>
                                {diagnosis.severity}
                              </Badge>
                              <Badge variant={getUrgencyColor(diagnosis.actionUrgency)}>
                                {diagnosis.actionUrgency} Action
                              </Badge>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-muted-foreground">{diagnosis.description}</p>

                  {diagnosis.detected && (
                    <Tabs defaultValue="symptoms" className="w-full">
                      <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="symptoms">Symptoms</TabsTrigger>
                        <TabsTrigger value="remedies">Remedies</TabsTrigger>
                        <TabsTrigger value="prevention">Prevention</TabsTrigger>
                        <TabsTrigger value="info">Info</TabsTrigger>
                      </TabsList>

                      <TabsContent value="symptoms" className="space-y-3">
                        <h4 className="font-medium text-foreground flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-orange-500" />
                          Symptoms to Look For
                        </h4>
                        <ul className="space-y-2">
                          {diagnosis.symptoms.map((symptom, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                              <span className="text-primary mt-1">•</span>
                              {symptom}
                            </li>
                          ))}
                        </ul>

                        <h4 className="font-medium text-foreground flex items-center gap-2 mt-4">
                          <Bug className="h-4 w-4 text-red-500" />
                          Causes
                        </h4>
                        <ul className="space-y-2">
                          {diagnosis.causes.map((cause, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                              <span className="text-primary mt-1">•</span>
                              {cause}
                            </li>
                          ))}
                        </ul>
                      </TabsContent>

                      <TabsContent value="remedies" className="space-y-3">
                        <h4 className="font-medium text-foreground flex items-center gap-2">
                          <FlaskConical className="h-4 w-4 text-blue-500" />
                          Treatment Options
                        </h4>
                        <div className="space-y-3">
                          {diagnosis.remedies.map((remedy, idx) => (
                            <div key={idx} className="bg-muted rounded-lg p-3">
                              <Badge variant="outline" className="mb-2">
                                {remedy.type}
                              </Badge>
                              <p className="font-medium text-foreground">
                                {remedy.treatment}
                              </p>
                              <p className="text-sm text-muted-foreground mt-1">
                                <span className="font-medium">Application:</span> {remedy.application}
                              </p>
                            </div>
                          ))}
                        </div>
                      </TabsContent>

                      <TabsContent value="prevention" className="space-y-3">
                        <h4 className="font-medium text-foreground flex items-center gap-2">
                          <Shield className="h-4 w-4 text-green-500" />
                          Prevention Tips
                        </h4>
                        <ul className="space-y-2">
                          {diagnosis.prevention.map((tip, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                              <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                              {tip}
                            </li>
                          ))}
                        </ul>
                      </TabsContent>

                      <TabsContent value="info" className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="bg-muted rounded-lg p-3">
                            <p className="text-sm text-muted-foreground">Affected Crops</p>
                            <p className="font-medium text-foreground">
                              {diagnosis.affectedCrops.join(", ") || "Various"}
                            </p>
                          </div>
                          <div className="bg-muted rounded-lg p-3">
                            <p className="text-sm text-muted-foreground">Spread Risk</p>
                            <p className="font-medium text-foreground">
                              {diagnosis.spreadRisk}
                            </p>
                          </div>
                          <div className="bg-muted rounded-lg p-3">
                            <p className="text-sm text-muted-foreground">Severity</p>
                            <p className="font-medium text-foreground">
                              {diagnosis.severity}
                            </p>
                          </div>
                          <div className="bg-muted rounded-lg p-3">
                            <p className="text-sm text-muted-foreground">Action Required</p>
                            <p className="font-medium text-foreground">
                              {diagnosis.actionUrgency}
                            </p>
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Common Diseases Reference */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Common Crop Diseases Reference</CardTitle>
            <CardDescription>
              Learn to identify common plant diseases affecting crops
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  name: "Leaf Blight",
                  crops: "Rice, Wheat, Corn",
                  signs: "Brown lesions with yellow halos",
                  color: "bg-amber-100 dark:bg-amber-950/30",
                },
                {
                  name: "Powdery Mildew",
                  crops: "Grapes, Cucurbits, Cereals",
                  signs: "White powdery coating on leaves",
                  color: "bg-gray-100 dark:bg-gray-800",
                },
                {
                  name: "Rust Disease",
                  crops: "Wheat, Beans, Coffee",
                  signs: "Orange-red pustules on leaves",
                  color: "bg-orange-100 dark:bg-orange-950/30",
                },
                {
                  name: "Bacterial Wilt",
                  crops: "Tomato, Potato, Banana",
                  signs: "Sudden wilting, brown vascular tissue",
                  color: "bg-green-100 dark:bg-green-950/30",
                },
                {
                  name: "Anthracnose",
                  crops: "Mango, Beans, Peppers",
                  signs: "Dark sunken lesions on fruits/leaves",
                  color: "bg-purple-100 dark:bg-purple-950/30",
                },
                {
                  name: "Downy Mildew",
                  crops: "Grapes, Lettuce, Onion",
                  signs: "Yellow patches with fuzzy growth underneath",
                  color: "bg-blue-100 dark:bg-blue-950/30",
                },
              ].map((disease) => (
                <div key={disease.name} className={`p-4 rounded-lg ${disease.color}`}>
                  <h4 className="font-semibold text-foreground">{disease.name}</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    <span className="font-medium">Crops:</span> {disease.crops}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium">Signs:</span> {disease.signs}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
