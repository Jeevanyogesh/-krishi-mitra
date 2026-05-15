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
    const { action, crop } = await req.json();
    console.log('Market prices request:', { action, crop });

    if (action === "predict") {
      return await generatePricePrediction(crop);
    }

    // Generate mock market prices for Indian crops
    const crops = [
      { name: "Rice (Paddy)", basePrice: 2200, unit: "quintal", trend: "up" },
      { name: "Wheat", basePrice: 2275, unit: "quintal", trend: "stable" },
      { name: "Cotton", basePrice: 6500, unit: "quintal", trend: "up" },
      { name: "Groundnut", basePrice: 5500, unit: "quintal", trend: "down" },
      { name: "Tomato", basePrice: 1500, unit: "quintal", trend: "volatile" },
      { name: "Onion", basePrice: 1800, unit: "quintal", trend: "up" },
      { name: "Potato", basePrice: 1200, unit: "quintal", trend: "stable" },
      { name: "Sugarcane", basePrice: 350, unit: "quintal", trend: "stable" },
      { name: "Maize", basePrice: 2000, unit: "quintal", trend: "up" },
      { name: "Soybean", basePrice: 4500, unit: "quintal", trend: "down" },
    ];

    const marketData = crops.map(crop => {
      const priceHistory = generatePriceHistory(crop.basePrice, crop.trend);
      const todayPrice = priceHistory[priceHistory.length - 1].price;
      const yesterdayPrice = priceHistory[priceHistory.length - 2].price;
      const change = ((todayPrice - yesterdayPrice) / yesterdayPrice * 100).toFixed(2);
      
      return {
        ...crop,
        currentPrice: todayPrice,
        priceChange: parseFloat(change),
        priceHistory,
        demand: getDemandLevel(),
        supply: getSupplyLevel(),
      };
    });

    return new Response(JSON.stringify({ crops: marketData }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error('Error in market-prices function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

function generatePriceHistory(basePrice: number, trend: string) {
  const history = [];
  const today = new Date();
  
  for (let i = 29; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    let variation = 0;
    const randomFactor = (Math.random() - 0.5) * 0.1;
    
    if (trend === "up") {
      variation = (29 - i) * 0.003 + randomFactor;
    } else if (trend === "down") {
      variation = -(29 - i) * 0.002 + randomFactor;
    } else if (trend === "volatile") {
      variation = Math.sin(i * 0.5) * 0.15 + randomFactor;
    } else {
      variation = randomFactor;
    }
    
    const price = Math.round(basePrice * (1 + variation));
    
    history.push({
      date: date.toISOString().split('T')[0],
      price,
      formattedDate: date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
    });
  }
  
  return history;
}

function getDemandLevel(): string {
  const levels = ["Low", "Medium", "High", "Very High"];
  return levels[Math.floor(Math.random() * levels.length)];
}

function getSupplyLevel(): string {
  const levels = ["Scarce", "Limited", "Adequate", "Surplus"];
  return levels[Math.floor(Math.random() * levels.length)];
}

async function generatePricePrediction(crop: any) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) {
    throw new Error("LOVABLE_API_KEY is not configured");
  }

  const systemPrompt = `You are an agricultural market analyst. Analyze the price data and provide a prediction.
Return ONLY valid JSON with this structure:
{
  "predictedPrice": number,
  "confidence": "High" | "Medium" | "Low",
  "trend": "Bullish" | "Bearish" | "Sideways",
  "bestSellMonth": "Month name",
  "analysis": "Brief 2-3 sentence analysis",
  "factors": ["factor1", "factor2", "factor3"]
}`;

  const userPrompt = `Analyze the market data for ${crop.name}:
- Current Price: ₹${crop.currentPrice} per ${crop.unit}
- 30-day price trend: ${crop.trend}
- Price change: ${crop.priceChange}%
- Current demand: ${crop.demand}
- Current supply: ${crop.supply}
- Recent prices: ${crop.priceHistory.slice(-7).map((h: any) => `${h.formattedDate}: ₹${h.price}`).join(', ')}

Predict the price for next month and provide analysis.`;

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
    if (response.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    throw new Error("Failed to get AI prediction");
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  
  let prediction;
  try {
    const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    prediction = JSON.parse(cleanContent);
  } catch {
    prediction = {
      predictedPrice: Math.round(crop.currentPrice * (1 + (Math.random() * 0.1 - 0.05))),
      confidence: "Medium",
      trend: crop.priceChange > 0 ? "Bullish" : "Bearish",
      bestSellMonth: "Next Month",
      analysis: "Based on current trends, prices are expected to remain stable with minor fluctuations.",
      factors: ["Seasonal demand", "Weather conditions", "Government policies"]
    };
  }

  return new Response(JSON.stringify(prediction), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
