"""
Crop Yield Analytics - LLM Chatbot Module
Provides an AI assistant that can answer natural language queries about the crop yield dataset.
Uses Google Gemini API for LLM responses with dataset context injection.
"""

import os
from typing import Dict, List, Optional, Any
import pandas as pd


class CropYieldChatbot:
    """LLM-powered chatbot that answers questions about crop yield data."""

    def __init__(self, df: pd.DataFrame, api_key: str = None):
        self.df = df
        self.api_key = api_key or os.getenv("GEMINI_API_KEY", "")
        self.model = None
        self._init_model()

    def _init_model(self):
        """Initialize the Gemini model."""
        if not self.api_key or self.api_key == "your_gemini_api_key_here":
            print("[Chatbot] No valid Gemini API key found. Chatbot will use fallback mode.")
            return

        try:
            import google.generativeai as genai
            genai.configure(api_key=self.api_key)
            self.model = genai.GenerativeModel("gemini-2.0-flash")
            print("[Chatbot] Gemini model initialized successfully")
        except Exception as e:
            print(f"[Chatbot] Failed to initialize Gemini: {e}")
            self.model = None

    def _build_data_context(self, filters: Dict = None) -> str:
        """Build a data summary context string for the LLM prompt."""
        df = self.df
        if filters:
            from analytics import apply_filters
            df = apply_filters(df, filters)

        # Basic stats
        total = len(df)
        avg_yield = round(df["Yield_tons_per_hectare"].mean(), 2)
        avg_rain = round(df["Rainfall_mm"].mean(), 1)
        avg_temp = round(df["Temperature_Celsius"].mean(), 1)

        # Per-region stats
        region_stats = df.groupby("Region")["Yield_tons_per_hectare"].agg(["mean", "count"]).round(2)
        region_lines = [f"  - {r}: avg yield={row['mean']:.2f} t/ha ({int(row['count'])} records)"
                        for r, row in region_stats.iterrows()]

        # Per-crop stats
        crop_stats = df.groupby("Crop")["Yield_tons_per_hectare"].agg(["mean", "count"]).round(2)
        crop_lines = [f"  - {c}: avg yield={row['mean']:.2f} t/ha ({int(row['count'])} records)"
                      for c, row in crop_stats.iterrows()]

        # Per-soil stats
        soil_stats = df.groupby("Soil_Type")["Yield_tons_per_hectare"].agg(["mean", "count"]).round(2)
        soil_lines = [f"  - {s}: avg yield={row['mean']:.2f} t/ha ({int(row['count'])} records)"
                      for s, row in soil_stats.iterrows()]

        # Fertilizer / Irrigation impact
        fert_yes = df[df["Fertilizer_Used"] == True]["Yield_tons_per_hectare"].mean()
        fert_no = df[df["Fertilizer_Used"] == False]["Yield_tons_per_hectare"].mean()
        irri_yes = df[df["Irrigation_Used"] == True]["Yield_tons_per_hectare"].mean()
        irri_no = df[df["Irrigation_Used"] == False]["Yield_tons_per_hectare"].mean()

        # Weather impact
        weather_stats = df.groupby("Weather_Condition")["Yield_tons_per_hectare"].mean().round(2)
        weather_lines = [f"  - {w}: avg yield={v:.2f} t/ha" for w, v in weather_stats.items()]

        # Correlation insights
        rain_corr = df["Rainfall_mm"].corr(df["Yield_tons_per_hectare"])
        temp_corr = df["Temperature_Celsius"].corr(df["Yield_tons_per_hectare"])

        context = f"""DATASET SUMMARY (Crop Yield Analytics):
Total records: {total}
Average yield: {avg_yield} tons/hectare
Average rainfall: {avg_rain} mm
Average temperature: {avg_temp} °C

YIELD BY REGION:
{chr(10).join(region_lines)}

YIELD BY CROP:
{chr(10).join(crop_lines)}

YIELD BY SOIL TYPE:
{chr(10).join(soil_lines)}

FERTILIZER IMPACT:
  - With fertilizer: avg yield = {fert_yes:.2f} t/ha
  - Without fertilizer: avg yield = {fert_no:.2f} t/ha
  - Improvement: {((fert_yes/fert_no - 1)*100):.1f}%

IRRIGATION IMPACT:
  - With irrigation: avg yield = {irri_yes:.2f} t/ha
  - Without irrigation: avg yield = {irri_no:.2f} t/ha
  - Improvement: {((irri_yes/irri_no - 1)*100):.1f}%

WEATHER IMPACT:
{chr(10).join(weather_lines)}

CORRELATIONS:
  - Rainfall vs Yield: r = {rain_corr:.3f}
  - Temperature vs Yield: r = {temp_corr:.3f}
"""
        return context

    def _fallback_response(self, message: str) -> Dict:
        """Generate a rule-based fallback response when LLM is unavailable."""
        msg_lower = message.lower()
        df = self.df

        if any(k in msg_lower for k in ["highest yield", "best region", "highest average", "top region", "most productive region", "which region"]):
            best = df.groupby("Region")["Yield_tons_per_hectare"].mean().idxmax()
            val = df.groupby("Region")["Yield_tons_per_hectare"].mean().max()
            all_regions = df.groupby("Region")["Yield_tons_per_hectare"].mean().sort_values(ascending=False)
            ranking = "\n".join([f"  {i+1}. **{r}**: {v:.2f} t/ha" for i, (r, v) in enumerate(all_regions.items())])
            return {
                "response": f"The **{best}** region has the highest average yield at **{val:.2f} tons/hectare**.\n\nFull ranking:\n{ranking}\n\nExplore the regional breakdown in the Yield Analytics page.",
                "suggested_chart": "yield-analytics",
            }
        elif "fertilizer" in msg_lower:
            fert_yes = df[df["Fertilizer_Used"] == True]["Yield_tons_per_hectare"].mean()
            fert_no = df[df["Fertilizer_Used"] == False]["Yield_tons_per_hectare"].mean()
            diff = ((fert_yes / fert_no) - 1) * 100
            return {
                "response": f"Using fertilizer shows a **{diff:.1f}% improvement** in yield. With fertilizer: **{fert_yes:.2f} t/ha**, without: **{fert_no:.2f} t/ha**. Check the Dashboard for the full comparison chart.",
                "suggested_chart": "dashboard",
            }
        elif "irrigation" in msg_lower:
            irri_yes = df[df["Irrigation_Used"] == True]["Yield_tons_per_hectare"].mean()
            irri_no = df[df["Irrigation_Used"] == False]["Yield_tons_per_hectare"].mean()
            diff = ((irri_yes / irri_no) - 1) * 100
            return {
                "response": f"Irrigation provides a **{diff:.1f}% yield improvement**. With irrigation: **{irri_yes:.2f} t/ha**, without: **{irri_no:.2f} t/ha**.",
                "suggested_chart": "dashboard",
            }
        elif "soil" in msg_lower or "best soil" in msg_lower:
            best = df.groupby("Soil_Type")["Yield_tons_per_hectare"].mean().idxmax()
            val = df.groupby("Soil_Type")["Yield_tons_per_hectare"].mean().max()
            return {
                "response": f"**{best}** soil type has the highest average yield at **{val:.2f} t/ha**. Use the Comparison page to compare different soil types side-by-side.",
                "suggested_chart": "comparison",
            }
        elif "weather" in msg_lower:
            best = df.groupby("Weather_Condition")["Yield_tons_per_hectare"].mean().idxmax()
            val = df.groupby("Weather_Condition")["Yield_tons_per_hectare"].mean().max()
            return {
                "response": f"**{best}** weather conditions produce the highest average yield of **{val:.2f} t/ha**. Check the Yield Analytics page for the weather impact chart.",
                "suggested_chart": "yield-analytics",
            }
        elif "rainfall" in msg_lower or "rain" in msg_lower:
            corr = df["Rainfall_mm"].corr(df["Yield_tons_per_hectare"])
            return {
                "response": f"The correlation between rainfall and yield is **r = {corr:.3f}**, indicating a {'positive' if corr > 0 else 'negative'} {'strong' if abs(corr) > 0.5 else 'weak'} relationship. View the scatter plot in Yield Analytics for the visual pattern.",
                "suggested_chart": "yield-analytics",
            }
        elif any(k in msg_lower for k in ["factor", "influence", "affect", "impact", "what determines"]):
            fert_yes = df[df["Fertilizer_Used"] == True]["Yield_tons_per_hectare"].mean()
            fert_no = df[df["Fertilizer_Used"] == False]["Yield_tons_per_hectare"].mean()
            irri_yes = df[df["Irrigation_Used"] == True]["Yield_tons_per_hectare"].mean()
            irri_no = df[df["Irrigation_Used"] == False]["Yield_tons_per_hectare"].mean()
            soil_best = df.groupby("Soil_Type")["Yield_tons_per_hectare"].mean().idxmax()
            soil_val = df.groupby("Soil_Type")["Yield_tons_per_hectare"].mean().max()
            return {
                "response": f"Key factors influencing crop yield:\n\n"
                           f"1. **Fertilizer** → +{((fert_yes/fert_no - 1)*100):.1f}% yield improvement\n"
                           f"2. **Irrigation** → +{((irri_yes/irri_no - 1)*100):.1f}% yield improvement\n"
                           f"3. **Soil Type** → **{soil_best}** soil performs best ({soil_val:.2f} t/ha)\n"
                           f"4. **Region** → **{df.groupby('Region')['Yield_tons_per_hectare'].mean().idxmax()}** leads\n\n"
                           f"Use the Comparison page to explore these factors interactively.",
                "suggested_chart": "comparison",
            }
        elif any(k in msg_lower for k in ["crop", "best crop", "which crop", "harvest"]):
            stats = df.groupby("Crop")["Yield_tons_per_hectare"].mean().sort_values(ascending=False)
            top3 = stats.head(3)
            lines = [f"**{c}**: {v:.2f} t/ha" for c, v in top3.items()]
            return {
                "response": f"Top 3 crops by average yield:\n" + "\n".join([f"  {i+1}. {l}" for i, l in enumerate(lines)]),
                "suggested_chart": "dashboard",
            }
        elif any(k in msg_lower for k in ["compare", "versus", "vs", "difference between"]):
            return {
                "response": f"Great idea! Head to the **Comparison page** to compare any two regions, crops, soil types, or weather conditions side-by-side with radar charts and detailed statistics.",
                "suggested_chart": "comparison",
            }
        else:
            summary = self._build_data_context()
            return {
                "response": f"I can help you analyze the crop yield dataset! Here's a quick overview:\n\n"
                           f"📊 **{len(df):,} records** across **{df['Region'].nunique()} regions**, "
                           f"**{df['Crop'].nunique()} crops**, and **{df['Soil_Type'].nunique()} soil types**.\n\n"
                           f"Average yield: **{df['Yield_tons_per_hectare'].mean():.2f} t/ha**\n\n"
                           f"Try asking:\n"
                           f"- \"Which region has the highest yield?\"\n"
                           f"- \"How does fertilizer affect yield?\"\n"
                           f"- \"What's the best soil type?\"\n"
                           f"- \"How does weather impact production?\"",
                "suggested_chart": "dashboard",
            }

    async def ask(self, message: str, filters: Dict = None) -> Dict:
        """Send a question to the LLM with dataset context."""
        # If no model, use fallback
        if self.model is None:
            return self._fallback_response(message)

        try:
            context = self._build_data_context(filters)

            system_prompt = f"""You are CropVision AI, an intelligent analytics assistant for a crop yield dashboard.
You help farm managers and agricultural analysts understand their crop yield data.

RULES:
1. Answer ONLY about the crop yield dataset provided below.
2. Always reference SPECIFIC NUMBERS from the data (averages, percentages, counts).
3. Keep responses concise (3-5 sentences max) but data-rich.
4. When relevant, suggest which dashboard page to view (Dashboard, Yield Analytics, Comparison, or Data Table).
5. Use bold (**text**) for key numbers and findings.
6. Support decision-oriented thinking. Don't just describe — recommend actions.
7. If the user asks something outside the dataset scope, politely redirect to crop yield topics.

{context}"""

            response = self.model.generate_content(
                [{"role": "user", "parts": [{"text": system_prompt + "\n\nUser question: " + message}]}]
            )

            text = response.text if response.text else "I couldn't generate a response. Please try rephrasing your question."

            # Determine suggested chart based on content
            suggested = "dashboard"
            msg_lower = message.lower()
            if any(w in msg_lower for w in ["scatter", "rainfall", "temperature", "correlation", "weather"]):
                suggested = "yield-analytics"
            elif any(w in msg_lower for w in ["compare", "versus", "vs", "difference"]):
                suggested = "comparison"
            elif any(w in msg_lower for w in ["table", "data", "records", "rows"]):
                suggested = "data-table"

            return {
                "response": text,
                "suggested_chart": suggested,
            }

        except Exception as e:
            print(f"[Chatbot] LLM error: {e}")
            return self._fallback_response(message)
