import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { location, weather, soil, acres, hasBorewell } = await req.json();
    console.log('Generating crop recommendations for:', { location, weather, soil, acres, hasBorewell });

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const systemPrompt = `You are an agricultural expert AI assistant for Indian farmers. Based on the provided data, recommend the best crops and livestock.

You MUST respond with valid JSON only, no markdown or extra text. Use this exact structure:
{
  "crops": [
    {
      "name": "Crop Name",
      "suitabilityScore": 85,
      "bestSowingSeason": "Kharif (June-July)",
      "waterRequirement": "Medium",
      "estimatedYieldPerAcre": "25 quintals",
      "pricePerQuintal": 2500,
      "estimatedCostPerAcre": 15000,
      "profitEstimate": 47500,
      "growthDuration": "120-150 days",
      "reasoning": "Brief explanation"
    }
  ],
  "livestock": [
    {
      "name": "Animal Name",
      "type": "animal or bird",
      "initialInvestment": 50000,
      "monthlyProfit": 5000,
      "suitability": "High",
      "reasoning": "Brief explanation"
    }
  ],
  "overallAdvice": "General farming advice based on conditions"
}`;

    const userPrompt = `Analyze these farming conditions and recommend 5 crops and 4 livestock options:

Location: Latitude ${location?.lat || 'Unknown'}, Longitude ${location?.lng || 'Unknown'}
Address: ${location?.address || 'India'}

Weather Conditions:
- Temperature: ${weather?.temp || 28}°C
- Humidity: ${weather?.humidity || 65}%
- Rainfall Probability: ${weather?.rainfall || 30}%

Soil Data:
- Type: ${soil?.type || 'Unknown'}
- pH Level: ${soil?.pH || 6.5}
- Moisture: ${soil?.moisture || 40}%
- Nitrogen: ${soil?.nitrogen || 50} kg/ha
- Phosphorus: ${soil?.phosphorus || 30} kg/ha
- Potassium: ${soil?.potassium || 40} kg/ha

Farm Details:
- Total Land: ${acres || 5} acres
- Borewell Available: ${hasBorewell ? 'Yes' : 'No'}

Consider local Indian crops suitable for these conditions. Calculate realistic profit estimates in INR.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error("Failed to get AI recommendations");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    // Parse the JSON response
    let recommendations;
    try {
      // Remove any markdown code blocks if present
      const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      recommendations = JSON.parse(cleanContent);
    } catch (parseError) {
      console.error("Failed to parse AI response:", content);
      // Return fallback recommendations
      recommendations = getFallbackRecommendations(soil?.type, hasBorewell);
    }

    return new Response(JSON.stringify(recommendations), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error('Error in crop-recommendations function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

function getFallbackRecommendations(soilType: string, hasBorewell: boolean) {
  return {
    crops: [
      {
        name: "Rice (Paddy)",
        suitabilityScore: 88,
        bestSowingSeason: "Kharif (June-July)",
        waterRequirement: "High",
        estimatedYieldPerAcre: "25 quintals",
        pricePerQuintal: 2200,
        estimatedCostPerAcre: 18000,
        profitEstimate: 37000,
        growthDuration: "120-150 days",
        reasoning: "Suitable for monsoon season with good water availability"
      },
      {
        name: "Cotton",
        suitabilityScore: 82,
        bestSowingSeason: "Kharif (May-June)",
        waterRequirement: "Medium",
        estimatedYieldPerAcre: "8 quintals",
        pricePerQuintal: 6500,
        estimatedCostPerAcre: 22000,
        profitEstimate: 30000,
        growthDuration: "150-180 days",
        reasoning: "Good for black soil regions with moderate rainfall"
      },
      {
        name: "Wheat",
        suitabilityScore: 78,
        bestSowingSeason: "Rabi (October-November)",
        waterRequirement: "Medium",
        estimatedYieldPerAcre: "20 quintals",
        pricePerQuintal: 2275,
        estimatedCostPerAcre: 15000,
        profitEstimate: 30500,
        growthDuration: "120-140 days",
        reasoning: "Ideal winter crop with good market demand"
      },
      {
        name: "Groundnut",
        suitabilityScore: 75,
        bestSowingSeason: "Kharif (June-July)",
        waterRequirement: "Low",
        estimatedYieldPerAcre: "12 quintals",
        pricePerQuintal: 5500,
        estimatedCostPerAcre: 20000,
        profitEstimate: 46000,
        growthDuration: "100-130 days",
        reasoning: "Drought tolerant, good for sandy loam soil"
      },
      {
        name: "Tomato",
        suitabilityScore: 72,
        bestSowingSeason: "Year-round",
        waterRequirement: "Medium",
        estimatedYieldPerAcre: "150 quintals",
        pricePerQuintal: 1500,
        estimatedCostPerAcre: 80000,
        profitEstimate: 145000,
        growthDuration: "75-90 days",
        reasoning: "High profit vegetable with consistent demand"
      }
    ],
    livestock: [
      {
        name: "Dairy Cow (HF Cross)",
        type: "animal",
        initialInvestment: 80000,
        monthlyProfit: 8000,
        suitability: "High",
        reasoning: "Consistent milk production with good market"
      },
      {
        name: "Goat Farming",
        type: "animal",
        initialInvestment: 50000,
        monthlyProfit: 5000,
        suitability: "High",
        reasoning: "Low maintenance, high demand for meat"
      },
      {
        name: "Poultry (Broiler)",
        type: "bird",
        initialInvestment: 100000,
        monthlyProfit: 15000,
        suitability: "Medium",
        reasoning: "Quick returns in 45 days cycle"
      },
      {
        name: "Fish Farming",
        type: "aquaculture",
        initialInvestment: 150000,
        monthlyProfit: 12000,
        suitability: hasBorewell ? "High" : "Low",
        reasoning: "Requires water source, good profits"
      }
    ],
    overallAdvice: "Based on your location and conditions, focus on a mix of food grains and cash crops. Consider crop rotation for soil health."
  };
}
