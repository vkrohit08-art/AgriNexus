"""Integration tests for Seller/Buyer Register PDFs, SMS logs, and Weather & Crop Protection."""
import os
import tempfile
from pathlib import Path

from fastapi.testclient import TestClient

from main import app
from sms_service import format_buyer_request_sms


def run_feature_tests() -> None:
    tmp_db = Path(tempfile.gettempdir()) / "agrinexus_feature_test.sqlite3"
    if tmp_db.exists():
        tmp_db.unlink()

    old_db = os.environ.get("AGRIMIND_BUYER_ORDERS_DB")
    os.environ["AGRIMIND_BUYER_ORDERS_DB"] = str(tmp_db)
    try:
        import main as main_mod
        main_mod.BUYER_ORDERS_DB = tmp_db
        client = TestClient(app)

        # 1. Seller listing + Register PDF
        seller = client.post(
            "/api/seller-listings",
            json={
                "seller_name": "Ramesh Patil",
                "commodity": "Onion",
                "available_quantity_quintals": 30,
                "price_per_quintal": 2400,
                "location": "Hubballi",
                "contact_details": "9876543210",
                "quantity_bags": "60 bags",
                "mandi_charges": 200,
                "amount_paid": 50000,
                "payment_mode": "UPI",
                "buyer_agent_name": "Kaveri Traders",
            },
        )
        assert seller.status_code == 200, seller.text
        seller_pdf = client.get("/api/reports/sellers/download")
        assert seller_pdf.status_code == 200 and seller_pdf.content.startswith(b"%PDF")

        # 2. Buyer order + SMS logs + Register PDF
        buyer = client.post(
            "/api/buyer-orders",
            json={
                "client_id": "testclient98765",
                "company_name": "Brigade Enterprises Ltd",
                "buyer_phone": "+919876543210",
                "request_type": "crop_purchase",
                "commodity": "Onion",
                "market": "Hubballi",
                "quantity_quintals": 25,
                "expected_price": 2350,
                "sms_consent": True,
            },
        )
        assert buyer.status_code == 200, buyer.text
        order_id = buyer.json()["order"]["id"]
        msg = format_buyer_request_sms("Brigade Enterprises Ltd", "Onion", 25, order_id)
        assert "AGRI NEXUS - New Buyer Request" in msg

        logs = client.get("/api/buyer-sms/logs")
        assert logs.status_code == 200 and len(logs.json()["logs"]) >= 1
        assert logs.json()["logs"][0]["recipient_phone"].startswith("******")

        buyer_pdf = client.get("/api/reports/buyers/download")
        assert buyer_pdf.status_code == 200 and buyer_pdf.content.startswith(b"%PDF")

        # 3. Weather agreement + damage report + resolve
        ag = client.post(
            "/api/weather/agreements",
            json={
                "farmer_name": "Suresh Gowda",
                "farmer_phone": "9876543210",
                "buyer_name": "Brigade Agro Ltd",
                "commodity": "Wheat",
                "quantity_quintals": 100,
                "agreed_price": 2600,
                "farm_location": "Hubballi",
                "agreement_date": "2026-12-13",
                "collection_date": "2026-12-20",
            },
        )
        assert ag.status_code == 200, ag.text
        ag_id = ag.json()["agreement"]["id"]

        dmg = client.post(
            "/api/weather/damage-reports",
            data={
                "agreement_id": ag_id,
                "farmer_name": "Suresh Gowda",
                "disaster_type": "Heavy Rainfall",
                "damage_percentage": "20",
                "description": "Minor waterlogging near field edge",
            },
        )
        assert dmg.status_code == 200, dmg.text

        resolved = client.post(f"/api/weather/agreements/{ag_id}/resolve")
        assert resolved.status_code == 200 and resolved.json()["agreement"]["weather_risk_status"] == "Resolved"
    finally:
        if old_db is None:
            os.environ.pop("AGRIMIND_BUYER_ORDERS_DB", None)
        else:
            os.environ["AGRIMIND_BUYER_ORDERS_DB"] = old_db
        if tmp_db.exists():
            try:
                tmp_db.unlink()
            except OSError:
                pass


if __name__ == "__main__":
    run_feature_tests()
    print("All Reports, SMS, and Weather integration tests passed.")
