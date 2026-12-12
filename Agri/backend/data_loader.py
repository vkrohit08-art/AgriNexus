"""Data loader, cleaner, and provenance manager for AgriMind."""
from __future__ import annotations

import io
import math
import os
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import pandas as pd

DATA_DIR = Path(os.environ.get("AGRIMIND_DATA_DIR", Path(__file__).resolve().parent.parent))

# Verified Karnataka APMC / Wholesale Vegetable Market locations (from OpenStreetMap Nominatim)
MARKET_LOCATIONS: Dict[str, Dict[str, Any]] = {
    "Hubballi": {
        "market_name": "Hubballi APMC Wholesale Market (Amaragol)",
        "address": "Pune-Bengaluru Road, Navanagar, Amaragol, Hubballi, Dharwad, Karnataka 580025",
        "lat": 15.3936714,
        "lng": 75.0921536,
        "category": "APMC Wholesale Vegetable & Commodity Market",
        "verified": True,
        "verification_source": "OpenStreetMap Nominatim APMC POI",
    },
    "Bengaluru": {
        "market_name": "Yeshwanthpur APMC Wholesale Market",
        "address": "R K Road, Shankar Nagar, Yeshwanthpur, Bengaluru, Karnataka 560022",
        "lat": 13.0159579,
        "lng": 77.5451162,
        "category": "APMC Wholesale Vegetable & Commodity Market",
        "verified": True,
        "verification_source": "OpenStreetMap Nominatim APMC POI",
    },
    "Belagavi": {
        "market_name": "Belagavi APMC Market Yard",
        "address": "APMC Market Yard, SH 140, Sadashiv Nagar, Belagavi, Karnataka 590001",
        "lat": 15.8869592,
        "lng": 74.5029607,
        "category": "APMC Wholesale Vegetable & Commodity Market",
        "verified": True,
        "verification_source": "OpenStreetMap Nominatim APMC POI",
    },
    "Davanagere": {
        "market_name": "Davanagere APMC Wholesale Vegetable Market",
        "address": "SH 76, K.B. Extension, Davanagere, Karnataka 577002",
        "lat": 14.4618879,
        "lng": 75.9314156,
        "category": "APMC Wholesale Vegetable Market",
        "verified": True,
        "verification_source": "OpenStreetMap Nominatim APMC POI",
    },
    "Shivamogga": {
        "market_name": "Shivamogga APMC Vegetable Market",
        "address": "100 Ft Ring Road, Shivamogga, Karnataka 577201",
        "lat": 13.9479978,
        "lng": 75.5511904,
        "category": "APMC Wholesale Vegetable Market",
        "verified": True,
        "verification_source": "OpenStreetMap Nominatim APMC POI",
    },
    "Vijayapura": {
        "market_name": "Vijayapura APMC Market",
        "address": "Agricultural Produce Marketing Committee, Vijayapura, Karnataka 586101",
        "lat": 16.8364091,
        "lng": 75.7239732,
        "category": "APMC Wholesale Agricultural Market",
        "verified": True,
        "verification_source": "OpenStreetMap Nominatim APMC POI",
    },
    "Ballari": {
        "market_name": "Ballari APMC Market Yard",
        "address": "APMC Road, Ballari, Karnataka 583102",
        "lat": 15.1272686,
        "lng": 76.9199053,
        "category": "APMC Wholesale Agricultural Market",
        "verified": True,
        "verification_source": "OpenStreetMap Nominatim APMC POI",
    },
    "Mysuru": {
        "market_name": "Mysuru APMC (Unverified)",
        "address": "APMC Bandipalya, Mysuru, Karnataka (POI coordinates unverified)",
        "lat": None,
        "lng": None,
        "category": "APMC Wholesale Market",
        "verified": False,
        "verification_source": "Unverified — exact APMC POI not confirmed",
    },
    "Kalaburagi": {
        "market_name": "Kalaburagi APMC (Unverified)",
        "address": "Nehru Gunj APMC, Kalaburagi, Karnataka (POI coordinates unverified)",
        "lat": None,
        "lng": None,
        "category": "APMC Wholesale Market",
        "verified": False,
        "verification_source": "Unverified — exact APMC POI not confirmed",
    },
    "Kolar": {
        "market_name": "Kolar APMC (Unverified)",
        "address": "Kolar Tomato & Vegetable Market, Karnataka (POI coordinates unverified)",
        "lat": None,
        "lng": None,
        "category": "APMC Wholesale Vegetable Market",
        "verified": False,
        "verification_source": "Unverified — exact APMC POI not confirmed",
    },
}

MARKET_COORDINATES: Dict[str, Tuple[float, float]] = {
    k: (v["lat"], v["lng"])
    for k, v in MARKET_LOCATIONS.items()
    if v["verified"] and v["lat"] is not None and v["lng"] is not None
}

# Crop-specific perishability parameters (used when not overridden by user/backend)
CROP_PERISHABILITY: Dict[str, Dict[str, Any]] = {
    "Tomato": {"shelf_life_days": 5, "daily_spoilage_ambient_pct": 8.5, "daily_spoilage_cold_pct": 2.2, "transit_spoilage_per_100km_pct": 1.8, "perishability_tier": "HIGH"},
    "Green Chilli": {"shelf_life_days": 7, "daily_spoilage_ambient_pct": 6.5, "daily_spoilage_cold_pct": 1.8, "transit_spoilage_per_100km_pct": 1.4, "perishability_tier": "HIGH"},
    "Onion": {"shelf_life_days": 30, "daily_spoilage_ambient_pct": 1.4, "daily_spoilage_cold_pct": 0.4, "transit_spoilage_per_100km_pct": 0.5, "perishability_tier": "MEDIUM"},
    "Potato": {"shelf_life_days": 45, "daily_spoilage_ambient_pct": 1.1, "daily_spoilage_cold_pct": 0.3, "transit_spoilage_per_100km_pct": 0.4, "perishability_tier": "MEDIUM"},
    "Sugarcane": {"shelf_life_days": 4, "daily_spoilage_ambient_pct": 7.0, "daily_spoilage_cold_pct": 3.5, "transit_spoilage_per_100km_pct": 1.5, "perishability_tier": "HIGH"},
    "Cotton": {"shelf_life_days": 180, "daily_spoilage_ambient_pct": 0.15, "daily_spoilage_cold_pct": 0.1, "transit_spoilage_per_100km_pct": 0.1, "perishability_tier": "LOW"},
    "Rice": {"shelf_life_days": 365, "daily_spoilage_ambient_pct": 0.08, "daily_spoilage_cold_pct": 0.05, "transit_spoilage_per_100km_pct": 0.05, "perishability_tier": "LOW"},
    "Maize": {"shelf_life_days": 180, "daily_spoilage_ambient_pct": 0.12, "daily_spoilage_cold_pct": 0.06, "transit_spoilage_per_100km_pct": 0.08, "perishability_tier": "LOW"},
    "Ragi": {"shelf_life_days": 365, "daily_spoilage_ambient_pct": 0.06, "daily_spoilage_cold_pct": 0.04, "transit_spoilage_per_100km_pct": 0.05, "perishability_tier": "LOW"},
    "Jowar": {"shelf_life_days": 270, "daily_spoilage_ambient_pct": 0.10, "daily_spoilage_cold_pct": 0.05, "transit_spoilage_per_100km_pct": 0.06, "perishability_tier": "LOW"},
    "Tur": {"shelf_life_days": 240, "daily_spoilage_ambient_pct": 0.10, "daily_spoilage_cold_pct": 0.05, "transit_spoilage_per_100km_pct": 0.06, "perishability_tier": "LOW"},
    "Bengal Gram": {"shelf_life_days": 240, "daily_spoilage_ambient_pct": 0.10, "daily_spoilage_cold_pct": 0.05, "transit_spoilage_per_100km_pct": 0.06, "perishability_tier": "LOW"},
    "Green Gram": {"shelf_life_days": 210, "daily_spoilage_ambient_pct": 0.12, "daily_spoilage_cold_pct": 0.06, "transit_spoilage_per_100km_pct": 0.07, "perishability_tier": "LOW"},
    "Groundnut": {"shelf_life_days": 150, "daily_spoilage_ambient_pct": 0.18, "daily_spoilage_cold_pct": 0.08, "transit_spoilage_per_100km_pct": 0.10, "perishability_tier": "LOW"},
    "Soybean": {"shelf_life_days": 180, "daily_spoilage_ambient_pct": 0.15, "daily_spoilage_cold_pct": 0.07, "transit_spoilage_per_100km_pct": 0.08, "perishability_tier": "LOW"},
}


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Compute approximate road distance (1.25x straight-line haversine) in km."""
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return round(2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a)) * 1.25, 1)


class AgriDataStore:
    """In-memory store backed by the PS02 CSV files and user CSV uploads."""

    def __init__(self, data_dir: Path = DATA_DIR) -> None:
        self.data_dir = data_dir
        self.crops_df = pd.read_csv(data_dir / "crop_master.csv")
        self.markets_df = pd.read_csv(data_dir / "market_master.csv")
        self.transport_df = pd.read_csv(data_dir / "transport_cost_assumptions_SIMULATED.csv")
        self.demand_df = pd.read_csv(data_dir / "market_demand_assumptions_SIMULATED.csv")
        self.storage_df = pd.read_csv(data_dir / "market_storage_assumptions_SIMULATED.csv")
        self.sources_df = pd.read_csv(data_dir / "data_source_register.csv")

        prices_path = data_dir / "all_crops_market_prices_SIMULATED.csv"
        arrivals_path = data_dir / "all_crops_market_arrivals_SIMULATED.csv"

        self.prices_raw_df = pd.read_csv(prices_path)
        self.arrivals_raw_df = pd.read_csv(arrivals_path)
        self._build_clean_merged()
        self.upload_history: List[Dict[str, Any]] = []

    def _build_clean_merged(self) -> None:
        p = self.prices_raw_df.copy()
        a = self.arrivals_raw_df.copy()

        p["date"] = pd.to_datetime(p["date"], errors="coerce")
        a["date"] = pd.to_datetime(a["date"], errors="coerce")

        # Unit standardization: convert arrival_quantity to tonnes if unit is quintal/kg
        if "arrival_unit" in a.columns:
            unit_lower = a["arrival_unit"].astype(str).str.lower()
            a.loc[unit_lower.str.contains("quintal"), "arrival_quantity"] = a.loc[
                unit_lower.str.contains("quintal"), "arrival_quantity"
            ] / 10.0
            a.loc[unit_lower.str.contains("kg"), "arrival_quantity"] = a.loc[
                unit_lower.str.contains("kg"), "arrival_quantity"
            ] / 1000.0
            a["arrival_unit"] = "tonnes"

        # Drop invalid dates and deduplicate on (date, market, commodity)
        p = p.dropna(subset=["date", "market", "commodity"]).drop_duplicates(
            subset=["date", "market", "commodity"], keep="last"
        )
        a = a.dropna(subset=["date", "market", "commodity"]).drop_duplicates(
            subset=["date", "market", "commodity"], keep="last"
        )

        # Preserve missing arrivals as NaN; validate positive prices
        for col in ["min_price_rs_per_quintal", "max_price_rs_per_quintal", "modal_price_rs_per_quintal"]:
            if col in p.columns:
                p[col] = pd.to_numeric(p[col], errors="coerce")
                p.loc[p[col] <= 0, col] = np.nan

        if "arrival_quantity" in a.columns:
            a["arrival_quantity"] = pd.to_numeric(a["arrival_quantity"], errors="coerce")
            a.loc[a["arrival_quantity"] < 0, "arrival_quantity"] = np.nan

        merged = pd.merge(
            p,
            a[["date", "market", "commodity", "arrival_quantity", "arrival_unit"]],
            on=["date", "market", "commodity"],
            how="outer",
        )
        merged["data_status"] = merged["data_status"].fillna("SIMULATED_NOT_OFFICIAL")
        merged = merged.sort_values(["commodity", "market", "date"]).reset_index(drop=True)
        self.merged_df = merged

    def get_series(self, commodity: str, market: str) -> pd.DataFrame:
        df = self.merged_df[
            (self.merged_df["commodity"].str.lower() == commodity.lower())
            & (self.merged_df["market"].str.lower() == market.lower())
        ].copy()
        return df.sort_values("date").reset_index(drop=True)

    def get_transport_cost(self, source: str, destination: str) -> Dict[str, Any]:
        if source.lower() == destination.lower():
            return {"cost_per_quintal": 0.0, "distance_km": 0.0, "data_status": "SAME_MARKET"}
        row = self.transport_df[
            (self.transport_df["source_market"].str.lower() == source.lower())
            & (self.transport_df["destination_market"].str.lower() == destination.lower())
        ]
        s_coord = MARKET_COORDINATES.get(source)
        d_coord = MARKET_COORDINATES.get(destination)
        # Never invent a distance from fallback coordinates. Identical
        # fallbacks made unrelated districts appear to have the same distance.
        dist = (
            haversine_km(s_coord[0], s_coord[1], d_coord[0], d_coord[1])
            if s_coord and d_coord
            else None
        )
        if not row.empty:
            return {
                "cost_per_quintal": float(row.iloc[0]["estimated_transport_cost"]),
                "distance_km": dist,
                "data_status": str(row.iloc[0]["data_status"]),
            }
        # Fallback proportional to distance if pair not in matrix
        return {
            "cost_per_quintal": round(40.0 + dist * 0.45, 2) if dist is not None else 0.0,
            "distance_km": dist,
            "data_status": "DISTANCE_ESTIMATE" if dist is not None else "DISTANCE_UNAVAILABLE",
        }

    def get_demand(self, market: str, commodity: str) -> Dict[str, Any]:
        row = self.demand_df[
            (self.demand_df["market"].str.lower() == market.lower())
            & (self.demand_df["commodity"].str.lower() == commodity.lower())
        ]
        if not row.empty:
            return {
                "daily_demand_tonnes": float(row.iloc[0]["estimated_daily_demand"]),
                "data_status": str(row.iloc[0]["data_status"]),
            }
        return {"daily_demand_tonnes": 100.0, "data_status": "DEFAULT_FALLBACK"}

    def get_storage(self, market: str, commodity: str) -> Dict[str, Any]:
        row = self.storage_df[
            (self.storage_df["market"].str.lower() == market.lower())
            & (self.storage_df["commodity"].str.lower() == commodity.lower())
        ]
        if not row.empty:
            return {
                "storage_capacity_tonnes": float(row.iloc[0]["storage_capacity"]),
                "data_status": str(row.iloc[0]["data_status"]),
            }
        return {"storage_capacity_tonnes": 500.0, "data_status": "DEFAULT_FALLBACK"}

    def ingest_csv(self, file_bytes: bytes, filename: str, record_type: str = "auto") -> Dict[str, Any]:
        df = pd.read_csv(io.BytesIO(file_bytes))
        raw_rows = len(df)
        cols = [c.strip().lower() for c in df.columns]
        df.columns = cols

        required_base = {"date", "market", "commodity"}
        if not required_base.issubset(set(cols)):
            missing = sorted(required_base - set(cols))
            raise ValueError(f"Missing required columns: {', '.join(missing)}")

        df["date"] = pd.to_datetime(df["date"], errors="coerce")
        invalid_dates = int(df["date"].isna().sum())
        dups = int(df.duplicated(subset=["date", "market", "commodity"]).sum())
        df = df.dropna(subset=["date", "market", "commodity"]).drop_duplicates(
            subset=["date", "market", "commodity"], keep="last"
        )
        if "data_status" not in df.columns:
            df["data_status"] = "UPLOADED_USER_DATA"

        has_price = "modal_price_rs_per_quintal" in cols or "modal_price" in cols
        has_arrival = "arrival_quantity" in cols

        if "modal_price" in cols and "modal_price_rs_per_quintal" not in cols:
            df["modal_price_rs_per_quintal"] = df["modal_price"]
        if "min_price" in cols and "min_price_rs_per_quintal" not in cols:
            df["min_price_rs_per_quintal"] = df["min_price"]
        if "max_price" in cols and "max_price_rs_per_quintal" not in cols:
            df["max_price_rs_per_quintal"] = df["max_price"]

        if has_price:
            for c in ["min_price_rs_per_quintal", "max_price_rs_per_quintal", "modal_price_rs_per_quintal"]:
                if c not in df.columns:
                    df[c] = df["modal_price_rs_per_quintal"]
            self.prices_raw_df = pd.concat([self.prices_raw_df, df[self.prices_raw_df.columns.intersection(df.columns)]], ignore_index=True)

        if has_arrival:
            if "arrival_unit" not in df.columns:
                df["arrival_unit"] = "tonnes"
            self.arrivals_raw_df = pd.concat([self.arrivals_raw_df, df[self.arrivals_raw_df.columns.intersection(df.columns)]], ignore_index=True)

        if not has_price and not has_arrival:
            raise ValueError("CSV must contain either modal_price_rs_per_quintal (or modal_price) or arrival_quantity")

        self._build_clean_merged()
        summary = {
            "filename": filename,
            "rows_received": raw_rows,
            "rows_ingested": len(df),
            "invalid_dates_dropped": invalid_dates,
            "duplicates_removed": dups,
            "detected_fields": {
                "prices": has_price,
                "arrivals": has_arrival,
            },
            "data_status": "UPLOADED_USER_DATA",
        }
        self.upload_history.append(summary)
        return summary
