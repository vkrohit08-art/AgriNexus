"""Real-time weather monitoring, 7-day forecast, and crop protection alert engine."""
from __future__ import annotations

import json
import logging
import os
import smtplib
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from email.message import EmailMessage
from typing import Any, Dict, List, Optional, Tuple

from data_loader import CROP_PERISHABILITY, MARKET_COORDINATES

logger = logging.getLogger("agrimind.weather")

_WEATHER_CACHE: Dict[Tuple[float, float], Tuple[float, Dict[str, Any]]] = {}
_WEATHER_CACHE_LOCK = threading.Lock()
_CACHE_TTL_SECONDS = 600  # 10 minutes

WMO_WEATHER_CODES: Dict[int, str] = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    66: "Light freezing rain",
    67: "Heavy freezing rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail",
}


def resolve_coordinates(location_name: str, lat: Optional[float] = None, lng: Optional[float] = None) -> Tuple[float, float, str]:
    """Resolve coordinates from explicit lat/lng or verified Karnataka APMC market coordinates."""
    if lat is not None and lng is not None:
        return round(float(lat), 4), round(float(lng), 4), location_name or "Registered Farm"
    for key, coords in MARKET_COORDINATES.items():
        if key.casefold() == (location_name or "").strip().casefold():
            return round(coords[0], 4), round(coords[1], 4), key
    default_coords = MARKET_COORDINATES.get("Hubballi", (15.3937, 75.0922))
    return round(default_coords[0], 4), round(default_coords[1], 4), location_name or "Hubballi"


def fetch_live_weather(lat: float, lng: float, location_name: str = "") -> Dict[str, Any]:
    """Fetch real-time weather and 7-day forecast from Open-Meteo."""
    cache_key = (round(lat, 3), round(lng, 3))
    now = time.monotonic()
    with _WEATHER_CACHE_LOCK:
        cached = _WEATHER_CACHE.get(cache_key)
        if cached and now - cached[0] < _CACHE_TTL_SECONDS:
            result = dict(cached[1])
            if location_name:
                result["location_name"] = location_name
            return result

    params = urllib.parse.urlencode({
        "latitude": lat,
        "longitude": lng,
        "current": "temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m",
        "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max",
        "forecast_days": 7,
        "timezone": "auto",
    })
    url = f"https://api.open-meteo.com/v1/forecast?{params}"
    req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": "AgriNexus/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError) as exc:
        logger.error("Weather API fetch failed for (%s, %s): %s", lat, lng, exc)
        raise RuntimeError(f"Weather service unavailable: {exc}") from exc

    cur = raw.get("current") or {}
    daily = raw.get("daily") or {}
    dates = daily.get("time") or []
    codes = daily.get("weather_code") or []
    t_max = daily.get("temperature_2m_max") or []
    t_min = daily.get("temperature_2m_min") or []
    precip_sum = daily.get("precipitation_sum") or []
    precip_prob = daily.get("precipitation_probability_max") or []
    wind_max = daily.get("wind_speed_10m_max") or []

    forecast: List[Dict[str, Any]] = []
    for idx, day in enumerate(dates):
        wcode = int(codes[idx]) if idx < len(codes) and codes[idx] is not None else 0
        forecast.append({
            "date": day,
            "weather_code": wcode,
            "condition": WMO_WEATHER_CODES.get(wcode, "Variable conditions"),
            "temp_max_c": float(t_max[idx]) if idx < len(t_max) and t_max[idx] is not None else None,
            "temp_min_c": float(t_min[idx]) if idx < len(t_min) and t_min[idx] is not None else None,
            "precipitation_mm": float(precip_sum[idx]) if idx < len(precip_sum) and precip_sum[idx] is not None else 0.0,
            "rain_probability_pct": int(precip_prob[idx]) if idx < len(precip_prob) and precip_prob[idx] is not None else 0,
            "wind_speed_max_kmh": float(wind_max[idx]) if idx < len(wind_max) and wind_max[idx] is not None else 0.0,
        })

    cur_code = int(cur.get("weather_code") or 0)
    today_prob = forecast[0]["rain_probability_pct"] if forecast else 0
    parsed = {
        "provider": "Open-Meteo",
        "location_name": location_name or f"{lat}, {lng}",
        "latitude": lat,
        "longitude": lng,
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "current": {
            "temperature_c": cur.get("temperature_2m"),
            "humidity_pct": cur.get("relative_humidity_2m"),
            "precipitation_mm": cur.get("precipitation", 0.0),
            "rain_probability_pct": today_prob,
            "wind_speed_kmh": cur.get("wind_speed_10m"),
            "weather_code": cur_code,
            "condition": WMO_WEATHER_CODES.get(cur_code, "Clear"),
        },
        "forecast_7_days": forecast,
    }
    with _WEATHER_CACHE_LOCK:
        _WEATHER_CACHE[cache_key] = (now, parsed)
    return dict(parsed)


def evaluate_weather_risk(
    weather_data: Dict[str, Any],
    commodity: str = "Onion",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> Dict[str, Any]:
    """Classify weather risk into Green/Yellow/Orange/Red and generate crop protection advice."""
    forecast = weather_data.get("forecast_7_days") or []
    current = weather_data.get("current") or {}

    window_days = forecast
    if start_date and end_date:
        filtered = [d for d in forecast if start_date[:10] <= d["date"] <= end_date[:10]]
        if filtered:
            window_days = filtered

    max_rain_mm = max((d.get("precipitation_mm") or 0.0 for d in window_days), default=0.0)
    total_rain_mm = sum((d.get("precipitation_mm") or 0.0 for d in window_days), 0.0)
    max_rain_prob = max((d.get("rain_probability_pct") or 0 for d in window_days), default=0)
    max_wind = max((d.get("wind_speed_max_kmh") or 0.0 for d in window_days), default=0.0)
    max_temp = max((d.get("temp_max_c") or 0.0 for d in window_days), default=0.0)
    has_storm_code = any(d.get("weather_code") in {65, 67, 82, 95, 96, 99} for d in window_days)
    humidity = float(current.get("humidity_pct") or 50.0)

    severity_rank = {"Green": 0, "Yellow": 1, "Orange": 2, "Red": 3}
    level = "Green"
    risks: List[Dict[str, str]] = []

    def bump(new_level: str, risk_type: str, detail: str) -> None:
        nonlocal level
        if severity_rank[new_level] > severity_rank[level]:
            level = new_level
        risks.append({"level": new_level, "type": risk_type, "detail": detail})

    # Rainfall & Flood checks
    if max_rain_mm >= 50.0 or total_rain_mm >= 90.0:
        bump("Red", "Flood & Heavy Rainfall", f"Extreme rainfall forecast (up to {max_rain_mm:.1f} mm/day, {total_rain_mm:.1f} mm total).")
    elif max_rain_mm >= 25.0 or (max_rain_prob >= 75 and max_rain_mm >= 12.0):
        bump("Orange", "Heavy Rainfall", f"Heavy rain expected ({max_rain_mm:.1f} mm/day, {max_rain_prob}% probability).")
    elif max_rain_mm >= 10.0 or max_rain_prob >= 55:
        bump("Yellow", "Moderate Rain", f"Rain showers possible ({max_rain_mm:.1f} mm/day, {max_rain_prob}% probability).")

    # Storm & Wind checks
    if has_storm_code or max_wind >= 55.0:
        bump("Red", "Storm & Severe Winds", f"Severe storm / gale winds forecast (up to {max_wind:.1f} km/h).")
    elif max_wind >= 38.0:
        bump("Orange", "Strong Winds", f"Strong winds forecast (up to {max_wind:.1f} km/h).")
    elif max_wind >= 25.0:
        bump("Yellow", "Gusty Winds", f"Elevated wind speeds (up to {max_wind:.1f} km/h).")

    # Extreme Heat & Drought checks
    if max_temp >= 42.0:
        bump("Red", "Extreme Heatwave", f"Extreme heat forecast (up to {max_temp:.1f}°C).")
    elif max_temp >= 38.0:
        bump("Orange", "High Heat Stress", f"High temperatures forecast (up to {max_temp:.1f}°C).")
    elif max_temp >= 35.0:
        bump("Yellow", "Elevated Heat", f"Warm conditions (up to {max_temp:.1f}°C).")

    if len(window_days) >= 5 and total_rain_mm < 1.0 and max_temp >= 34.0 and humidity < 35.0:
        bump("Yellow", "Dry / Drought Risk", "Zero rainfall forecast with high temperature and low humidity.")

    # Crop-specific protection recommendations
    perish = CROP_PERISHABILITY.get(commodity, {})
    tier = perish.get("perishability_tier", "MEDIUM")
    recommendations: List[str] = []

    risk_types = {r["type"] for r in risks}
    if any("Rain" in rt or "Flood" in rt for rt in risk_types):
        recommendations.append("Improve field drainage channels and clear waterlogging outlets immediately.")
        recommendations.append(f"Move harvested {commodity} to elevated, dry, covered storage and use waterproof tarpaulins.")
        if tier == "HIGH":
            recommendations.append(f"{commodity} is highly perishable — prioritize early collection or cold-chain dispatch before peak rainfall.")
    if any("Wind" in rt or "Storm" in rt for rt in risk_types):
        recommendations.append("Secure temporary storage sheds, shade nets, and staking supports for standing crops.")
        recommendations.append("Avoid open-bed truck transport during peak wind gusts to prevent physical crop bruising.")
    if any("Heat" in rt for rt in risk_types):
        recommendations.append("Schedule irrigation during early morning or late evening to reduce heat stress.")
        recommendations.append(f"Keep harvested {commodity} shaded from direct sunlight and ensure ventilated storage.")
    if "Dry / Drought Risk" in risk_types:
        recommendations.append("Apply organic mulching to retain soil moisture and prioritize drip irrigation.")

    if not recommendations:
        recommendations.append(f"Weather conditions are normal for {commodity}. Continue standard harvest and storage practices.")

    status_map = {
        "Green": "Safe",
        "Yellow": "Weather Warning",
        "Orange": "High Risk",
        "Red": "High Risk",
    }
    return {
        "alert_level": level,
        "transaction_status": status_map[level],
        "headline": risks[0]["detail"] if risks else "Normal weather conditions forecast for your farm location.",
        "risks": risks,
        "recommendations": recommendations,
        "metrics_summary": {
            "max_rain_mm": round(max_rain_mm, 1),
            "total_rain_mm": round(total_rain_mm, 1),
            "max_rain_prob_pct": max_rain_prob,
            "max_wind_kmh": round(max_wind, 1),
            "max_temp_c": round(max_temp, 1),
        },
    }


def send_optional_email(to_email: str, subject: str, body: str) -> Tuple[str, str]:
    """Send email notification if SMTP settings exist in backend/.env."""
    host = os.environ.get("SMTP_HOST", "").strip()
    port = int(os.environ.get("SMTP_PORT", "587").strip() or "587")
    user = os.environ.get("SMTP_USER", "").strip()
    password = os.environ.get("SMTP_PASSWORD", "").strip()
    from_addr = os.environ.get("SMTP_FROM", user).strip()
    if not host or not to_email:
        return "not_configured", "Email not sent: SMTP_HOST or recipient email not configured."
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = from_addr or "noreply@agrinexus.local"
    msg["To"] = to_email
    msg.set_content(body)
    try:
        with smtplib.SMTP(host, port, timeout=10) as server:
            server.starttls()
            if user and password:
                server.login(user, password)
            server.send_message(msg)
        return "sent", "Email notification delivered."
    except Exception as exc:
        logger.warning("Email send failed: %s", exc)
        return "failed", f"Email failed: {str(exc)[:180]}"
