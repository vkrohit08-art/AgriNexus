# AGRI NEXUS
Smart Agricultural Market Intelligence Platform for Crop Price Forecasting, Supply-Demand Analysis, and Optimal Market Recommendations.

## Architecture
- **Frontend (`Agri/frontend`):** React 18, Vite, Tailwind CSS, Recharts, Leaflet/OpenStreetMap, Lucide React, multi-language support (`i18n.js`), `AIChatbot`, `ReportsPage`, and `WeatherProtectionPage`.
- **Backend (`Agri/backend`):** FastAPI, Pandas, NumPy, scikit-learn, Joblib, ReportLab (`reports_service.py`), Twilio/MSG91 transactional SMS (`sms_service.py`), and Open-Meteo weather monitoring (`weather_service.py`).
- **Reports & Registers:** Seller Sales & Payment Register and Buyer Purchase & Payment Register PDFs stored in `Agri/backend/reports/`.
- **Weather & Crop Protection:** Live 7-day Open-Meteo forecasts, Green/Yellow/Orange/Red alerts, agreement-based weather monitoring, and crop damage reporting.
- **ML Pipeline (`Agri/backend/train_model.py`):** Chronological split (`162,300` clean rows across `15` crops and `10` Karnataka markets) comparing Ridge, RandomForest, ExtraTrees, and tuned `HistGradientBoostingRegressor` (`R² = 0.98486`, `MAE = 208.48 Rs/qtl` on held-out test dates). Saved at `Agri/backend/models/price_forecast_pipeline.joblib`.
- **Deployment Configs:** Render (`render.yaml`), Cloudflare Pages (`Agri/frontend/wrangler.toml`, `Agri/frontend/public/_redirects`), and Supabase schema migration (`supabase/migrations/20261212000001_init_agrimind_uploads.sql`).

## Local Development

### Backend
```powershell
cd Agri/backend
pip install -r requirements.txt
python -m uvicorn main:app --port 8000
```

### Frontend
```powershell
cd Agri/frontend
npm install
npm run dev
```

### Run Smoke & Integration Tests
```powershell
cd Agri/backend
python test_api.py
python test_reports_and_weather.py
```

### Key New Endpoints
- `GET /api/reports/sellers/download` & `GET /api/reports/buyers/download`
- `GET /api/buyer-sms/status` & `GET /api/buyer-sms/logs`
- `GET /api/weather/dashboard`, `POST /api/weather/agreements`, `POST /api/weather/damage-reports`
