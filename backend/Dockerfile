FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HOST=0.0.0.0 \
    PORT=8001 \
    DEBUG=false \
    DATABASE_URL=sqlite:////data/intellimaint.db \
    ML_MODEL_PATH=/data/ml_models \
    CORS_ORIGINS=* \
    SIMULATION_MODE=true

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app

RUN mkdir -p /data /data/ml_models

EXPOSE 8001

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=5 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8001/health', timeout=4)" || exit 1

CMD ["sh", "-c", "mkdir -p /data /data/ml_models && if [ ! -f /data/intellimaint.db ]; then python -m app.db.init_db; fi && exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8001}"]
