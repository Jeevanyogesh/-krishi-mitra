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
    const { imageBase64 } = await req.json();

    if (!imageBase64) {
      return new Response(
        JSON.stringify({ error: "No image provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log("Analyzing crop disease from uploaded image...");

    const systemPrompt = `You are an expert agricultural pathologist and plant disease specialist. Analyze the uploaded leaf/plant image and provide a detailed diagnosis.

Your response MUST be in the following JSON format:
{
  "detected": true/false,
  "diseaseName": "Name of the disease or 'Healthy' if no disease detected",
  "confidence": "High/Medium/Low",
  "description": "Brief description of the disease",
  "symptoms": ["symptom1", "symptom2", "symptom3"],
  "causes": ["cause1", "cause2"],
  "remedies": [
    {
      "type": "Chemical",
      "treatment": "Specific treatment recommendation",
      "application": "How to apply"
    },
    {
      "type": "Organic",
      "treatment": "Natural/organic treatment option",
      "application": "How to apply"
    }
  ],
  "prevention": ["prevention tip 1", "prevention tip 2", "prevention tip 3"],
  "affectedCrops": ["crop1", "crop2"],
  "severity": "Mild/Moderate/Severe",
  "spreadRisk": "Low/Medium/High",
  "actionUrgency": "Immediate/Soon/Monitor"
}

If the image is not a plant/leaf or is unclear, set detected to false and provide helpful guidance in the description.`;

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
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Please analyze this plant/leaf image for any diseases and provide a detailed diagnosis with remedies."
              },
              {
                type: "image_url",
                image_url: {
                  url: imageBase64
                }
              }
            ]
          }
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    console.log("AI response received:", content?.substring(0, 200));

    // Parse the JSON from the response
    let diagnosis;
    try {
      // Extract JSON from the response (it might be wrapped in markdown code blocks)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        diagnosis = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
      diagnosis = {
        detected: false,
        diseaseName: "Analysis Error",
        confidence: "Low",
        description: content || "Unable to analyze the image. Please try uploading a clearer image of the affected plant leaf.",
        symptoms: [],
        causes: [],
        remedies: [],
        prevention: [],
        affectedCrops: [],
        severity: "Unknown",
        spreadRisk: "Unknown",
        actionUrgency: "Monitor"
      };
    }

    return new Response(
      JSON.stringify({ diagnosis }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Disease detection error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error occurred" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
