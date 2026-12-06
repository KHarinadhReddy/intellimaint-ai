# Single-origin production image for Render / any Docker host.
# Builds the React frontend and serves it from FastAPI (same origin for /api, /ws, /docs, /health).

FROM node:20-slim AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ARG VITE_API_BASE=
ARG VITE_WS_URL=
ENV VITE_API_BASE=${VITE_API_BASE} \
    VITE_WS_URL=${VITE_WS_URL}
RUN npm run build

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HOST=0.0.0.0 \
    PORT=8001 \
    DEBUG=false \
    DATABASE_URL=sqlite:////data/intellimaint.db \
    ML_MODEL_PATH=/data/ml_models \
    CORS_ORIGINS=* \
    SIMULATION_MODE=true \
    STATIC_DIR=/app/static

WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/app ./app
COPY --from=frontend-build /app/frontend/dist ./static

RUN mkdir -p /data /data/ml_models

EXPOSE 8001

HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=5 \
  CMD python -c "import os,urllib.request; urllib.request.urlopen('http://127.0.0.1:%s/health' % os.environ.get('PORT','8001'), timeout=4)" || exit 1

CMD ["sh", "-c", "mkdir -p /data /data/ml_models && if [ ! -f /data/intellimaint.db ]; then python -m app.db.init_db; fi && exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8001}"]
