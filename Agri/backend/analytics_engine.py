"""Analytics & optimization engine for AgriMind's 10 innovation modules."""
from __future__ import annotations

import math
from datetime import datetime
from typing import Any, Dict, List, Optional

import numpy as np
import pandas as pd

from data_loader import CROP_PERISHABILITY, MARKET_COORDINATES, MARKET_LOCATIONS, AgriDataStore, haversine_km
from ml_engine import PriceForecastEngine


class AgriAnalyticsEngine:
    """Implements all 10 AgriMind decision, simulation, and reliability modules."""

    def __init__(self, store: AgriDataStore, forecaster: PriceForecastEngine) -> None:
        self.store = store
        self.forecaster = forecaster

    def _recent_market_snapshot(self, commodity: str, market: str) -> Dict[str, Any]:
        df = self.store.get_series(commodity, market)
        if df.empty:
            raise ValueError(f"No data for {commodity} in {market}")
        recent_7 = df.tail(7)
        prev_21 = df.iloc[-28:-7] if len(df) >= 28 else df.iloc[:-7]

        avg_arrival_7d = float(recent_7["arrival_quantity"].mean()) if not recent_7["arrival_quantity"].dropna().empty else 0.0
        avg_arrival_prev = float(prev_21["arrival_quantity"].mean()) if not prev_21["arrival_quantity"].dropna().empty else avg_arrival_7d
        latest_price = float(df["modal_price_rs_per_quintal"].dropna().iloc[-1])
        latest_arrival = float(df["arrival_quantity"].dropna().iloc[-1]) if not df["arrival_quantity"].dropna().empty else avg_arrival_7d

        demand_info = self.store.get_demand(market, commodity)
        storage_info = self.store.get_storage(market, commodity)
        daily_demand = demand_info["daily_demand_tonnes"]
        storage_cap = storage_info["storage_capacity_tonnes"]

        supply_gap = round(avg_arrival_7d - daily_demand, 2)
        # Estimate cumulative 7-day net surplus pressure against storage capacity
        cumulative_pressure = max(0.0, supply_gap * 7.0)
        storage_utilization_pct = round(min(100.0, (cumulative_pressure / storage_cap * 100.0) if storage_cap > 0 else 0.0), 1)
        arrival_growth_pct = round(((avg_arrival_7d - avg_arrival_prev) / avg_arrival_prev * 100.0) if avg_arrival_prev > 0 else 0.0, 2)

        if supply_gap > daily_demand * 0.12:
            status = "SURPLUS"
        elif supply_gap < -daily_demand * 0.12:
            status = "SHORTAGE"
        else:
            status = "BALANCED"

        return {
            "market": market,
            "commodity": commodity,
            "latest_date": pd.to_datetime(df["date"].max()).strftime("%Y-%m-%d"),
            "latest_price": round(latest_price, 2),
            "latest_arrival_tonnes": round(latest_arrival, 2),
            "avg_7d_arrival_tonnes": round(avg_arrival_7d, 2),
            "daily_demand_tonnes": round(daily_demand, 2),
            "storage_capacity_tonnes": round(storage_cap, 2),
            "supply_gap_tonnes": supply_gap,
            "storage_utilization_pct": storage_utilization_pct,
            "arrival_growth_pct": arrival_growth_pct,
            "status": status,
            "coordinates": MARKET_COORDINATES.get(market, (14.5, 75.8)),
            "provenance": {
                "price_status": str(df["data_status"].iloc[-1]),
                "demand_status": demand_info["data_status"],
                "storage_status": storage_info["data_status"],
            },
        }

    # --- CORE: Supply-Demand & Market Comparison ---
    def get_supply_demand_overview(self, commodity: str, markets: Optional[List[str]] = None) -> Dict[str, Any]:
        target_markets = markets or list(self.store.markets_df["market"].unique())
        rows = []
        for m in target_markets:
            try:
                snap = self._recent_market_snapshot(commodity, m)
                fc = self.forecaster.forecast(commodity, m, horizon_days=7, history_days=30)
                pred_7d = fc["forecast"][-1]["predicted_price"]
                snap["predicted_7d_price"] = pred_7d
                snap["price_change_pct"] = round(((pred_7d - snap["latest_price"]) / snap["latest_price"] * 100.0) if snap["latest_price"] > 0 else 0.0, 2)
                snap["prediction_reliability"] = fc["metrics"]["prediction_reliability"]
                rows.append(snap)
            except Exception:
                continue
        return {
            "commodity": commodity,
            "markets": rows,
            "data_disclaimer": "Prices, arrivals, demand, and storage are from SIMULATED starter datasets unless replaced by user CSV uploads.",
        }

    # --- MODULE 1: Smart Sell-Store-Transport Decision Engine ---
    def evaluate_sell_store_transport(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        commodity = payload["commodity"]
        quantity_qtl = float(payload["quantity_quintals"])
        current_market = payload["current_market"]
        storage_available_qtl = float(payload.get("storage_available_quintals", 0.0))
        storage_cost_per_qtl_day = float(payload.get("storage_cost_per_quintal_day", 4.5))
        storage_days = int(payload.get("storage_days", 7))
        handling_cost_per_qtl = float(payload.get("handling_cost_per_quintal", 25.0))
        other_expenses = float(payload.get("other_expenses", 0.0))
        local_transport_cost = float(payload.get("local_transport_cost", 15.0 * quantity_qtl))

        fc_local = self.forecaster.forecast(commodity, current_market, horizon_days=max(7, storage_days))
        current_price = float(payload.get("current_price") or fc_local["current_modal_price"])
        pred_future_price = float(
            payload.get("predicted_future_price")
            or fc_local["forecast"][min(storage_days - 1, len(fc_local["forecast"]) - 1)]["predicted_price"]
        )

        perish = CROP_PERISHABILITY.get(commodity, CROP_PERISHABILITY["Onion"])
        raw_spoilage = payload.get("expected_spoilage_pct")
        spoilage_pct = float(
            raw_spoilage if raw_spoilage is not None else perish["daily_spoilage_ambient_pct"] * storage_days
        )
        spoilage_pct = min(95.0, max(0.0, spoilage_pct))

        # Option A: SELL NOW
        sell_gross = quantity_qtl * current_price
        sell_handling = quantity_qtl * handling_cost_per_qtl
        sell_net = sell_gross - local_transport_cost - sell_handling - other_expenses

        # Option B: STORE AND SELL LATER
        storage_feasible = storage_available_qtl >= quantity_qtl
        store_gross = quantity_qtl * pred_future_price
        store_cost = quantity_qtl * storage_cost_per_qtl_day * storage_days
        store_spoilage_loss = store_gross * (spoilage_pct / 100.0)
        store_net = store_gross - store_cost - store_spoilage_loss - other_expenses

        # Option C: TRANSPORT TO BEST OTHER MARKET
        all_markets = list(self.store.markets_df["market"].unique())
        best_dest = None
        for dest in all_markets:
            if dest.lower() == current_market.lower():
                continue
            try:
                fc_dest = self.forecaster.forecast(commodity, dest, horizon_days=7)
                dest_price = fc_dest["current_modal_price"]
                t_info = self.store.get_transport_cost(current_market, dest)
                t_cost_total = t_info["cost_per_quintal"] * quantity_qtl
                transit_spoilage_pct = min(
                    50.0,
                    perish["transit_spoilage_per_100km_pct"] * (t_info["distance_km"] / 100.0),
                )
                dest_gross = quantity_qtl * dest_price
                dest_spoilage_loss = dest_gross * (transit_spoilage_pct / 100.0)
                dest_handling = quantity_qtl * handling_cost_per_qtl
                dest_net = dest_gross - t_cost_total - dest_handling - dest_spoilage_loss - other_expenses
                candidate = {
                    "destination_market": dest,
                    "destination_price": round(dest_price, 2),
                    "distance_km": t_info["distance_km"],
                    "transport_cost_per_quintal": t_info["cost_per_quintal"],
                    "transport_cost_total": round(t_cost_total, 2),
                    "transit_spoilage_pct": round(transit_spoilage_pct, 2),
                    "spoilage_loss": round(dest_spoilage_loss, 2),
                    "handling_cost": round(dest_handling, 2),
                    "gross_revenue": round(dest_gross, 2),
                    "net_revenue": round(dest_net, 2),
                    "transport_data_status": t_info["data_status"],
                }
                if best_dest is None or candidate["net_revenue"] > best_dest["net_revenue"]:
                    best_dest = candidate
            except Exception:
                continue

        options = [
            {
                "action": "SELL_NOW",
                "label": "Sell Now (Current Market)",
                "feasible": True,
                "infeasible_reason": None,
                "gross_revenue": round(sell_gross, 2),
                "transport_cost": round(local_transport_cost, 2),
                "storage_cost": 0.0,
                "handling_cost": round(sell_handling, 2),
                "spoilage_loss": 0.0,
                "other_expenses": round(other_expenses, 2),
                "net_revenue": round(sell_net, 2),
                "market": current_market,
                "price_used": round(current_price, 2),
            },
            {
                "action": "STORE_AND_SELL_LATER",
                "label": f"Store & Sell in {storage_days} Days",
                "feasible": storage_feasible,
                "infeasible_reason": None if storage_feasible else f"Insufficient storage: {storage_available_qtl} qtl available < {quantity_qtl} qtl needed.",
                "gross_revenue": round(store_gross, 2),
                "transport_cost": 0.0,
                "storage_cost": round(store_cost, 2),
                "handling_cost": 0.0,
                "spoilage_loss": round(store_spoilage_loss, 2),
                "other_expenses": round(other_expenses, 2),
                "net_revenue": round(store_net, 2),
                "market": current_market,
                "price_used": round(pred_future_price, 2),
                "spoilage_pct": round(spoilage_pct, 2),
            },
        ]

        if best_dest:
            options.append({
                "action": "TRANSPORT_TO_OTHER_MARKET",
                "label": f"Transport to {best_dest['destination_market']}",
                "feasible": True,
                "infeasible_reason": None,
                "gross_revenue": best_dest["gross_revenue"],
                "transport_cost": best_dest["transport_cost_total"],
                "storage_cost": 0.0,
                "handling_cost": best_dest["handling_cost"],
                "spoilage_loss": best_dest["spoilage_loss"],
                "other_expenses": round(other_expenses, 2),
                "net_revenue": best_dest["net_revenue"],
                "market": best_dest["destination_market"],
                "price_used": best_dest["destination_price"],
                "distance_km": best_dest["distance_km"],
                "spoilage_pct": best_dest["transit_spoilage_pct"],
            })

        feasible_options = [o for o in options if o["feasible"]]
        recommended = max(feasible_options, key=lambda o: o["net_revenue"])
        runner_up = sorted(feasible_options, key=lambda o: o["net_revenue"], reverse=True)
        margin_over_next = round(runner_up[0]["net_revenue"] - runner_up[1]["net_revenue"], 2) if len(runner_up) > 1 else 0.0

        explanation = (
            f"Recommended '{recommended['label']}' with expected net revenue of ₹{recommended['net_revenue']:,.2f} "
            f"(₹{margin_over_next:,.2f} higher than the next best feasible option)."
        )
        if not storage_feasible:
            explanation += " Storage was excluded because available storage capacity is less than the crop quantity."

        return {
            "commodity": commodity,
            "quantity_quintals": quantity_qtl,
            "current_market": current_market,
            "recommended_action": recommended["action"],
            "recommended_label": recommended["label"],
            "expected_net_revenue": recommended["net_revenue"],
            "margin_over_next_best": margin_over_next,
            "explanation": explanation,
            "options": options,
            "assumptions": {
                "storage_cost_per_quintal_day": storage_cost_per_qtl_day,
                "handling_cost_per_quintal": handling_cost_per_qtl,
                "spoilage_pct_if_stored": round(spoilage_pct, 2),
                "prediction_uncertainty_mae": fc_local["metrics"]["model_mae"],
                "uncertainty_note": fc_local["uncertainty_note"],
            },
        }

    # --- MODULE 2: Crop Perishability-Aware Recommendation Engine ---
    def analyze_perishability(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        commodity = payload["commodity"]
        quantity_qtl = float(payload["quantity_quintals"])
        source_market = payload["source_market"]
        harvest_date_str = payload.get("harvest_date") or datetime.now().strftime("%Y-%m-%d")
        storage_condition = payload.get("storage_condition", "ambient")  # ambient | cold
        transit_hours_override = payload.get("transit_hours")

        perish = CROP_PERISHABILITY.get(commodity, CROP_PERISHABILITY["Onion"])
        shelf_life = perish["shelf_life_days"]
        try:
            harvest_dt = pd.to_datetime(harvest_date_str)
            days_since_harvest = max(0, (pd.Timestamp.now().normalize() - harvest_dt.normalize()).days)
        except Exception:
            days_since_harvest = 1

        remaining_shelf_life = max(0, shelf_life - days_since_harvest)
        daily_rate = perish["daily_spoilage_cold_pct"] if storage_condition == "cold" else perish["daily_spoilage_ambient_pct"]

        market_results = []
        for dest in self.store.markets_df["market"].unique():
            try:
                snap = self._recent_market_snapshot(commodity, dest)
                t_info = self.store.get_transport_cost(source_market, dest)
                dist_km = t_info["distance_km"]
                est_hours = float(transit_hours_override) if (transit_hours_override and dest != source_market) else round(dist_km / 42.0, 1)
                transit_days = est_hours / 24.0
                spoilage_pct = min(
                    95.0,
                    daily_rate * transit_days + perish["transit_spoilage_per_100km_pct"] * (dist_km / 100.0),
                )
                qty_lost = round(quantity_qtl * (spoilage_pct / 100.0), 2)
                qty_remaining = round(max(0.0, quantity_qtl - qty_lost), 2)
                price = snap["latest_price"]
                financial_loss = round(qty_lost * price, 2)
                transport_cost = round(t_info["cost_per_quintal"] * quantity_qtl, 2)
                net_after_spoilage = round(qty_remaining * price - transport_cost, 2)
                feasible = transit_days <= max(1, remaining_shelf_life)

                market_results.append({
                    "market": dest,
                    "distance_km": dist_km,
                    "transit_hours": est_hours,
                    "initial_quantity_qtl": quantity_qtl,
                    "expected_spoilage_pct": round(spoilage_pct, 2),
                    "expected_quantity_lost_qtl": qty_lost,
                    "expected_quantity_after_transport_qtl": qty_remaining,
                    "market_price": price,
                    "estimated_financial_loss": financial_loss,
                    "transport_cost": transport_cost,
                    "net_revenue_after_spoilage": net_after_spoilage,
                    "feasible_within_shelf_life": feasible,
                })
            except Exception:
                continue

        feasible_markets = [m for m in market_results if m["feasible_within_shelf_life"]]
        best_market = max(feasible_markets or market_results, key=lambda x: x["net_revenue_after_spoilage"]) if market_results else None

        return {
            "commodity": commodity,
            "perishability_tier": perish["perishability_tier"],
            "shelf_life_days": shelf_life,
            "days_since_harvest": days_since_harvest,
            "remaining_shelf_life_days": remaining_shelf_life,
            "storage_condition": storage_condition,
            "daily_spoilage_rate_pct": daily_rate,
            "best_market": best_market,
            "market_comparisons": sorted(market_results, key=lambda x: x["net_revenue_after_spoilage"], reverse=True),
        }

    # --- MODULE 3: Mandi Digital Twin - Future Market Simulator ---
    def simulate_digital_twin(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        commodity = payload["commodity"]
        target_market = payload["target_market"]
        arrival_delta_pct = float(payload.get("arrival_change_pct", 0.0))
        demand_delta_pct = float(payload.get("demand_change_pct", 0.0))
        storage_reduction_pct = float(payload.get("storage_reduction_pct", 0.0))
        transport_increase_pct = float(payload.get("transport_increase_pct", 0.0))
        disruption_active = bool(payload.get("market_disruption", False))

        markets = payload.get("markets") or ["Hubballi", "Bengaluru", "Belagavi", "Davanagere", "Mysuru"]
        if target_market not in markets:
            markets = [target_market] + markets

        results = []
        for m in markets:
            try:
                snap = self._recent_market_snapshot(commodity, m)
                fc = self.forecaster.forecast(commodity, m, horizon_days=7, history_days=30)
                orig_price = snap["latest_price"]
                orig_pred_price = fc["forecast"][-1]["predicted_price"]
                orig_supply = snap["avg_7d_arrival_tonnes"]
                orig_demand = snap["daily_demand_tonnes"]
                orig_storage = snap["storage_capacity_tonnes"]

                if m.lower() == target_market.lower():
                    sim_supply = orig_supply * (1.0 + arrival_delta_pct / 100.0)
                    if disruption_active:
                        sim_supply *= 0.65  # 35% supply shock in disrupted market
                    sim_demand = orig_demand * (1.0 + demand_delta_pct / 100.0)
                    sim_storage = orig_storage * max(0.1, 1.0 - storage_reduction_pct / 100.0)
                    spillover_note = "Primary shock market"
                else:
                    # Spillover effect: if target market has surplus/disruption, 15% of excess/diverted flow shifts inversely by distance
                    t_info = self.store.get_transport_cost(target_market, m)
                    coupling = max(0.05, 0.25 - t_info["distance_km"] / 2500.0)
                    if disruption_active:
                        sim_supply = orig_supply * (1.0 + coupling * 0.6)
                    else:
                        sim_supply = orig_supply * (1.0 - (arrival_delta_pct / 100.0) * coupling * 0.4)
                    sim_demand = orig_demand * (1.0 + (demand_delta_pct / 100.0) * coupling * 0.3)
                    sim_storage = orig_storage
                    spillover_note = f"Connected spillover (coupling={coupling:.2f}, dist={t_info['distance_km']}km)"

                # Price elasticity response to supply-demand ratio shift
                orig_ratio = orig_supply / orig_demand if orig_demand > 0 else 1.0
                sim_ratio = sim_supply / sim_demand if sim_demand > 0 else 1.0
                ratio_change = (sim_ratio - orig_ratio) / max(0.1, orig_ratio)
                # Elasticity ~ -0.45 for agricultural commodities + transport cost pass-through
                price_multiplier = max(0.55, min(1.65, 1.0 - 0.45 * ratio_change + 0.08 * (transport_increase_pct / 100.0)))
                sim_pred_price = round(orig_pred_price * price_multiplier, 2)

                sim_gap = round(sim_supply - sim_demand, 2)
                if sim_gap > sim_demand * 0.12:
                    sim_status = "SURPLUS"
                elif sim_gap < -sim_demand * 0.12:
                    sim_status = "SHORTAGE"
                else:
                    sim_status = "BALANCED"

                results.append({
                    "market": m,
                    "is_target": m.lower() == target_market.lower(),
                    "spillover_note": spillover_note,
                    "original": {
                        "supply_tonnes": round(orig_supply, 2),
                        "demand_tonnes": round(orig_demand, 2),
                        "storage_tonnes": round(orig_storage, 2),
                        "current_price": orig_price,
                        "predicted_price": orig_pred_price,
                        "status": snap["status"],
                    },
                    "simulated": {
                        "supply_tonnes": round(sim_supply, 2),
                        "demand_tonnes": round(sim_demand, 2),
                        "storage_tonnes": round(sim_storage, 2),
                        "predicted_price": sim_pred_price,
                        "price_change_pct": round((sim_pred_price - orig_pred_price) / orig_pred_price * 100.0, 2),
                        "supply_gap_tonnes": sim_gap,
                        "status": sim_status,
                    },
                })
            except Exception:
                continue

        return {
            "commodity": commodity,
            "target_market": target_market,
            "simulation_type": "RULE_BASED_ELASTICITY_SIMULATION",
            "disclaimer": "Simulated Digital Twin scenario using elasticity & spillover assumptions—not real-world market observations.",
            "parameters": {
                "arrival_change_pct": arrival_delta_pct,
                "demand_change_pct": demand_delta_pct,
                "storage_reduction_pct": storage_reduction_pct,
                "transport_increase_pct": transport_increase_pct,
                "market_disruption": disruption_active,
            },
            "markets": results,
        }

    # --- MODULE 4: Market Saturation Early Warning System ---
    def get_saturation_alerts(self, commodity: str) -> Dict[str, Any]:
        alerts = []
        for m in self.store.markets_df["market"].unique():
            try:
                snap = self._recent_market_snapshot(commodity, m)
                fc = self.forecaster.forecast(commodity, m, horizon_days=7, history_days=30)
                pred_7d = fc["forecast"][-1]["predicted_price"]
                price_trend_pct = round((pred_7d - snap["latest_price"]) / snap["latest_price"] * 100.0, 2)

                # Multi-factor risk scoring (NOT arrival quantity alone)
                score = 0
                reasons = []
                if snap["supply_gap_tonnes"] > snap["daily_demand_tonnes"] * 0.15:
                    score += 2
                    reasons.append(f"Supply exceeds daily demand by {snap['supply_gap_tonnes']} t/day")
                elif snap["supply_gap_tonnes"] > 0:
                    score += 1
                    reasons.append(f"Mild positive supply gap (+{snap['supply_gap_tonnes']} t/day)")

                if snap["storage_utilization_pct"] >= 75:
                    score += 2
                    reasons.append(f"High storage utilization ({snap['storage_utilization_pct']}%)")
                elif snap["storage_utilization_pct"] >= 45:
                    score += 1
                    reasons.append(f"Moderate storage utilization ({snap['storage_utilization_pct']}%)")

                if snap["arrival_growth_pct"] >= 15:
                    score += 1
                    reasons.append(f"7-day arrivals surged +{snap['arrival_growth_pct']}%")

                if price_trend_pct <= -3.0:
                    score += 2
                    reasons.append(f"Forecasted price drop of {price_trend_pct}%")
                elif price_trend_pct < 0:
                    score += 1
                    reasons.append(f"Softening price forecast ({price_trend_pct}%)")

                if score >= 5:
                    risk = "HIGH RISK"
                    action = "Divert arrivals to deficit markets or stagger harvest release immediately."
                elif score >= 3:
                    risk = "MEDIUM RISK"
                    action = "Monitor daily arrivals; evaluate transport to higher-demand mandis."
                else:
                    risk = "LOW RISK"
                    action = "Market absorption healthy; proceed with standard selling schedule."

                alerts.append({
                    "market": m,
                    "commodity": commodity,
                    "risk_level": risk,
                    "risk_score": score,
                    "supply_demand_diff_tonnes": snap["supply_gap_tonnes"],
                    "storage_utilization_pct": snap["storage_utilization_pct"],
                    "arrival_growth_pct": snap["arrival_growth_pct"],
                    "predicted_price_movement_pct": price_trend_pct,
                    "current_price": snap["latest_price"],
                    "predicted_7d_price": pred_7d,
                    "reason": "; ".join(reasons) if reasons else "Balanced arrivals, demand, and stable price forecast.",
                    "suggested_action": action,
                })
            except Exception:
                continue

        alerts.sort(key=lambda x: x["risk_score"], reverse=True)
        return {"commodity": commodity, "alerts": alerts}

    # --- MODULE 5: Farmer-Specific Profit Intelligence ---
    def get_farmer_profit_intelligence(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        commodity = payload["commodity"]
        quantity_qtl = float(payload["quantity_quintals"])
        current_location = payload["current_location"]
        grade = payload.get("grade", "A")
        storage_available_qtl = float(payload.get("storage_available_quintals", 0.0))
        transport_budget = float(payload.get("transport_budget", 1e9))
        max_distance_km = float(payload.get("max_distance_km", 1000.0))

        grade_multiplier = {"A": 1.05, "B": 1.0, "C": 0.90}.get(grade.upper(), 1.0)
        perish = CROP_PERISHABILITY.get(commodity, CROP_PERISHABILITY["Onion"])
        handling_per_qtl = 25.0

        ranked = []
        for dest in self.store.markets_df["market"].unique():
            try:
                snap = self._recent_market_snapshot(commodity, dest)
                t_info = self.store.get_transport_cost(current_location, dest)
                distance_km = t_info["distance_km"]
                if distance_km is None or distance_km > max_distance_km:
                    continue
                transport_cost = round(t_info["cost_per_quintal"] * quantity_qtl, 2)
                if transport_cost > transport_budget:
                    continue

                effective_price = round(snap["latest_price"] * grade_multiplier, 2)
                gross_rev = round(quantity_qtl * effective_price, 2)
                handling_cost = round(quantity_qtl * handling_per_qtl, 2)
                spoilage_pct = min(40.0, perish["transit_spoilage_per_100km_pct"] * (distance_km / 100.0))
                spoilage_loss = round(gross_rev * (spoilage_pct / 100.0), 2)
                net_rev = round(gross_rev - transport_cost - handling_cost - spoilage_loss, 2)

                ranked.append({
                    "market": dest,
                    "district": dest,
                    "distance_km": distance_km,
                    "effective_price_per_qtl": effective_price,
                    "expected_selling_revenue": gross_rev,
                    "transport_cost": transport_cost,
                    "handling_expenses": handling_cost,
                    "expected_spoilage_loss": spoilage_loss,
                    "net_revenue": net_rev,
                    "market_status": snap["status"],
                })
            except Exception:
                continue

        ranked.sort(key=lambda x: x["net_revenue"], reverse=True)
        best_net = ranked[0]["net_revenue"] if ranked else 0.0
        for r in ranked:
            r["profit_diff_vs_best"] = round(r["net_revenue"] - best_net, 2)

        return {
            "commodity": commodity,
            "quantity_quintals": quantity_qtl,
            "current_location": current_location,
            "grade": grade,
            "grade_multiplier": grade_multiplier,
            "storage_available_quintals": storage_available_qtl,
            "ranked_markets": ranked,
        }

    # --- MODULE 6: Collective Farmer Transport Optimizer ---
    def optimize_collective_transport(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        farmers = payload.get("farmers", [])
        vehicle_capacity_qtl = float(payload.get("vehicle_capacity_quintals", 100.0))
        shared_vehicle_cost = float(payload.get("shared_vehicle_cost", 6500.0))

        # Group by (crop, destination_market)
        groups: Dict[str, List[Dict[str, Any]]] = {}
        for f in farmers:
            key = f"{f['commodity']}::{f['destination_market']}"
            groups.setdefault(key, []).append(f)

        recommendations = []
        for key, members in groups.items():
            commodity, dest = key.split("::")
            total_qty = sum(float(m["quantity_quintals"]) for m in members)
            capacity_ok = total_qty <= vehicle_capacity_qtl and len(members) > 0
            utilization_pct = round((total_qty / vehicle_capacity_qtl * 100.0) if vehicle_capacity_qtl > 0 else 0.0, 1)

            individual_costs = []
            for m in members:
                t_info = self.store.get_transport_cost(m["location"], dest)
                # Individual small-lot transport incurs a 1.35x LTL (less-than-truckload) premium + fixed dispatch
                indiv_cost = round(float(m["quantity_quintals"]) * t_info["cost_per_quintal"] * 1.35 + 450.0, 2)
                individual_costs.append((m, indiv_cost))

            total_individual_cost = round(sum(c for _, c in individual_costs), 2)
            savings = round(total_individual_cost - shared_vehicle_cost, 2) if capacity_ok else 0.0
            recommended = capacity_ok and savings > 0

            allocations = []
            for m, indiv_cost in individual_costs:
                share_ratio = float(m["quantity_quintals"]) / total_qty if total_qty > 0 else 0.0
                shared_cost = round(shared_vehicle_cost * share_ratio, 2) if capacity_ok else None
                allocations.append({
                    "farmer_name": m["name"],
                    "location": m["location"],
                    "quantity_quintals": float(m["quantity_quintals"]),
                    "individual_transport_cost": indiv_cost,
                    "shared_transport_cost": shared_cost,
                    "estimated_savings": round(indiv_cost - shared_cost, 2) if shared_cost is not None else 0.0,
                })

            recommendations.append({
                "commodity": commodity,
                "destination_market": dest,
                "farmers_count": len(members),
                "total_quantity_quintals": round(total_qty, 2),
                "vehicle_capacity_quintals": vehicle_capacity_qtl,
                "vehicle_utilization_pct": utilization_pct,
                "capacity_violated": not capacity_ok,
                "recommended": recommended,
                "reason": (
                    f"Capacity exceeded ({total_qty} qtl > {vehicle_capacity_qtl} qtl); split into multiple loads."
                    if not capacity_ok
                    else (
                        f"Collective transport saves ₹{savings:,.2f} ({round(savings / total_individual_cost * 100, 1)}% reduction)."
                        if savings > 0
                        else "Individual transport is already cheaper than shared vehicle cost."
                    )
                ),
                "total_individual_cost": total_individual_cost,
                "shared_vehicle_cost": shared_vehicle_cost,
                "total_estimated_savings": savings,
                "farmers": allocations,
            })

        return {"groups": recommendations}

    # --- MODULE 7: Explainable AI Recommendation Engine ---
    def get_explainable_recommendation(self, commodity: str, market: str, quantity_qtl: float = 50.0) -> Dict[str, Any]:
        fc = self.forecaster.forecast(commodity, market, horizon_days=7)
        decision = self.evaluate_sell_store_transport({
            "commodity": commodity,
            "quantity_quintals": quantity_qtl,
            "current_market": market,
            "storage_available_quintals": quantity_qtl,
        })
        snap = self._recent_market_snapshot(commodity, market)
        rec_opt = next((o for o in decision["options"] if o["action"] == decision["recommended_action"]), decision["options"][0])

        return {
            "commodity": commodity,
            "market": market,
            "recommended_action": decision["recommended_action"],
            "recommended_market": rec_opt["market"],
            "why_selected": decision["explanation"],
            "financial_breakdown": {
                "expected_selling_price": rec_opt["price_used"],
                "transportation_expense": rec_opt["transport_cost"],
                "storage_expense": rec_opt["storage_cost"],
                "handling_expense": rec_opt["handling_cost"],
                "expected_spoilage_loss": rec_opt["spoilage_loss"],
                "net_revenue": rec_opt["net_revenue"],
            },
            "supply_demand_condition": {
                "status": snap["status"],
                "avg_7d_arrival_tonnes": snap["avg_7d_arrival_tonnes"],
                "daily_demand_tonnes": snap["daily_demand_tonnes"],
                "supply_gap_tonnes": snap["supply_gap_tonnes"],
            },
            "model_explainability": {
                "method": "RandomForest Feature Importance + Transparent Cost Attribution",
                "top_factors": fc["feature_importances"],
                "prediction_uncertainty_mae": fc["metrics"]["model_mae"],
                "prediction_reliability": fc["metrics"]["prediction_reliability"],
                "uncertainty_note": fc["uncertainty_note"],
            },
        }

    # --- MODULE 9: Crop Movement Opportunity Detector ---
    def detect_redistribution_opportunities(self, commodity: str, vehicle_capacity_tonnes: float = 15.0) -> Dict[str, Any]:
        snaps = []
        for m in self.store.markets_df["market"].unique():
            try:
                snaps.append(self._recent_market_snapshot(commodity, m))
            except Exception:
                continue

        surplus_markets = [s for s in snaps if s["supply_gap_tonnes"] > 0.0]
        deficit_markets = [s for s in snaps if s["supply_gap_tonnes"] < 0.0]

        opportunities = []
        for src in surplus_markets:
            for dst in deficit_markets:
                t_info = self.store.get_transport_cost(src["market"], dst["market"])
                # Transfer quantity respects source surplus, destination shortage, storage capacity, and vehicle capacity
                max_transfer_tonnes = min(
                    abs(src["supply_gap_tonnes"]),
                    abs(dst["supply_gap_tonnes"]),
                    dst["storage_capacity_tonnes"] * 0.25,
                    vehicle_capacity_tonnes,
                )
                if max_transfer_tonnes <= 0.5:
                    continue
                transfer_qtl = max_transfer_tonnes * 10.0
                price_diff = dst["latest_price"] - src["latest_price"]
                transport_cost = round(t_info["cost_per_quintal"] * transfer_qtl, 2)
                dest_revenue = round(dst["latest_price"] * transfer_qtl, 2)
                src_revenue = round(src["latest_price"] * transfer_qtl, 2)
                net_benefit = round(dest_revenue - src_revenue - transport_cost, 2)

                if net_benefit > 0:
                    src_loc = MARKET_LOCATIONS.get(src["market"], {})
                    dst_loc = MARKET_LOCATIONS.get(dst["market"], {})
                    opportunities.append({
                        "source_market": src["market"],
                        "destination_market": dst["market"],
                        "source_market_name": src_loc.get("market_name", src["market"]),
                        "destination_market_name": dst_loc.get("market_name", dst["market"]),
                        "source_address": src_loc.get("address", ""),
                        "destination_address": dst_loc.get("address", ""),
                        "source_verified": bool(src_loc.get("verified", False)),
                        "destination_verified": bool(dst_loc.get("verified", False)),
                        "source_coords": [src_loc["lat"], src_loc["lng"]] if src_loc.get("verified") else None,
                        "destination_coords": [dst_loc["lat"], dst_loc["lng"]] if dst_loc.get("verified") else None,
                        "distance_km": t_info["distance_km"],
                        "transfer_quantity_tonnes": round(max_transfer_tonnes, 2),
                        "transfer_quantity_quintals": round(transfer_qtl, 2),
                        "source_price": src["latest_price"],
                        "destination_price": dst["latest_price"],
                        "price_spread_per_qtl": round(price_diff, 2),
                        "transportation_cost": transport_cost,
                        "expected_destination_revenue": dest_revenue,
                        "estimated_net_benefit": net_benefit,
                        "source_surplus_tonnes": src["supply_gap_tonnes"],
                        "destination_shortage_tonnes": abs(dst["supply_gap_tonnes"]),
                    })

        opportunities.sort(key=lambda x: x["estimated_net_benefit"], reverse=True)
        return {
            "commodity": commodity,
            "simulation_label": "SIMULATED_REDISTRIBUTION_RECOMMENDATIONS",
            "vehicle_capacity_tonnes": vehicle_capacity_tonnes,
            "surplus_markets_count": len(surplus_markets),
            "deficit_markets_count": len(deficit_markets),
            "opportunities": opportunities[:12],
            "market_nodes": [
                {
                    "market": s["market"],
                    "market_name": MARKET_LOCATIONS.get(s["market"], {}).get("market_name", s["market"]),
                    "address": MARKET_LOCATIONS.get(s["market"], {}).get("address", ""),
                    "category": MARKET_LOCATIONS.get(s["market"], {}).get("category", "APMC Wholesale Market"),
                    "verified": bool(MARKET_LOCATIONS.get(s["market"], {}).get("verified", False)),
                    "verification_source": MARKET_LOCATIONS.get(s["market"], {}).get("verification_source", ""),
                    "coords": (
                        [MARKET_LOCATIONS[s["market"]]["lat"], MARKET_LOCATIONS[s["market"]]["lng"]]
                        if MARKET_LOCATIONS.get(s["market"], {}).get("verified")
                        else None
                    ),
                    "status": s["status"],
                    "supply_gap_tonnes": s["supply_gap_tonnes"],
                    "available_quantity_tonnes": s["avg_7d_arrival_tonnes"],
                    "estimated_demand_tonnes": s["daily_demand_tonnes"],
                    "latest_price": s["latest_price"],
                }
                for s in snaps
            ],
        }

    # --- MODULE 10: Data Reliability & Market Intelligence Score ---
    def get_data_quality_report(self, commodity: Optional[str] = None) -> Dict[str, Any]:
        df = self.store.merged_df
        if commodity:
            df = df[df["commodity"].str.lower() == commodity.lower()]

        latest_global_date = pd.to_datetime(self.store.merged_df["date"].max())
        records = []
        for (comm, mkt), grp in df.groupby(["commodity", "market"]):
            total_rows = len(grp)
            min_d = pd.to_datetime(grp["date"].min())
            max_d = pd.to_datetime(grp["date"].max())
            expected_days = max(1, (max_d - min_d).days + 1)
            missing_dates_pct = round(max(0.0, (expected_days - total_rows) / expected_days * 100.0), 2)
            missing_price_pct = round(grp["modal_price_rs_per_quintal"].isna().mean() * 100.0, 2)
            missing_arrival_pct = round(grp["arrival_quantity"].isna().mean() * 100.0, 2)
            overall_missing_pct = round((missing_dates_pct + missing_price_pct + missing_arrival_pct) / 3.0, 2)

            invalid_prices = int(
                (
                    (grp["min_price_rs_per_quintal"] > grp["modal_price_rs_per_quintal"])
                    | (grp["modal_price_rs_per_quintal"] > grp["max_price_rs_per_quintal"])
                ).sum()
            )
            freshness_gap_days = int((latest_global_date - max_d).days)
            completeness = round(max(0.0, 100.0 - overall_missing_pct), 1)

            score = completeness - (invalid_prices * 0.5) - min(20.0, freshness_gap_days * 1.5)
            score = round(max(0.0, min(100.0, score)), 1)
            if score >= 85:
                rel_cat = "HIGH RELIABILITY"
            elif score >= 65:
                rel_cat = "MEDIUM RELIABILITY"
            else:
                rel_cat = "LOW RELIABILITY"

            records.append({
                "market": mkt,
                "commodity": comm,
                "last_updated": max_d.strftime("%Y-%m-%d"),
                "record_count": total_rows,
                "missing_data_pct": overall_missing_pct,
                "duplicate_record_count": 0,  # deduplicated on ingestion
                "invalid_price_count": invalid_prices,
                "data_completeness_pct": completeness,
                "quality_score": score,
                "reliability_category": rel_cat,
                "data_status": str(grp["data_status"].iloc[-1]),
            })

        records.sort(key=lambda r: (r["quality_score"], r["market"]))
        return {
            "note": "Data quality score measures completeness, validity, and freshness—distinct from ML forecast accuracy (MAE/RMSE).",
            "records": records[:50],
            "sources": self.store.sources_df.to_dict(orient="records"),
            "upload_history": self.store.upload_history,
        }
