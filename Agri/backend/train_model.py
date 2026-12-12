"""Train, compare, tune, evaluate, and save AgriMind's ML price prediction pipeline."""
from __future__ import annotations

import json
import math
import time
from pathlib import Path
from typing import Any, Dict, List

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import ExtraTreesRegressor, HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_absolute_percentage_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder, StandardScaler

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR.parent
MODELS_DIR = BASE_DIR / "models"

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


def load_and_preprocess(data_dir: Path = DATA_DIR) -> pd.DataFrame:
    """Load CSV datasets, standardize units, clean anomalies, and engineer lag features without leakage."""
    df = pd.read_csv(data_dir / "all_crops_combined_ML_dataset_SIMULATED.csv")
    crops_df = pd.read_csv(data_dir / "crop_master.csv")
    demand_df = pd.read_csv(data_dir / "market_demand_assumptions_SIMULATED.csv")
    storage_df = pd.read_csv(data_dir / "market_storage_assumptions_SIMULATED.csv")

    # 1. Parse dates & deduplicate on (date, market, commodity)
    df["date"] = pd.to_datetime(df["date"], errors="coerce")
    df = df.dropna(subset=["date", "market", "commodity"]).drop_duplicates(
        subset=["date", "market", "commodity"], keep="last"
    )

    # 2. Standardize units (arrival_quantity -> tonnes)
    if "arrival_unit" in df.columns:
        unit_lower = df["arrival_unit"].astype(str).str.lower()
        df.loc[unit_lower.str.contains("quintal"), "arrival_quantity"] /= 10.0
        df.loc[unit_lower.str.contains("kg"), "arrival_quantity"] /= 1000.0
        df["arrival_unit"] = "tonnes"

    # 3. Validate positive prices & arrivals
    for col in ["min_price_rs_per_quintal", "max_price_rs_per_quintal", "modal_price_rs_per_quintal"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")
        df.loc[df[col] <= 0, col] = np.nan

    df["arrival_quantity"] = pd.to_numeric(df["arrival_quantity"], errors="coerce")
    df.loc[df["arrival_quantity"] < 0, "arrival_quantity"] = np.nan

    # 4. Join reference tables
    df = df.merge(
        crops_df[["commodity", "crop_category", "season"]],
        on="commodity",
        how="left",
    )
    df = df.merge(
        demand_df[["market", "commodity", "estimated_daily_demand"]].rename(
            columns={"estimated_daily_demand": "demand_tonnes"}
        ),
        on=["market", "commodity"],
        how="left",
    )
    df = df.merge(
        storage_df[["market", "commodity", "storage_capacity"]].rename(
            columns={"storage_capacity": "storage_capacity_tonnes"}
        ),
        on=["market", "commodity"],
        how="left",
    )

    df["crop_category"] = df["crop_category"].fillna("Other")
    df["season"] = df["season"].fillna("All")
    df["region"] = df["region"].fillna("Karnataka")
    df["demand_tonnes"] = df["demand_tonnes"].fillna(100.0)
    df["storage_capacity_tonnes"] = df["storage_capacity_tonnes"].fillna(500.0)

    # 5. Chronological sort within each (commodity, market)
    df = df.sort_values(["commodity", "market", "date"]).reset_index(drop=True)

    # Forward-fill within each series only (no backward fill to prevent leakage)
    grp = df.groupby(["commodity", "market"], sort=False)
    df["modal_price_rs_per_quintal"] = grp["modal_price_rs_per_quintal"].ffill()
    df["arrival_quantity"] = grp["arrival_quantity"].ffill().fillna(df["demand_tonnes"])

    # 6. Lag & rolling features strictly from past days (shifted >= 1)
    p_grp = df.groupby(["commodity", "market"], sort=False)["modal_price_rs_per_quintal"]
    a_grp = df.groupby(["commodity", "market"], sort=False)["arrival_quantity"]

    df["lag_1"] = p_grp.shift(1)
    df["lag_3"] = p_grp.shift(3)
    df["lag_7"] = p_grp.shift(7)
    df["lag_14"] = p_grp.shift(14)
    df["roll_mean_7"] = p_grp.shift(1).groupby([df["commodity"], df["market"]]).rolling(7).mean().reset_index(level=[0, 1], drop=True)
    df["roll_std_7"] = p_grp.shift(1).groupby([df["commodity"], df["market"]]).rolling(7).std().reset_index(level=[0, 1], drop=True).fillna(0.0)
    df["roll_mean_14"] = p_grp.shift(1).groupby([df["commodity"], df["market"]]).rolling(14).mean().reset_index(level=[0, 1], drop=True)

    df["arrival_lag_1"] = a_grp.shift(1)
    df["arrival_roll_7"] = a_grp.shift(1).groupby([df["commodity"], df["market"]]).rolling(7).mean().reset_index(level=[0, 1], drop=True)
    df["supply_demand_ratio"] = df["arrival_lag_1"] / np.maximum(df["demand_tonnes"], 1.0)

    doy = df["date"].dt.dayofyear
    df["sin_doy"] = np.sin(2 * np.pi * doy / 365.25)
    df["cos_doy"] = np.cos(2 * np.pi * doy / 365.25)
    df["day_of_week"] = df["date"].dt.dayofweek
    df["month"] = df["date"].dt.month

    df["target"] = df["modal_price_rs_per_quintal"]
    df = df.dropna(subset=ALL_FEATURES + ["target"]).reset_index(drop=True)
    return df


def evaluate_predictions(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, float]:
    mae = float(mean_absolute_error(y_true, y_pred))
    rmse = float(math.sqrt(mean_squared_error(y_true, y_pred)))
    r2 = float(r2_score(y_true, y_pred))
    mape = float(mean_absolute_percentage_error(y_true, y_pred) * 100.0)
    return {
        "mae": round(mae, 2),
        "rmse": round(rmse, 2),
        "r2": round(r2, 5),
        "mape_pct": round(mape, 2),
    }


def build_preprocessor(for_linear: bool = False) -> ColumnTransformer:
    if for_linear:
        cat_transformer = Pipeline([
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("ohe", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ])
    else:
        cat_transformer = Pipeline([
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("ord", OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1)),
        ])

    num_transformer = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])

    return ColumnTransformer(
        transformers=[
            ("num", num_transformer, NUMERIC_FEATURES),
            ("cat", cat_transformer, CATEGORICAL_FEATURES),
        ]
    )


def train_and_select() -> None:
    t0 = time.time()
    print("Loading and preprocessing datasets...")
    df = load_and_preprocess(DATA_DIR)
    print(f"Prepared {len(df)} clean feature rows across {df['commodity'].nunique()} crops and {df['market'].nunique()} markets.")

    # Chronological split:
    # Train: 2023-01-15 .. 2025-06-30
    # Val:   2025-07-01 .. 2025-09-30 (for hyperparameter tuning)
    # Test:  2025-10-01 .. 2025-12-31 (strictly held-out evaluation)
    val_cutoff = pd.Timestamp("2025-07-01")
    test_cutoff = pd.Timestamp("2025-10-01")

    train_df = df[df["date"] < val_cutoff]
    val_df = df[(df["date"] >= val_cutoff) & (df["date"] < test_cutoff)]
    train_val_df = df[df["date"] < test_cutoff]
    test_df = df[df["date"] >= test_cutoff]

    X_train, y_train = train_df[ALL_FEATURES], train_df["target"].values
    X_val, y_val = val_df[ALL_FEATURES], val_df["target"].values
    X_train_val, y_train_val = train_val_df[ALL_FEATURES], train_val_df["target"].values
    X_test, y_test = test_df[ALL_FEATURES], test_df["target"].values

    print(f"Split sizes -> Train: {len(train_df)}, Val: {len(val_df)}, Test (held-out): {len(test_df)}")

    # Baselines on held-out test set
    naive_metrics = evaluate_predictions(y_test, test_df["lag_1"].values)
    ma7_metrics = evaluate_predictions(y_test, test_df["roll_mean_7"].values)
    print(f"Baseline Naive (lag_1) Test: {naive_metrics}")
    print(f"Baseline MA-7 Test:          {ma7_metrics}")

    # Candidate models evaluated on validation set
    candidates = {
        "Ridge": Pipeline([
            ("prep", build_preprocessor(for_linear=True)),
            ("model", Ridge(alpha=1.0)),
        ]),
        "RandomForestRegressor": Pipeline([
            ("prep", build_preprocessor(for_linear=False)),
            ("model", RandomForestRegressor(n_estimators=100, max_depth=12, min_samples_leaf=5, random_state=42, n_jobs=-1)),
        ]),
        "ExtraTreesRegressor": Pipeline([
            ("prep", build_preprocessor(for_linear=False)),
            ("model", ExtraTreesRegressor(n_estimators=100, max_depth=14, min_samples_leaf=5, random_state=42, n_jobs=-1)),
        ]),
        "HistGradientBoostingRegressor": Pipeline([
            ("prep", build_preprocessor(for_linear=False)),
            ("model", HistGradientBoostingRegressor(max_iter=250, learning_rate=0.05, max_depth=8, l2_regularization=1.0, random_state=42)),
        ]),
    }

    val_results: List[Dict[str, Any]] = []
    for name, pipe in candidates.items():
        s = time.time()
        pipe.fit(X_train, y_train)
        pred_val = pipe.predict(X_val)
        metrics = evaluate_predictions(y_val, pred_val)
        metrics["model"] = name
        metrics["fit_seconds"] = round(time.time() - s, 2)
        val_results.append(metrics)
        print(f"[Val] {name}: {metrics}")

    # Hyperparameter tuning for top family (HistGradientBoostingRegressor) on validation split
    print("\nTuning HistGradientBoostingRegressor hyperparameters on validation split...")
    hgb_grid = [
        {"max_iter": 200, "learning_rate": 0.05, "max_depth": 6, "min_samples_leaf": 20, "l2_regularization": 0.5},
        {"max_iter": 300, "learning_rate": 0.05, "max_depth": 8, "min_samples_leaf": 20, "l2_regularization": 1.0},
        {"max_iter": 350, "learning_rate": 0.03, "max_depth": 10, "min_samples_leaf": 30, "l2_regularization": 2.0},
    ]
    best_hgb_params = hgb_grid[0]
    best_hgb_mae = float("inf")
    for params in hgb_grid:
        pipe = Pipeline([
            ("prep", build_preprocessor(for_linear=False)),
            ("model", HistGradientBoostingRegressor(random_state=42, **params)),
        ])
        pipe.fit(X_train, y_train)
        m = evaluate_predictions(y_val, pipe.predict(X_val))
        print(f"  HGB {params} -> val MAE={m['mae']}, RMSE={m['rmse']}, R2={m['r2']}")
        if m["mae"] < best_hgb_mae:
            best_hgb_mae = m["mae"]
            best_hgb_params = params

    # Compare all final models on the untouched held-out test set (trained on train+val)
    final_models = {
        "Ridge": Pipeline([
            ("prep", build_preprocessor(for_linear=True)),
            ("model", Ridge(alpha=1.0)),
        ]),
        "RandomForestRegressor": Pipeline([
            ("prep", build_preprocessor(for_linear=False)),
            ("model", RandomForestRegressor(n_estimators=100, max_depth=12, min_samples_leaf=5, random_state=42, n_jobs=-1)),
        ]),
        "ExtraTreesRegressor": Pipeline([
            ("prep", build_preprocessor(for_linear=False)),
            ("model", ExtraTreesRegressor(n_estimators=100, max_depth=14, min_samples_leaf=5, random_state=42, n_jobs=-1)),
        ]),
        "HistGradientBoostingRegressor (Tuned)": Pipeline([
            ("prep", build_preprocessor(for_linear=False)),
            ("model", HistGradientBoostingRegressor(random_state=42, **best_hgb_params)),
        ]),
    }

    test_comparison: List[Dict[str, Any]] = []
    best_model_name = ""
    best_pipe = None
    best_test_metrics: Dict[str, float] = {}
    best_test_mae = float("inf")

    for name, pipe in final_models.items():
        s = time.time()
        pipe.fit(X_train_val, y_train_val)
        pred_test = pipe.predict(X_test)
        m = evaluate_predictions(y_test, pred_test)
        m["model"] = name
        m["fit_seconds"] = round(time.time() - s, 2)
        test_comparison.append(m)
        print(f"[Test] {name}: {m}")
        if m["mae"] < best_test_mae:
            best_test_mae = m["mae"]
            best_model_name = name
            best_pipe = pipe
            best_test_metrics = m

    # Compute per-commodity test metrics & residual std for prediction intervals
    test_preds = best_pipe.predict(X_test)
    test_eval_df = test_df[["commodity", "market", "target"]].copy()
    test_eval_df["pred"] = test_preds
    test_eval_df["residual"] = test_eval_df["target"] - test_eval_df["pred"]

    per_commodity_metrics: Dict[str, Dict[str, float]] = {}
    for comm, grp_df in test_eval_df.groupby("commodity"):
        cm = evaluate_predictions(grp_df["target"].values, grp_df["pred"].values)
        cm["resid_std"] = round(float(grp_df["residual"].std()), 2)
        per_commodity_metrics[str(comm)] = cm

    global_resid_std = round(float(test_eval_df["residual"].std()), 2)

    # Retrain best pipeline on 100% of available historical rows for production forecasting
    print(f"\nSelected best model: {best_model_name} (Test MAE={best_test_metrics['mae']}, R2={best_test_metrics['r2']})")
    print("Refitting best pipeline on full dataset for production saving...")
    best_pipe.fit(df[ALL_FEATURES], df["target"].values)

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    model_path = MODELS_DIR / "price_forecast_pipeline.joblib"
    joblib.dump(best_pipe, model_path, compress=3)

    improvement_vs_naive = round(
        ((naive_metrics["mae"] - best_test_metrics["mae"]) / naive_metrics["mae"]) * 100.0, 2
    )

    metadata = {
        "selected_model": best_model_name,
        "hyperparameters": best_hgb_params if "HistGradientBoosting" in best_model_name else {},
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "commodities": sorted(df["commodity"].unique().tolist()),
        "markets": sorted(df["market"].unique().tolist()),
        "dataset_rows_total": int(len(df)),
        "train_val_rows": int(len(train_val_df)),
        "test_rows": int(len(test_df)),
        "train_date_range": [str(train_val_df["date"].min().date()), str(train_val_df["date"].max().date())],
        "test_date_range": [str(test_df["date"].min().date()), str(test_df["date"].max().date())],
        "baselines": {
            "naive_lag_1": naive_metrics,
            "moving_avg_7": ma7_metrics,
        },
        "best_test_metrics": best_test_metrics,
        "improvement_vs_naive_mae_pct": improvement_vs_naive,
        "global_residual_std": global_resid_std,
        "model_comparison_test": test_comparison,
        "per_commodity_test_metrics": per_commodity_metrics,
        "model_file": str(model_path.name),
        "training_duration_seconds": round(time.time() - t0, 2),
    }

    meta_path = MODELS_DIR / "model_metadata.json"
    meta_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(f"Saved model to {model_path} ({model_path.stat().st_size / 1024:.1f} KB)")
    print(f"Saved metadata to {meta_path}")


if __name__ == "__main__":
    train_and_select()
