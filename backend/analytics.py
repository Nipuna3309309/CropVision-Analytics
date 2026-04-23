"""
Crop Yield Analytics - Data Processing Module
Handles dataset loading, filtering, and aggregation for the visual analytics dashboard.
"""

import pandas as pd
import numpy as np
from pathlib import Path
from typing import Optional, Dict, List, Any


DATA_PATH = Path(__file__).parent / "data" / "crop_yield.csv"

_df: Optional[pd.DataFrame] = None


def load_dataset() -> pd.DataFrame:
    """Load the crop yield CSV dataset into a pandas DataFrame."""
    global _df
    if _df is not None:
        return _df

    df = pd.read_csv(DATA_PATH)
    # Normalize boolean columns
    for col in ["Fertilizer_Used", "Irrigation_Used"]:
        if col in df.columns:
            df[col] = df[col].astype(str).str.strip().str.lower().map(
                {"true": True, "false": False, "1": True, "0": False, "yes": True, "no": False}
            )
    _df = df
    print(f"[Analytics] Loaded dataset: {len(df)} rows, {len(df.columns)} columns")
    return _df


def apply_filters(df: pd.DataFrame, filters: Dict[str, Any]) -> pd.DataFrame:
    """
    Apply dynamic filters to the DataFrame.
    Supported filter keys: region, crop, soil_type, weather, fertilizer, irrigation
    """
    filtered = df.copy()

    if filters.get("region"):
        filtered = filtered[filtered["Region"] == filters["region"]]
    if filters.get("crop"):
        filtered = filtered[filtered["Crop"] == filters["crop"]]
    if filters.get("soil_type"):
        filtered = filtered[filtered["Soil_Type"] == filters["soil_type"]]
    if filters.get("weather"):
        filtered = filtered[filtered["Weather_Condition"] == filters["weather"]]
    if filters.get("fertilizer") is not None and filters["fertilizer"] != "":
        val = str(filters["fertilizer"]).lower() in ("true", "1", "yes")
        filtered = filtered[filtered["Fertilizer_Used"] == val]
    if filters.get("irrigation") is not None and filters["irrigation"] != "":
        val = str(filters["irrigation"]).lower() in ("true", "1", "yes")
        filtered = filtered[filtered["Irrigation_Used"] == val]

    return filtered


def get_summary(df: pd.DataFrame) -> Dict:
    """Compute aggregated summary statistics."""
    return {
        "total_records": int(len(df)),
        "avg_yield": round(float(df["Yield_tons_per_hectare"].mean()), 2),
        "avg_rainfall": round(float(df["Rainfall_mm"].mean()), 1),
        "avg_temperature": round(float(df["Temperature_Celsius"].mean()), 1),
        "avg_days_to_harvest": round(float(df["Days_to_Harvest"].mean()), 0),
        "min_yield": round(float(df["Yield_tons_per_hectare"].min()), 2),
        "max_yield": round(float(df["Yield_tons_per_hectare"].max()), 2),
        "unique_regions": sorted(df["Region"].unique().tolist()),
        "unique_crops": sorted(df["Crop"].unique().tolist()),
        "unique_soils": sorted(df["Soil_Type"].unique().tolist()),
        "unique_weather": sorted(df["Weather_Condition"].unique().tolist()),
    }


def get_yield_by_group(df: pd.DataFrame, group_col: str) -> List[Dict]:
    """Get average yield grouped by a categorical column."""
    grouped = df.groupby(group_col).agg(
        avg_yield=("Yield_tons_per_hectare", "mean"),
        count=("Yield_tons_per_hectare", "count"),
        min_yield=("Yield_tons_per_hectare", "min"),
        max_yield=("Yield_tons_per_hectare", "max"),
        std_yield=("Yield_tons_per_hectare", "std"),
    ).reset_index()

    result = []
    for _, row in grouped.iterrows():
        result.append({
            "name": str(row[group_col]),
            "avg_yield": round(float(row["avg_yield"]), 2),
            "count": int(row["count"]),
            "min_yield": round(float(row["min_yield"]), 2),
            "max_yield": round(float(row["max_yield"]), 2),
            "std_yield": round(float(row["std_yield"]), 2) if not pd.isna(row["std_yield"]) else 0,
        })
    return sorted(result, key=lambda x: -x["avg_yield"])


def get_scatter_data(df: pd.DataFrame, x_col: str, y_col: str, color_col: str = None, max_points: int = 2000) -> List[Dict]:
    """Get scatter plot data points."""
    sampled = df.sample(n=min(max_points, len(df)), random_state=42) if len(df) > max_points else df
    result = []
    for _, row in sampled.iterrows():
        point = {
            "x": round(float(row[x_col]), 2),
            "y": round(float(row[y_col]), 2),
        }
        if color_col and color_col in row:
            point["category"] = str(row[color_col])
        result.append(point)
    return result


def get_fertilizer_irrigation_impact(df: pd.DataFrame) -> List[Dict]:
    """Get yield comparison for fertilizer × irrigation combinations."""
    results = []
    for fert in [True, False]:
        for irri in [True, False]:
            subset = df[(df["Fertilizer_Used"] == fert) & (df["Irrigation_Used"] == irri)]
            if len(subset) > 0:
                results.append({
                    "fertilizer": "Yes" if fert else "No",
                    "irrigation": "Yes" if irri else "No",
                    "label": f"{'Fert' if fert else 'No Fert'} + {'Irri' if irri else 'No Irri'}",
                    "avg_yield": round(float(subset["Yield_tons_per_hectare"].mean()), 2),
                    "count": int(len(subset)),
                })
    return results


def get_correlation_matrix(df: pd.DataFrame) -> Dict:
    """Compute correlation matrix of numeric columns."""
    numeric_cols = ["Rainfall_mm", "Temperature_Celsius", "Days_to_Harvest", "Yield_tons_per_hectare"]
    corr = df[numeric_cols].corr()
    return {
        "columns": numeric_cols,
        "values": [[round(float(corr.iloc[i, j]), 3) for j in range(len(numeric_cols))] for i in range(len(numeric_cols))]
    }


def get_weather_impact(df: pd.DataFrame) -> List[Dict]:
    """Get yield statistics by weather condition (for box plot simulation)."""
    results = []
    for wc in df["Weather_Condition"].unique():
        subset = df[df["Weather_Condition"] == wc]["Yield_tons_per_hectare"]
        results.append({
            "weather": wc,
            "min": round(float(subset.min()), 2),
            "q1": round(float(subset.quantile(0.25)), 2),
            "median": round(float(subset.median()), 2),
            "q3": round(float(subset.quantile(0.75)), 2),
            "max": round(float(subset.max()), 2),
            "mean": round(float(subset.mean()), 2),
            "count": int(len(subset)),
        })
    return sorted(results, key=lambda x: -x["mean"])


def get_harvest_distribution(df: pd.DataFrame) -> List[Dict]:
    """Get days to harvest distribution by crop."""
    results = []
    for crop in sorted(df["Crop"].unique()):
        subset = df[df["Crop"] == crop]["Days_to_Harvest"]
        results.append({
            "crop": crop,
            "avg_days": round(float(subset.mean()), 0),
            "min_days": int(subset.min()),
            "max_days": int(subset.max()),
            "count": int(len(subset)),
        })
    return results


def get_comparison_data(df: pd.DataFrame, dimension: str, value_a: str, value_b: str) -> Dict:
    """Get comparative statistics for two groups."""
    df_a = df[df[dimension] == value_a]
    df_b = df[df[dimension] == value_b]

    def compute_stats(subset: pd.DataFrame) -> Dict:
        return {
            "count": int(len(subset)),
            "avg_yield": round(float(subset["Yield_tons_per_hectare"].mean()), 2) if len(subset) > 0 else 0,
            "avg_rainfall": round(float(subset["Rainfall_mm"].mean()), 1) if len(subset) > 0 else 0,
            "avg_temperature": round(float(subset["Temperature_Celsius"].mean()), 1) if len(subset) > 0 else 0,
            "avg_days_harvest": round(float(subset["Days_to_Harvest"].mean()), 0) if len(subset) > 0 else 0,
            "median_yield": round(float(subset["Yield_tons_per_hectare"].median()), 2) if len(subset) > 0 else 0,
            "std_yield": round(float(subset["Yield_tons_per_hectare"].std()), 2) if len(subset) > 0 else 0,
            "min_yield": round(float(subset["Yield_tons_per_hectare"].min()), 2) if len(subset) > 0 else 0,
            "max_yield": round(float(subset["Yield_tons_per_hectare"].max()), 2) if len(subset) > 0 else 0,
            "fertilizer_pct": round(float(subset["Fertilizer_Used"].sum() / len(subset) * 100), 1) if len(subset) > 0 else 0,
            "irrigation_pct": round(float(subset["Irrigation_Used"].sum() / len(subset) * 100), 1) if len(subset) > 0 else 0,
        }

    return {
        "dimension": dimension,
        "group_a": {"name": value_a, **compute_stats(df_a)},
        "group_b": {"name": value_b, **compute_stats(df_b)},
    }


def get_full_data(df: pd.DataFrame, page: int = 1, per_page: int = 50, sort_by: str = None, sort_order: str = "asc") -> Dict:
    """Get paginated data for the data table."""
    if sort_by and sort_by in df.columns:
        df = df.sort_values(sort_by, ascending=(sort_order == "asc"))

    total = len(df)
    start = (page - 1) * per_page
    end = start + per_page
    page_data = df.iloc[start:end]

    records = []
    for _, row in page_data.iterrows():
        records.append({
            "Region": str(row["Region"]),
            "Soil_Type": str(row["Soil_Type"]),
            "Crop": str(row["Crop"]),
            "Rainfall_mm": round(float(row["Rainfall_mm"]), 1),
            "Temperature_Celsius": round(float(row["Temperature_Celsius"]), 1),
            "Fertilizer_Used": bool(row["Fertilizer_Used"]),
            "Irrigation_Used": bool(row["Irrigation_Used"]),
            "Weather_Condition": str(row["Weather_Condition"]),
            "Days_to_Harvest": int(row["Days_to_Harvest"]),
            "Yield_tons_per_hectare": round(float(row["Yield_tons_per_hectare"]), 2),
        })

    return {
        "data": records,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": (total + per_page - 1) // per_page,
    }
