"""FastAPI backend for AgriMind (HACKIGNITE PS02)."""
from __future__ import annotations

import json
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional, Tuple

from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from analytics_engine import AgriAnalyticsEngine
from data_loader import CROP_PERISHABILITY, MARKET_COORDINATES, MARKET_LOCATIONS, AgriDataStore
from ml_engine import PriceForecastEngine

app = FastAPI(
    title="AgriMind PS02 API",
    description="Agricultural Supply-Demand Mismatch & Price Volatility Prediction Engine",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

store = AgriDataStore()
forecaster = PriceForecastEngine(store)
analytics = AgriAnalyticsEngine(store, forecaster)


class SellStoreTransportRequest(BaseModel):
    commodity: str = "Onion"
    quantity_quintals: float = Field(50.0, gt=0)
    current_market: str = "Hubballi"
    current_price: Optional[float] = None
    predicted_future_price: Optional[float] = None
    storage_available_quintals: float = Field(50.0, ge=0)
    storage_cost_per_quintal_day: float = Field(4.5, ge=0)
    storage_days: int = Field(7, ge=1, le=60)
    handling_cost_per_quintal: float = Field(25.0, ge=0)
    local_transport_cost: float = Field(750.0, ge=0)
    other_expenses: float = Field(0.0, ge=0)
    expected_spoilage_pct: Optional[float] = None


class PerishabilityRequest(BaseModel):
    commodity: str = "Tomato"
    quantity_quintals: float = Field(40.0, gt=0)
    source_market: str = "Hubballi"
    harvest_date: Optional[str] = None
    storage_condition: str = "ambient"
    transit_hours: Optional[float] = None


class DigitalTwinRequest(BaseModel):
    commodity: str = "Onion"
    target_market: str = "Hubballi"
    markets: Optional[List[str]] = None
    arrival_change_pct: float = 30.0
    demand_change_pct: float = 0.0
    storage_reduction_pct: float = 0.0
    transport_increase_pct: float = 0.0
    market_disruption: bool = False


class FarmerProfitRequest(BaseModel):
    commodity: str = "Onion"
    quantity_quintals: float = Field(45.0, gt=0)
    current_location: str = "Hubballi"
    harvest_date: Optional[str] = None
    grade: str = "A"
    storage_available_quintals: float = Field(30.0, ge=0)
    transport_budget: float = Field(25000.0, ge=0)
    max_distance_km: float = Field(600.0, gt=0)


class FarmerLoadItem(BaseModel):
    name: str
    location: str
    commodity: str
    quantity_quintals: float = Field(..., gt=0)
    destination_market: str


class CollectiveTransportRequest(BaseModel):
    vehicle_capacity_quintals: float = Field(100.0, gt=0)
    shared_vehicle_cost: float = Field(6500.0, ge=0)
    farmers: List[FarmerLoadItem]


class MLPredictRequest(BaseModel):
    commodity: str = Field("Onion", min_length=1)
    market: str = Field("Hubballi", min_length=1)
    target_date: Optional[str] = None
    arrival_quantity: Optional[float] = Field(None, ge=0)
    recent_prices: Optional[List[float]] = Field(None, min_length=14)


@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "records_loaded": int(len(store.merged_df)),
        "crops_count": int(len(store.crops_df)),
        "markets_count": int(len(store.markets_df)),
    }


@app.get("/api/metadata")
def get_metadata() -> Dict[str, Any]:
    crops = store.crops_df.to_dict(orient="records")
    markets = []
    for _, row in store.markets_df.iterrows():
        m = row.to_dict()
        loc = MARKET_LOCATIONS.get(m["market"], {})
        m["market_name"] = loc.get("market_name", m["market"])
        m["address"] = loc.get("address", "")
        m["category"] = loc.get("category", "APMC Wholesale Market")
        m["verified"] = bool(loc.get("verified", False))
        m["lat"] = loc.get("lat")
        m["lng"] = loc.get("lng")
        markets.append(m)
    return {
        "crops": crops,
        "markets": markets,
        "perishability_defaults": CROP_PERISHABILITY,
    }


@app.post("/api/data/upload")
async def upload_csv(file: UploadFile = File(...)) -> Dict[str, Any]:
    try:
        content = await file.read()
        summary = store.ingest_csv(content, file.filename or "uploaded.csv")
        forecaster.invalidate_cache()
        return {"status": "success", "summary": summary}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/forecast")
def get_forecast(
    commodity: str = Query("Onion"),
    market: str = Query("Hubballi"),
    horizon_days: int = Query(7, ge=1, le=30),
    history_days: int = Query(90, ge=30, le=365),
) -> Dict[str, Any]:
    try:
        return forecaster.forecast(commodity, market, horizon_days=horizon_days, history_days=history_days)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/supply-demand")
def get_supply_demand(commodity: str = Query("Onion")) -> Dict[str, Any]:
    return analytics.get_supply_demand_overview(commodity)


@app.post("/api/decision/sell-store-transport")
def post_sell_store_transport(req: SellStoreTransportRequest) -> Dict[str, Any]:
    try:
        return analytics.evaluate_sell_store_transport(req.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/perishability/analyze")
def post_perishability(req: PerishabilityRequest) -> Dict[str, Any]:
    try:
        return analytics.analyze_perishability(req.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/digital-twin/simulate")
def post_digital_twin(req: DigitalTwinRequest) -> Dict[str, Any]:
    try:
        return analytics.simulate_digital_twin(req.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/saturation/alerts")
def get_saturation_alerts(commodity: str = Query("Onion")) -> Dict[str, Any]:
    return analytics.get_saturation_alerts(commodity)


@app.post("/api/farmer/profit-intelligence")
def post_farmer_profit(req: FarmerProfitRequest) -> Dict[str, Any]:
    try:
        return analytics.get_farmer_profit_intelligence(req.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/transport/collective-optimize")
def post_collective_transport(req: CollectiveTransportRequest) -> Dict[str, Any]:
    try:
        return analytics.optimize_collective_transport(req.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/explainable-ai")
def get_explainable_ai(
    commodity: str = Query("Onion"),
    market: str = Query("Hubballi"),
    quantity_quintals: float = Query(50.0, gt=0),
) -> Dict[str, Any]:
    try:
        return analytics.get_explainable_recommendation(commodity, market, quantity_qtl=quantity_quintals)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/redistribution/opportunities")
def get_redistribution(
    commodity: str = Query("Onion"),
    vehicle_capacity_tonnes: float = Query(15.0, gt=0),
) -> Dict[str, Any]:
    return analytics.detect_redistribution_opportunities(commodity, vehicle_capacity_tonnes=vehicle_capacity_tonnes)


@app.get("/api/data-quality")
def get_data_quality(commodity: Optional[str] = Query(None)) -> Dict[str, Any]:
    return analytics.get_data_quality_report(commodity)


@app.get("/api/ml/metrics")
def get_ml_metrics() -> Dict[str, Any]:
    meta = forecaster.get_model_metadata()
    if not meta:
        raise HTTPException(status_code=404, detail="Model evaluation metadata not found.")
    return meta


@app.post("/api/ml/predict")
def predict_ml_price(req: MLPredictRequest) -> Dict[str, Any]:
    try:
        return forecaster.predict_single(
            commodity=req.commodity,
            market=req.market,
            target_date=req.target_date,
            arrival_quantity=req.arrival_quantity,
            recent_prices=req.recent_prices,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Invalid prediction input: {exc}") from exc


_OSRM_ROUTE_CACHE: Dict[Tuple[str, str], Dict[str, Any]] = {}


@app.get("/api/routing/road-route")
def get_road_route(
    source_market: str = Query(...),
    destination_market: str = Query(...),
) -> Dict[str, Any]:
    """Fetch verified road-based OSRM driving route between two verified APMC markets."""
    if source_market.strip().lower() == destination_market.strip().lower():
        raise HTTPException(
            status_code=400,
            detail=f"Source and destination markets cannot be identical ({source_market}).",
        )

    src = MARKET_LOCATIONS.get(source_market)
    dst = MARKET_LOCATIONS.get(destination_market)
    if not src or not dst:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown market record: {source_market if not src else destination_market}.",
        )
    if not src.get("verified") or src.get("lat") is None or src.get("lng") is None:
        raise HTTPException(
            status_code=422,
            detail=f"Location verification warning: '{source_market}' ({src.get('market_name')}) lacks verified APMC coordinates.",
        )
    if not dst.get("verified") or dst.get("lat") is None or dst.get("lng") is None:
        raise HTTPException(
            status_code=422,
            detail=f"Location verification warning: '{destination_market}' ({dst.get('market_name')}) lacks verified APMC coordinates.",
        )

    cache_key = (source_market, destination_market)
    if cache_key in _OSRM_ROUTE_CACHE:
        return _OSRM_ROUTE_CACHE[cache_key]

    osrm_url = (
        f"https://router.project-osrm.org/route/v1/driving/"
        f"{src['lng']},{src['lat']};{dst['lng']},{dst['lat']}"
        f"?overview=full&geometries=geojson"
    )
    try:
        req = urllib.request.Request(osrm_url, headers={"User-Agent": "AgriMind-GIS/1.0"})
        with urllib.request.urlopen(req, timeout=10) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Road routing service (OSRM) unavailable for {source_market} -> {destination_market}: {exc}",
        ) from exc

    routes = payload.get("routes") or []
    if payload.get("code") != "Ok" or not routes:
        raise HTTPException(
            status_code=502,
            detail=f"OSRM returned no valid road route for {source_market} -> {destination_market}.",
        )

    route = routes[0]
    coords_lon_lat = route["geometry"]["coordinates"]
    # Convert GeoJSON [lng, lat] -> Leaflet [lat, lng]
    geometry_lat_lng = [[pt[1], pt[0]] for pt in coords_lon_lat]
    result = {
        "source_market": source_market,
        "destination_market": destination_market,
        "source_market_name": src["market_name"],
        "destination_market_name": dst["market_name"],
        "source_coords": [src["lat"], src["lng"]],
        "destination_coords": [dst["lat"], dst["lng"]],
        "road_distance_km": round(float(route["distance"]) / 1000.0, 2),
        "travel_duration_minutes": round(float(route["duration"]) / 60.0, 1),
        "routing_provider": "OSRM (OpenStreetMap Driving Profile)",
        "geometry": geometry_lat_lng,
    }
    _OSRM_ROUTE_CACHE[cache_key] = result
    return result
