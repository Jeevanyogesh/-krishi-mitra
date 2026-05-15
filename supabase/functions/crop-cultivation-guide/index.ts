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
    const { cropName, soilType, hasBorewell } = await req.json();
    console.log('Generating cultivation guide for:', { cropName, soilType, hasBorewell });

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const systemPrompt = `You are an agricultural expert specializing in Indian farming practices. Generate a detailed step-by-step cultivation guide for the specified crop.

You MUST respond with valid JSON only, no markdown or extra text. Use this exact structure:
{
  "cropName": "Crop Name",
  "overview": "Brief overview of the crop and its cultivation requirements (2-3 sentences)",
  "steps": {
    "landPreparation": {
      "step": 1,
      "title": "Land Preparation",
      "timing": "2-3 weeks before sowing",
      "description": "Detailed description of land preparation process",
      "tips": ["Tip 1", "Tip 2", "Tip 3"]
    },
    "sowing": {
      "step": 2,
      "title": "Sowing",
      "timing": "Specific timing (e.g., June-July for Kharif)",
      "description": "Detailed sowing instructions including seed rate, spacing, depth",
      "tips": ["Tip 1", "Tip 2", "Tip 3"]
    },
    "irrigation": {
      "step": 3,
      "title": "Irrigation",
      "timing": "Throughout growing period",
      "description": "Irrigation schedule and water requirements",
      "tips": ["Tip 1", "Tip 2", "Tip 3"]
    },
    "manuresAndFertilizers": {
      "step": 4,
      "title": "Manures & Fertilizers",
      "timing": "Before sowing and during growth stages",
      "description": "Fertilizer application schedule with quantities",
      "tips": ["Tip 1", "Tip 2", "Tip 3"]
    },
    "weedingAndPestControl": {
      "step": 5,
      "title": "Weeding & Pest Control",
      "timing": "20-45 days after sowing",
      "description": "Weeding methods and common pest/disease management",
      "tips": ["Tip 1", "Tip 2", "Tip 3"]
    },
    "harvesting": {
      "step": 6,
      "title": "Harvesting",
      "timing": "Specific harvest time (e.g., 120-150 days after sowing)",
      "description": "Signs of maturity and harvesting methods",
      "tips": ["Tip 1", "Tip 2", "Tip 3"]
    }
  },
  "totalDuration": "120-150 days",
  "bestPractices": ["Practice 1", "Practice 2", "Practice 3", "Practice 4", "Practice 5"]
}`;

    const userPrompt = `Generate a comprehensive cultivation guide for ${cropName} in India.

Context:
- Soil Type: ${soilType || 'General Indian soil'}
- Water Availability: ${hasBorewell ? 'Good (Borewell available)' : 'Limited (Monsoon dependent)'}

Include practical, actionable steps that Indian farmers can follow. Use local terminology where appropriate. Provide specific quantities for fertilizers in kg/acre. Include both organic and chemical options where applicable.`;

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
      throw new Error("Failed to get AI cultivation guide");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    let guide;
    try {
      const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      guide = JSON.parse(cleanContent);
    } catch (parseError) {
      console.error("Failed to parse AI response:", content);
      guide = getFallbackGuide(cropName);
    }

    return new Response(JSON.stringify(guide), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error('Error in crop-cultivation-guide function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

function getFallbackGuide(cropName: string) {
  return {
    cropName,
    overview: `${cropName} is an important crop in India. This guide provides step-by-step instructions for successful cultivation from land preparation to harvesting.`,
    steps: {
      landPreparation: {
        step: 1,
        title: "Land Preparation",
        timing: "2-3 weeks before sowing",
        description: "Plough the field 2-3 times to get fine tilth. Remove weeds and crop residues. Level the field properly for uniform water distribution. Apply well-decomposed farmyard manure (FYM) at 8-10 tonnes/acre.",
        tips: [
          "First ploughing should be deep (20-25 cm)",
          "Allow 7-10 days gap between ploughings",
          "Ensure proper field leveling for irrigation"
        ]
      },
      sowing: {
        step: 2,
        title: "Sowing",
        timing: "Depends on crop season",
        description: "Select high-quality certified seeds from reliable sources. Treat seeds with fungicide before sowing. Maintain proper row spacing and plant-to-plant distance. Sow seeds at appropriate depth (2-3 cm for most crops).",
        tips: [
          "Use seed treatment with Thiram @ 3g/kg seed",
          "Sow in lines for easier weeding",
          "Maintain optimum plant population"
        ]
      },
      irrigation: {
        step: 3,
        title: "Irrigation",
        timing: "Throughout growing period",
        description: "First irrigation immediately after sowing. Subsequent irrigations based on crop stage and weather. Critical stages require timely irrigation. Avoid water stagnation in the field.",
        tips: [
          "Light irrigation immediately after sowing",
          "Heavy irrigation at critical growth stages",
          "Use drip irrigation if possible for water efficiency"
        ]
      },
      manuresAndFertilizers: {
        step: 4,
        title: "Manures & Fertilizers",
        timing: "Before sowing and during growth stages",
        description: "Apply basal dose of NPK fertilizers at sowing. Top dressing of nitrogen in 2-3 split doses. Use organic manures like vermicompost for sustainable farming. Conduct soil test for precise fertilizer recommendation.",
        tips: [
          "Apply half nitrogen and full P & K as basal",
          "Split nitrogen application for better efficiency",
          "Consider foliar sprays for micronutrients"
        ]
      },
      weedingAndPestControl: {
        step: 5,
        title: "Weeding & Pest Control",
        timing: "20-45 days after sowing",
        description: "First weeding at 20-25 days after sowing. Second weeding at 40-45 days if required. Monitor crop regularly for pests and diseases. Use integrated pest management (IPM) practices.",
        tips: [
          "Keep field weed-free during first 45 days",
          "Use pre-emergence herbicides if needed",
          "Install pheromone traps for pest monitoring"
        ]
      },
      harvesting: {
        step: 6,
        title: "Harvesting",
        timing: "At crop maturity",
        description: "Harvest when crop shows maturity signs. Avoid harvesting during rains. Proper drying and threshing for quality produce. Store in clean, dry conditions to prevent post-harvest losses.",
        tips: [
          "Check moisture content before storage",
          "Use scientific storage methods",
          "Grade produce for better market price"
        ]
      }
    },
    totalDuration: "90-150 days (varies by crop)",
    bestPractices: [
      "Always use certified seeds from reliable sources",
      "Follow crop rotation to maintain soil health",
      "Adopt integrated nutrient management practices",
      "Monitor weather forecasts for timely operations",
      "Maintain farm records for better planning"
    ]
  };
}
