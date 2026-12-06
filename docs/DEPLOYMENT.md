# Deploy IntelliMaint AI to a cloud server

IntelliMaint is a two-tier prototype:

- **backend/** FastAPI + SQLAlchemy + SQLite + PyTorch/scikit-learn/SHAP, port `8001`
- **frontend/** React + TypeScript + Vite, built to static `dist/`

The included Docker artifacts package both tiers into a **single-origin cloud deployment**. The public port is `80`. `/api`, `/health`, `/docs`, and `/ws` are reverse-proxied to FastAPI; all other paths serve the SPA. The frontend is built with empty `VITE_API_BASE`/`VITE_WS_URL`, so it uses the public origin and `ws://`/`wss://` automatically.

> A local `http://localhost:...` process is not internet-accessible. You need a cloud VM/server (or managed container platform), a public IP/domain, open ports, and HTTPS in front for production.

## 1. Cloud server requirements

Recommended Ubuntu/Debian Linux VM:

- **Build/runtime:** Docker Engine + Docker Compose v2
- **CPU/RAM:** 2 CPU / 4 GB minimum; **4 CPU / 8 GB** recommended for the first image build + ML training
- **Disk:** 10 GB+; persistent disk for `intellimaint-data`
- **Network:** inbound `80` (and `443` if you terminate TLS on the VM); outbound internet for image builds
- **Python/Node are not required on the host** when using Docker

## 2. Deploy with Docker Compose

```bash
# On the cloud server
git clone <your-repo-url> predictive_maintainance
cd predictive_maintainance

cp deploy/.env.example deploy/.env
# Edit deploy/.env:
#   SECRET_KEY=<long random string>      # e.g. openssl rand -hex 32
#   CORS_ORIGINS=https://app.example.com # or your public origin; "*" only for an open demo
#   WEB_PORT=80
#   VITE_API_BASE=                       # empty = same public origin
#   VITE_WS_URL=                         # empty = same origin /ws/live

docker compose --env-file deploy/.env up -d --build
```

Check status:

```bash
docker compose ps
docker compose logs -f backend web
```

Open:

- SPA: `http://<cloud-ip>` (or `https://app.example.com`)
- Health: `http://<cloud-ip>/health`
- API docs: `http://<cloud-ip>/docs`
- API: `http://<cloud-ip>/api/v1/machines`
- WebSocket: `ws://<cloud-ip>/ws/live` (`wss://...` behind HTTPS)

Stop/restart:

```bash
docker compose stop
docker compose start
docker compose up -d --build
docker compose down
```

### First-run behavior

On first startup with an empty `intellimaint-data` volume, `backend`:

1. Creates SQLite tables in `/data/intellimaint.db`
2. Seeds 5 simulated machines + historical readings + spares/technicians
3. Trains Isolation Forest, Random Forest, LSTM
4. Saves model artifacts to `/data/ml_models`
5. Starts the live simulation

On subsequent restarts, it reuses `/data/intellimaint.db` and `/data/ml_models`. Back up `intellimaint-data`. The included `init_db` is **not intended to run repeatedly against a populated DB** in this prototype; Docker Compose only runs it when `/data/intellimaint.db` is absent.

### Persistent data

```bash
docker volume ls
docker compose down            # keeps data
docker compose down -v         # DELETES intellimaint-data; only use intentionally
```

## 3. HTTPS for production

Serve HTTPS in front of `web` with your provider's load balancer, **Caddy**, **Traefik**, **Nginx + Certbot**, or **Cloudflare Tunnel**. Requirements:

- Terminate TLS on `443`
- Forward `/` to `web:80`
- **WebSocket passthrough for `/ws`** with `Upgrade`/`Connection` headers and long read timeouts
- `X-Forwarded-Proto: https`, `X-Forwarded-For`
- Set `CORS_ORIGINS` to your exact `https://` origin(s)
- Frontend WebSocket resolves `wss://` automatically when `window.location.protocol === 'https:'`

If API and SPA are on different domains, don't use the bundled single-origin `web` container. Build `frontend` separately with:

```bash
VITE_API_BASE=https://api.example.com
VITE_WS_URL=wss://api.example.com
```

expose backend `8001`, restrict network access, and set `CORS_ORIGINS=https://app.example.com` on the backend.

## 4. Security notes for a public cloud deployment

This is a **prototype**, not a hardened production app.

- No end-user authentication/authorization is included. Public `CORS_ORIGINS=*` + public `/api` exposes **all** endpoints, including `POST /api/v1/settings/retrain`, `/api/v1/settings/simulation/*`, scenario triggers, work-order creation, spares, and alert ack/resolve.
- Recommended: put the app behind **Cloudflare Access / SSO**, **VPN**, **nginx basic-auth**, or an API gateway; restrict inbound IPs; set a strong `SECRET_KEY`; use `CORS_ORIGINS=<exact origin>`.
- For multiple workers / real users, replace SQLite with **PostgreSQL** (`DATABASE_URL=postgresql+psycopg://...`, add a Postgres driver, run migrations, redesign concurrent writes) and run one writer for the simulation.
- Simulated sensor data is clearly labeled; MQTT/ESP32 requires broker credentials and `SIMULATION_MODE=mqtt`.
- `ML_MODEL_PATH` and `DATABASE_URL` must point to a **writable persistent** directory in production.

## 5. Non-Docker cloud deployment (manual)

```bash
# backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # set DEBUG=false, SECRET_KEY, DATABASE_URL, ML_MODEL_PATH, CORS_ORIGINS
python -m app.db.init_db        # run once on an empty DB
uvicorn app.main:app --host 0.0.0.0 --port 8001

# frontend (separate build)
cd ../frontend
npm ci
VITE_API_BASE= VITE_WS_URL= npm run build   # same-origin behind reverse proxy
# serve dist/ with Nginx/Caddy and proxy /api + /ws to backend
```

## Current environment status

The included agent session has no cloud provider CLI/credentials (`gcloud`, `az`, `aws`, `fly`, `vercel`, `netlify`, `railway`, `docker`, etc. were not available in this runtime). The artifacts above are created; actual internet deployment still requires a cloud server/provider account and, for HTTPS, a domain + TLS configuration.
