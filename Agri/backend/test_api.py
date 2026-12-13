"""Smoke tests for AgriNexus FastAPI backend and saved ML prediction endpoints."""
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def run_smoke_tests() -> None:
    health = client.get("/api/health")
    assert health.status_code == 200, health.text
    assert health.json()["status"] == "ok"

    metadata = client.get("/api/metadata")
    assert metadata.status_code == 200, metadata.text
    assert len(metadata.json()["crops"]) == 15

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

    supply_demand = client.get("/api/supply-demand?commodity=Rice")
    assert supply_demand.status_code == 200, supply_demand.text
    assert len(supply_demand.json()["markets"]) > 0

    alerts = client.get("/api/saturation/alerts?commodity=Onion")
    assert alerts.status_code == 200, alerts.text
    assert "alerts" in alerts.json()

    quality = client.get("/api/data-quality")
    assert quality.status_code == 200, quality.text
    assert "sources" in quality.json()

    sms_status = client.get("/api/buyer-sms/status")
    assert sms_status.status_code == 200, sms_status.text
    assert "configured" in sms_status.json()

    sellers_report = client.get("/api/reports/sellers")
    assert sellers_report.status_code == 200, sellers_report.text
    assert "records" in sellers_report.json()

    buyers_report = client.get("/api/reports/buyers")
    assert buyers_report.status_code == 200, buyers_report.text
    assert "records" in buyers_report.json()

    weather_agreements = client.get("/api/weather/agreements")
    assert weather_agreements.status_code == 200, weather_agreements.text
    assert "agreements" in weather_agreements.json()


if __name__ == "__main__":
    run_smoke_tests()
    print("All AgriNexus backend smoke tests passed.")
