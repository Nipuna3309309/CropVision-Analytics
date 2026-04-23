"""
Crop Yield Visual Analytics - FastAPI Backend
Provides data analytics endpoints and LLM chatbot for the dashboard.
Project: VAUD Assignment 02
"""

import os
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

from analytics import (
    load_dataset, apply_filters, get_summary,
    get_yield_by_group, get_scatter_data, get_fertilizer_irrigation_impact,
    get_correlation_matrix, get_weather_impact, get_harvest_distribution,
    get_comparison_data, get_full_data,
)
from chatbot import CropYieldChatbot

app = FastAPI(
    title="CropVision Analytics API",
    description="Visual Analytics Dashboard API for Crop Yield Data",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global references
df = None
chatbot = None


@app.on_event("startup")
async def startup():
    global df, chatbot
    df = load_dataset()
    chatbot = CropYieldChatbot(df, api_key=os.getenv("GEMINI_API_KEY", ""))
    print(f"[Server] Ready — {len(df)} records loaded")


# ── Helper to extract filters from query params ──
def extract_filters(
    region: Optional[str] = None,
    crop: Optional[str] = None,
    soil_type: Optional[str] = None,
    weather: Optional[str] = None,
    fertilizer: Optional[str] = None,
    irrigation: Optional[str] = None,
) -> dict:
    filters = {}
    if region: filters["region"] = region
    if crop: filters["crop"] = crop
    if soil_type: filters["soil_type"] = soil_type
    if weather: filters["weather"] = weather
    if fertilizer is not None and fertilizer != "": filters["fertilizer"] = fertilizer
    if irrigation is not None and irrigation != "": filters["irrigation"] = irrigation
    return filters


# ═══════════════════════════════════════════════════
# DATA ENDPOINTS
# ═══════════════════════════════════════════════════

@app.get("/")
async def root():
    return {"message": "CropVision Analytics API", "version": "1.0.0", "records": len(df) if df is not None else 0}


@app.get("/api/summary")
async def api_summary(
    region: Optional[str] = None, crop: Optional[str] = None,
    soil_type: Optional[str] = None, weather: Optional[str] = None,
    fertilizer: Optional[str] = None, irrigation: Optional[str] = None,
):
    filters = extract_filters(region, crop, soil_type, weather, fertilizer, irrigation)
    filtered = apply_filters(df, filters)
    return get_summary(filtered)


@app.get("/api/yield-by-region")
async def api_yield_by_region(
    crop: Optional[str] = None, soil_type: Optional[str] = None,
    weather: Optional[str] = None, fertilizer: Optional[str] = None,
    irrigation: Optional[str] = None,
):
    filters = extract_filters(crop=crop, soil_type=soil_type, weather=weather, fertilizer=fertilizer, irrigation=irrigation)
    filtered = apply_filters(df, filters)
    return get_yield_by_group(filtered, "Region")


@app.get("/api/yield-by-crop")
async def api_yield_by_crop(
    region: Optional[str] = None, soil_type: Optional[str] = None,
    weather: Optional[str] = None, fertilizer: Optional[str] = None,
    irrigation: Optional[str] = None,
):
    filters = extract_filters(region=region, soil_type=soil_type, weather=weather, fertilizer=fertilizer, irrigation=irrigation)
    filtered = apply_filters(df, filters)
    return get_yield_by_group(filtered, "Crop")


@app.get("/api/yield-by-soil")
async def api_yield_by_soil(
    region: Optional[str] = None, crop: Optional[str] = None,
    weather: Optional[str] = None, fertilizer: Optional[str] = None,
    irrigation: Optional[str] = None,
):
    filters = extract_filters(region=region, crop=crop, weather=weather, fertilizer=fertilizer, irrigation=irrigation)
    filtered = apply_filters(df, filters)
    return get_yield_by_group(filtered, "Soil_Type")


@app.get("/api/yield-vs-rainfall")
async def api_yield_vs_rainfall(
    region: Optional[str] = None, crop: Optional[str] = None,
    soil_type: Optional[str] = None, weather: Optional[str] = None,
    fertilizer: Optional[str] = None, irrigation: Optional[str] = None,
):
    filters = extract_filters(region, crop, soil_type, weather, fertilizer, irrigation)
    filtered = apply_filters(df, filters)
    return get_scatter_data(filtered, "Rainfall_mm", "Yield_tons_per_hectare", "Region")


@app.get("/api/yield-vs-temperature")
async def api_yield_vs_temperature(
    region: Optional[str] = None, crop: Optional[str] = None,
    soil_type: Optional[str] = None, weather: Optional[str] = None,
    fertilizer: Optional[str] = None, irrigation: Optional[str] = None,
):
    filters = extract_filters(region, crop, soil_type, weather, fertilizer, irrigation)
    filtered = apply_filters(df, filters)
    return get_scatter_data(filtered, "Temperature_Celsius", "Yield_tons_per_hectare", "Soil_Type")


@app.get("/api/weather-impact")
async def api_weather_impact(
    region: Optional[str] = None, crop: Optional[str] = None,
    soil_type: Optional[str] = None, fertilizer: Optional[str] = None,
    irrigation: Optional[str] = None,
):
    filters = extract_filters(region=region, crop=crop, soil_type=soil_type, fertilizer=fertilizer, irrigation=irrigation)
    filtered = apply_filters(df, filters)
    return get_weather_impact(filtered)


@app.get("/api/fertilizer-irrigation")
async def api_fertilizer_irrigation(
    region: Optional[str] = None, crop: Optional[str] = None,
    soil_type: Optional[str] = None, weather: Optional[str] = None,
):
    filters = extract_filters(region=region, crop=crop, soil_type=soil_type, weather=weather)
    filtered = apply_filters(df, filters)
    return get_fertilizer_irrigation_impact(filtered)


@app.get("/api/correlation")
async def api_correlation(
    region: Optional[str] = None, crop: Optional[str] = None,
    soil_type: Optional[str] = None, weather: Optional[str] = None,
    fertilizer: Optional[str] = None, irrigation: Optional[str] = None,
):
    filters = extract_filters(region, crop, soil_type, weather, fertilizer, irrigation)
    filtered = apply_filters(df, filters)
    return get_correlation_matrix(filtered)


@app.get("/api/harvest-distribution")
async def api_harvest_distribution(
    region: Optional[str] = None, soil_type: Optional[str] = None,
    weather: Optional[str] = None, fertilizer: Optional[str] = None,
    irrigation: Optional[str] = None,
):
    filters = extract_filters(region=region, soil_type=soil_type, weather=weather, fertilizer=fertilizer, irrigation=irrigation)
    filtered = apply_filters(df, filters)
    return get_harvest_distribution(filtered)


@app.get("/api/comparison")
async def api_comparison(
    dimension: str = Query(..., description="Column to compare: Region, Crop, Soil_Type, Weather_Condition"),
    value_a: str = Query(..., description="First value to compare"),
    value_b: str = Query(..., description="Second value to compare"),
):
    return get_comparison_data(df, dimension, value_a, value_b)


@app.get("/api/data")
async def api_data(
    page: int = 1, per_page: int = 50,
    sort_by: Optional[str] = None, sort_order: str = "asc",
    region: Optional[str] = None, crop: Optional[str] = None,
    soil_type: Optional[str] = None, weather: Optional[str] = None,
    fertilizer: Optional[str] = None, irrigation: Optional[str] = None,
):
    filters = extract_filters(region, crop, soil_type, weather, fertilizer, irrigation)
    filtered = apply_filters(df, filters)
    return get_full_data(filtered, page, per_page, sort_by, sort_order)


# ═══════════════════════════════════════════════════
# CHATBOT ENDPOINT
# ═══════════════════════════════════════════════════

class ChatRequest(BaseModel):
    message: str
    region: Optional[str] = None
    crop: Optional[str] = None
    soil_type: Optional[str] = None
    weather: Optional[str] = None
    fertilizer: Optional[str] = None
    irrigation: Optional[str] = None


@app.post("/api/chat")
async def api_chat(req: ChatRequest):
    filters = {}
    if req.region: filters["region"] = req.region
    if req.crop: filters["crop"] = req.crop
    if req.soil_type: filters["soil_type"] = req.soil_type
    if req.weather: filters["weather"] = req.weather
    if req.fertilizer: filters["fertilizer"] = req.fertilizer
    if req.irrigation: filters["irrigation"] = req.irrigation

    result = await chatbot.ask(req.message, filters if filters else None)
    return result


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
