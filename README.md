# IntelliMaint AI

**Predict Failures. Prevent Downtime. Optimize Performance.**

A full-stack AI-powered predictive maintenance platform prototype with live sensor simulation, LSTM-based Remaining Useful Life (RUL) estimation, Random Forest failure prediction, Isolation Forest anomaly detection, SHAP explainability, an interactive Digital Twin, intelligent maintenance optimization, and an AI Maintenance Copilot.

## Demo Workflow (built-in)

1. Five simulated machines appear on the dashboard with live sensor readings.
2. Select **M-102 (Centrifugal Pump)** → open Digital Twin.
3. Trigger **Bearing Degradation** scenario → vibration & temperature climb.
4. Isolation Forest detects anomaly → alert raised.
5. Random Forest predicts failure category + probability.
6. LSTM estimates Remaining Useful Life.
7. XAI panel explains *why* (top contributing sensors).
8. Twin highlights the affected bearing in red.
9. Maintenance Planner auto-recommends a work order with cost & downtime.
10. Create work order → dashboard KPIs update.

## Architecture

```
frontend/   React 18 + TypeScript + Tailwind + Recharts + Zustand + Framer Motion
backend/    FastAPI + SQLAlchemy (SQLite) + PyTorch + scikit-learn + SHAP
ml_models/  Trained Isolation Forest, Random Forest, LSTM (auto-generated)
```

## Prerequisites

- Python 3.10+ (3.13 tested)
- Node.js 18+ & npm

## Quick Start

### 1. Backend

```bash
cd backend
cp .env.example .env   # .env already present
pip install -r requirements.txt
python -m app.db.init_db       # seed DB + train ML models
uvicorn app.main:app --reload --port 8001
```

Backend API: `http://localhost:8001`  
Interactive API docs: `http://localhost:8001/docs`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## Key Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/v1/machines` | Fleet list with latest readings/predictions |
| `GET /api/v1/readings/history/{id}` | Sensor history |
| `GET /api/v1/predictions/latest/{id}` | Failure prediction |
| `GET /api/v1/rul/{id}` | Remaining Useful Life |
| `GET /api/v1/anomalies` | Alerts (ack/resolve via PATCH) |
| `GET /api/v1/digital-twin/component-state/{id}` | Twin component health |
| `POST /api/v1/digital-twin/scenario` | Trigger what-if scenario |
| `GET /api/v1/xai/explain/{id}` | SHAP explanation |
| `POST /api/v1/maintenance/work-orders` | Create work order |
| `POST /api/v1/copilot/chat` | Ask the AI copilot |
| `GET /api/v1/reports/export/csv/all` | CSV export |
| `GET /api/v1/reports/pdf/{id}` | PDF report |
| `WS /api/v1/ws/live` | Live sensor WebSocket |

## Five Prioritized Features

1. **Live industrial sensor simulation** — WebSocket-driven readings every 3s, 3 operating modes (normal/warning/critical), manual scenario triggers.
2. **AI failure prediction & RUL** — Random Forest (failure category + probability) + PyTorch LSTM (RUL), with model vs. rule-based badges.
3. **Interactive Digital Twin** — Component-level health/wear with color-coded conditions and what-if scenarios.
4. **Explainable AI** — SHAP feature contributions + human-readable why explanations.
5. **Intelligent maintenance optimization** — Auto work-order recommendations, technician assignment, cost/downtime estimates.

## Data & Transparency

Every prediction includes `data_source` (`model`, `rule-based`, or `simulated`), `model_version`, and `confidence` so the UI never hides whether a number came from a trained model or a heuristic. Synthetic datasets are used for training; an MQTT/ESP32 ingestion path is present behind `SIMULATION_MODE`.

## Project Structure

```
backend/     app/api, app/ml, app/crud, app/models, app/services, app/websocket, app/db
frontend/    src/components, src/pages, src/store, src/services, src/twin, src/charts
```
