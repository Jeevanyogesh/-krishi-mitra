import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { location, month, crops } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const currentMonth = month || new Date().toLocaleString('default', { month: 'long' });
    const locationInfo = location || "India";
    const cropList = crops?.join(", ") || "general crops";

    const prompt = `You are an expert agricultural advisor. Generate comprehensive seasonal alerts and farming guidance for the following context:

Location: ${locationInfo}
Current Month: ${currentMonth}
Crops of Interest: ${cropList}

Provide a detailed JSON response with the following structure:
{
  "currentSeason": {
    "name": "season name",
    "description": "brief description of this farming season"
  },
  "weatherAlerts": [
    {
      "title": "alert title",
      "severity": "info|warning|critical",
      "description": "detailed description",
      "duration": "expected duration",
      "precautions": ["precaution 1", "precaution 2"],
      "preventiveMeasures": ["measure 1", "measure 2"]
    }
  ],
  "plantingGuide": [
    {
      "crop": "crop name",
      "bestTime": "optimal planting window",
      "soilPreparation": "soil prep tips",
      "seedRate": "recommended seed rate",
      "spacing": "plant spacing",
      "waterRequirement": "irrigation needs"
    }
  ],
  "diseaseRisks": [
    {
      "disease": "disease name",
      "affectedCrops": ["crop1", "crop2"],
      "symptoms": "symptom description",
      "riskLevel": "low|medium|high",
      "preventiveMeasures": ["measure 1", "measure 2"],
      "treatment": "treatment options"
    }
  ],
  "pestAlerts": [
    {
      "pest": "pest name",
      "affectedCrops": ["crop1", "crop2"],
      "signs": "signs of infestation",
      "preventiveMeasures": ["measure 1", "measure 2"],
      "organicControl": "organic control methods",
      "chemicalControl": "chemical control options"
    }
  ],
  "irrigationTips": {
    "frequency": "recommended frequency",
    "bestTime": "best time to irrigate",
    "waterConservation": ["tip 1", "tip 2"],
    "droughtMeasures": ["measure 1", "measure 2"]
  },
  "fertilizerSchedule": [
    {
      "stage": "growth stage",
      "fertilizer": "fertilizer type",
      "quantity": "recommended quantity",
      "applicationMethod": "how to apply"
    }
  ],
  "harvestingTips": [
    {
      "crop": "crop name",
      "signs": "signs of readiness",
      "bestTime": "optimal harvest time",
      "storageGuide": "post-harvest storage tips"
    }
  ],
  "marketInsights": {
    "demandForecast": "expected market demand",
    "priceTrend": "price trend prediction",
    "bestSellTime": "optimal selling window"
  },
  "emergencyContacts": {
    "agriculturalHelpline": "helpline number",
    "weatherAlertService": "weather service contact"
  }
}

Provide realistic, region-specific, and actionable advice. Include at least 3 items for each array category.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You are an expert agricultural advisor providing seasonal farming guidance. Always respond with valid JSON only, no markdown or extra text." },
          { role: "user", content: prompt }
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("Failed to get AI response");
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error("No content in AI response");
    }

    // Parse JSON from response
    let alerts;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        alerts = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Parse error:", parseError);
      throw new Error("Failed to parse AI response");
    }

    console.log("Seasonal alerts generated successfully");

    return new Response(JSON.stringify({ success: true, alerts }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: unknown) {
    console.error("Error in seasonal-alerts function:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
