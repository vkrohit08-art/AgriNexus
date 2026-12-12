"""Smoke tests for AgriNexus FastAPI backend and saved ML prediction endpoints."""
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def run_smoke_tests() -> None:
    health = client.get("/api/health")
    assert health.status_code == 200, health.text
    assert health.json()["status"] == "ok"

    metrics = client.get("/api/ml/metrics")
    assert metrics.status_code == 200, metrics.text
    assert "selected_model" in metrics.json()

    forecast = client.get("/api/forecast?commodity=Onion&market=Hubballi&horizon_days=7")
    assert forecast.status_code == 200, forecast.text
    assert len(forecast.json()["forecast"]) == 7

    predict = client.post(
        "/api/ml/predict",
        json={"commodity": "Tomato", "market": "Kolar", "arrival_quantity": 85.0},
    )
    assert predict.status_code == 200, predict.text
    assert predict.json()["predicted_modal_price_rs_per_quintal"] > 0


if __name__ == "__main__":
    run_smoke_tests()
    print("All AgriNexus backend smoke tests passed.")
