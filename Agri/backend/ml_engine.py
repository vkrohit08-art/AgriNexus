"""Time-series price forecasting and saved ML pipeline inference engine."""
from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error

from data_loader import AgriDataStore

MODELS_DIR = Path(__file__).resolve().parent / "models"
DEFAULT_MODEL_PATH = MODELS_DIR / "price_forecast_pipeline.joblib"
DEFAULT_METADATA_PATH = MODELS_DIR / "model_metadata.json"

NUMERIC_FEATURES = [
    "lag_1",
    "lag_3",
    "lag_7",
    "lag_14",
    "roll_mean_7",
    "roll_std_7",
    "roll_mean_14",
    "arrival_lag_1",
    "arrival_roll_7",
    "demand_tonnes",
    "storage_capacity_tonnes",
    "supply_demand_ratio",
    "sin_doy",
    "cos_doy",
    "day_of_week",
    "month",
]

CATEGORICAL_FEATURES = [
    "commodity",
    "market",
    "region",
    "crop_category",
    "season",
]

ALL_FEATURES = NUMERIC_FEATURES + CATEGORICAL_FEATURES


class PriceForecastEngine:
    """Loads pre-trained scikit-learn pipeline from disk for fast, leak-free price forecasting."""

    def __init__(
        self,
        store: AgriDataStore,
        model_path: Path = DEFAULT_MODEL_PATH,
        metadata_path: Path = DEFAULT_METADATA_PATH,
    ) -> None:
        self.store = store
        self.model_path = model_path
        self.metadata_path = metadata_path
        self._cache: Dict[Tuple[str, str, int, int], Dict[str, Any]] = {}

        if not self.model_path.exists():
            raise FileNotFoundError(
                f"Trained ML model not found at {self.model_path}. Run `python train_model.py` first."
            )
        self.pipeline = joblib.load(self.model_path)
        self.metadata: Dict[str, Any] = {}
        if self.metadata_path.exists():
            self.metadata = json.loads(self.metadata_path.read_text(encoding="utf-8"))

        # Lookup maps for crop & market metadata
        self._crop_meta = {
            str(r["commodity"]).lower(): {
                "commodity": str(r["commodity"]),
                "crop_category": str(r.get("crop_category", "Other")),
                "season": str(r.get("season", "All")),
            }
            for _, r in self.store.crops_df.iterrows()
        }
        self._market_meta = {
            str(r["market"]).lower(): {
                "market": str(r["market"]),
                "region": str(r.get("region", "Karnataka")),
            }
            for _, r in self.store.markets_df.iterrows()
        }

    def invalidate_cache(self) -> None:
        self._cache.clear()

    def get_model_metadata(self) -> Dict[str, Any]:
        """Return saved training/evaluation metadata for the active production model."""
        return self.metadata

    def _resolve_context(self, commodity: str, market: str) -> Dict[str, Any]:
        c_info = self._crop_meta.get(
            commodity.strip().lower(),
            {"commodity": commodity.strip(), "crop_category": "Other", "season": "All"},
        )
        m_info = self._market_meta.get(
            market.strip().lower(),
            {"market": market.strip(), "region": "Karnataka"},
        )
        demand_tonnes = float(self.store.get_demand(m_info["market"], c_info["commodity"])["daily_demand_tonnes"])
        storage_tonnes = float(self.store.get_storage(m_info["market"], c_info["commodity"])["storage_capacity_tonnes"])
        return {
            "commodity": c_info["commodity"],
            "crop_category": c_info["crop_category"],
            "season": c_info["season"],
            "market": m_info["market"],
            "region": m_info["region"],
            "demand_tonnes": demand_tonnes,
            "storage_capacity_tonnes": storage_tonnes,
        }

    def _build_features(self, df: pd.DataFrame, ctx: Dict[str, Any]) -> pd.DataFrame:
        work = df[["date", "modal_price_rs_per_quintal", "arrival_quantity"]].copy()
        work["date"] = pd.to_datetime(work["date"], errors="coerce")
        work["modal_price_rs_per_quintal"] = work["modal_price_rs_per_quintal"].ffill()
        work["arrival_quantity"] = work["arrival_quantity"].ffill().fillna(
            work["arrival_quantity"].median() if not work["arrival_quantity"].dropna().empty else ctx["demand_tonnes"]
        )
        p = work["modal_price_rs_per_quintal"]
        a = work["arrival_quantity"]

        work["lag_1"] = p.shift(1)
        work["lag_3"] = p.shift(3)
        work["lag_7"] = p.shift(7)
        work["lag_14"] = p.shift(14)
        work["roll_mean_7"] = p.shift(1).rolling(7).mean()
        work["roll_std_7"] = p.shift(1).rolling(7).std().fillna(0.0)
        work["roll_mean_14"] = p.shift(1).rolling(14).mean()
        work["arrival_lag_1"] = a.shift(1)
        work["arrival_roll_7"] = a.shift(1).rolling(7).mean()
        work["demand_tonnes"] = ctx["demand_tonnes"]
        work["storage_capacity_tonnes"] = ctx["storage_capacity_tonnes"]
        work["supply_demand_ratio"] = work["arrival_lag_1"] / max(ctx["demand_tonnes"], 1.0)

        doy = work["date"].dt.day_of_year
        work["sin_doy"] = np.sin(2 * np.pi * doy / 365.25)
        work["cos_doy"] = np.cos(2 * np.pi * doy / 365.25)
        work["day_of_week"] = work["date"].dt.day_of_week
        work["month"] = work["date"].dt.month

        work["commodity"] = ctx["commodity"]
        work["market"] = ctx["market"]
        work["region"] = ctx["region"]
        work["crop_category"] = ctx["crop_category"]
        work["season"] = ctx["season"]

        work["target"] = p
        return work.dropna(subset=ALL_FEATURES + ["target"]).reset_index(drop=True)

    def _compute_feature_importances(self, feat_df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Compute normalized absolute correlation importances on numeric lag/supply drivers."""
        drivers = [
            "lag_1",
            "roll_mean_7",
            "lag_7",
            "roll_mean_14",
            "arrival_lag_1",
            "supply_demand_ratio",
            "sin_doy",
            "cos_doy",
        ]
        scores: Dict[str, float] = {}
        y = feat_df["target"]
        for col in drivers:
            if col in feat_df.columns and feat_df[col].std() > 0:
                corr = abs(float(feat_df[col].corr(y)))
                scores[col] = 0.0 if math.isnan(corr) else corr
            else:
                scores[col] = 0.0
        total = sum(scores.values()) or 1.0
        normalized = sorted(
            ((k, round(v / total, 4)) for k, v in scores.items()),
            key=lambda kv: kv[1],
            reverse=True,
        )
        return [{"feature": k, "importance": v} for k, v in normalized[:6]]

    def forecast(
        self,
        commodity: str,
        market: str,
        horizon_days: int = 7,
        history_days: int = 90,
    ) -> Dict[str, Any]:
        cache_key = (commodity.lower(), market.lower(), horizon_days, history_days)
        if cache_key in self._cache:
            return self._cache[cache_key]

        raw = self.store.get_series(commodity, market)
        if raw.empty or len(raw) < 35:
            raise ValueError(f"Insufficient historical data for {commodity} in {market}")

        ctx = self._resolve_context(commodity, market)
        feat_df = self._build_features(raw, ctx)
        if len(feat_df) < 25:
            raise ValueError(f"Insufficient feature rows for {commodity} in {market}")

        # Evaluate saved model on latest chronological holdout window (21 days or 20%)
        holdout_n = min(21, max(7, len(feat_df) // 5))
        test_df = feat_df.iloc[-holdout_n:]
        X_test = test_df[ALL_FEATURES]
        y_test = test_df["target"].values

        y_pred = self.pipeline.predict(X_test)

        # Baselines on held-out dates
        naive_pred = test_df["lag_1"].values
        ma7_pred = test_df["roll_mean_7"].values

        model_mae = float(mean_absolute_error(y_test, y_pred))
        model_rmse = float(math.sqrt(mean_squared_error(y_test, y_pred)))
        naive_mae = float(mean_absolute_error(y_test, naive_pred))
        naive_rmse = float(math.sqrt(mean_squared_error(y_test, naive_pred)))
        ma7_mae = float(mean_absolute_error(y_test, ma7_pred))

        residuals = y_test - y_pred
        resid_std = float(np.std(residuals)) if len(residuals) > 1 else model_rmse

        # Iterative multi-day forecast using the saved pre-trained pipeline
        recent_prices = list(raw["modal_price_rs_per_quintal"].ffill().tail(20).values)
        recent_arrivals = list(raw["arrival_quantity"].ffill().fillna(ctx["demand_tonnes"]).tail(10).values)
        last_date = pd.to_datetime(raw["date"].max())

        forecasts: List[Dict[str, Any]] = []
        for step in range(1, horizon_days + 1):
            f_date = last_date + pd.Timedelta(days=step)
            doy = f_date.day_of_year
            arrival_lag_1 = float(recent_arrivals[-1])
            row_feat = pd.DataFrame([{
                "lag_1": float(recent_prices[-1]),
                "lag_3": float(recent_prices[-3]),
                "lag_7": float(recent_prices[-7]),
                "lag_14": float(recent_prices[-14]),
                "roll_mean_7": float(np.mean(recent_prices[-7:])),
                "roll_std_7": float(np.std(recent_prices[-7:])),
                "roll_mean_14": float(np.mean(recent_prices[-14:])),
                "arrival_lag_1": arrival_lag_1,
                "arrival_roll_7": float(np.mean(recent_arrivals[-7:])),
                "demand_tonnes": ctx["demand_tonnes"],
                "storage_capacity_tonnes": ctx["storage_capacity_tonnes"],
                "supply_demand_ratio": arrival_lag_1 / max(ctx["demand_tonnes"], 1.0),
                "sin_doy": math.sin(2 * math.pi * doy / 365.25),
                "cos_doy": math.cos(2 * math.pi * doy / 365.25),
                "day_of_week": int(f_date.day_of_week),
                "month": int(f_date.month),
                "commodity": ctx["commodity"],
                "market": ctx["market"],
                "region": ctx["region"],
                "crop_category": ctx["crop_category"],
                "season": ctx["season"],
            }])
            pred_price = float(self.pipeline.predict(row_feat)[0])
            half_width = 1.645 * resid_std * math.sqrt(step)
            forecasts.append({
                "date": f_date.strftime("%Y-%m-%d"),
                "predicted_price": round(pred_price, 2),
                "lower_estimate": round(max(1.0, pred_price - half_width), 2),
                "upper_estimate": round(pred_price + half_width, 2),
                "record_type": "MODEL_FORECAST",
            })
            recent_prices.append(pred_price)
            recent_arrivals.append(arrival_lag_1)

        hist_slice = raw.tail(history_days).copy()
        historical = []
        for _, r in hist_slice.iterrows():
            historical.append({
                "date": pd.to_datetime(r["date"]).strftime("%Y-%m-%d"),
                "modal_price": None if pd.isna(r["modal_price_rs_per_quintal"]) else round(float(r["modal_price_rs_per_quintal"]), 2),
                "min_price": None if pd.isna(r.get("min_price_rs_per_quintal")) else round(float(r["min_price_rs_per_quintal"]), 2),
                "max_price": None if pd.isna(r.get("max_price_rs_per_quintal")) else round(float(r["max_price_rs_per_quintal"]), 2),
                "arrival_quantity": None if pd.isna(r["arrival_quantity"]) else round(float(r["arrival_quantity"]), 2),
                "data_status": str(r.get("data_status", "SIMULATED_NOT_OFFICIAL")),
                "record_type": "HISTORICAL",
            })

        mean_price = float(y_test.mean()) if float(y_test.mean()) > 0 else 1.0
        rel_err = model_mae / mean_price
        reliability = "HIGH" if rel_err < 0.08 else ("MEDIUM" if rel_err < 0.16 else "LOW")
        selected_name = self.metadata.get("selected_model", "HistGradientBoostingRegressor (Tuned)")

        result = {
            "commodity": ctx["commodity"],
            "market": ctx["market"],
            "horizon_days": horizon_days,
            "model_name": f"{selected_name} (Saved Pipeline)",
            "baseline_model": "Naive Last-Observation (t-1)",
            "metrics": {
                "model_mae": round(model_mae, 2),
                "model_rmse": round(model_rmse, 2),
                "naive_mae": round(naive_mae, 2),
                "naive_rmse": round(naive_rmse, 2),
                "ma7_mae": round(ma7_mae, 2),
                "mae_improvement_vs_naive_pct": round(((naive_mae - model_mae) / naive_mae * 100) if naive_mae > 0 else 0.0, 2),
                "holdout_days": holdout_n,
                "residual_std": round(resid_std, 2),
                "prediction_reliability": reliability,
            },
            "uncertainty_note": (
                "Lower/upper bounds are residual-based estimate intervals (±1.645 × residual_std × √horizon) "
                "computed on chronological holdout errors—not guaranteed future market prices."
            ),
            "feature_importances": self._compute_feature_importances(feat_df),
            "current_modal_price": round(float(raw["modal_price_rs_per_quintal"].dropna().iloc[-1]), 2),
            "historical": historical,
            "forecast": forecasts,
        }
        self._cache[cache_key] = result
        return result

    def predict_single(
        self,
        commodity: str,
        market: str,
        target_date: Optional[str] = None,
        arrival_quantity: Optional[float] = None,
        recent_prices: Optional[List[float]] = None,
    ) -> Dict[str, Any]:
        """Predict modal price for a single unseen input using the saved ML pipeline."""
        ctx = self._resolve_context(commodity, market)
        raw = self.store.get_series(ctx["commodity"], ctx["market"])

        if recent_prices is not None and len(recent_prices) >= 14:
            prices = [float(x) for x in recent_prices[-14:]]
        elif not raw.empty and len(raw) >= 14:
            prices = [float(x) for x in raw["modal_price_rs_per_quintal"].ffill().tail(14).values]
        else:
            raise ValueError(
                f"Provide at least 14 recent_prices or choose a known (commodity, market) pair with historical data."
            )

        if target_date:
            dt = pd.to_datetime(target_date, errors="raise")
        elif not raw.empty:
            dt = pd.to_datetime(raw["date"].max()) + pd.Timedelta(days=1)
        else:
            dt = pd.Timestamp.today().normalize()

        if arrival_quantity is not None:
            arr_lag_1 = float(arrival_quantity)
            arr_roll_7 = float(arrival_quantity)
        elif not raw.empty:
            arr_series = raw["arrival_quantity"].ffill().fillna(ctx["demand_tonnes"]).tail(7)
            arr_lag_1 = float(arr_series.iloc[-1])
            arr_roll_7 = float(arr_series.mean())
        else:
            arr_lag_1 = ctx["demand_tonnes"]
            arr_roll_7 = ctx["demand_tonnes"]

        doy = dt.day_of_year
        features = {
            "lag_1": prices[-1],
            "lag_3": prices[-3],
            "lag_7": prices[-7],
            "lag_14": prices[-14],
            "roll_mean_7": float(np.mean(prices[-7:])),
            "roll_std_7": float(np.std(prices[-7:])),
            "roll_mean_14": float(np.mean(prices[-14:])),
            "arrival_lag_1": arr_lag_1,
            "arrival_roll_7": arr_roll_7,
            "demand_tonnes": ctx["demand_tonnes"],
            "storage_capacity_tonnes": ctx["storage_capacity_tonnes"],
            "supply_demand_ratio": arr_lag_1 / max(ctx["demand_tonnes"], 1.0),
            "sin_doy": math.sin(2 * math.pi * doy / 365.25),
            "cos_doy": math.cos(2 * math.pi * doy / 365.25),
            "day_of_week": int(dt.day_of_week),
            "month": int(dt.month),
            "commodity": ctx["commodity"],
            "market": ctx["market"],
            "region": ctx["region"],
            "crop_category": ctx["crop_category"],
            "season": ctx["season"],
        }

        pred = float(self.pipeline.predict(pd.DataFrame([features]))[0])
        per_comm = self.metadata.get("per_commodity_test_metrics", {}).get(ctx["commodity"], {})
        resid_std = float(per_comm.get("resid_std", self.metadata.get("global_residual_std", 250.0)))
        half_width = 1.645 * resid_std

        return {
            "commodity": ctx["commodity"],
            "market": ctx["market"],
            "prediction_date": dt.strftime("%Y-%m-%d"),
            "predicted_modal_price_rs_per_quintal": round(pred, 2),
            "lower_90_estimate": round(max(1.0, pred - half_width), 2),
            "upper_90_estimate": round(pred + half_width, 2),
            "model_name": self.metadata.get("selected_model", "HistGradientBoostingRegressor (Tuned)"),
            "features_used": features,
        }
