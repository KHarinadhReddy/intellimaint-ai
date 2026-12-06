import asyncio
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.api.api_router import api_router
from app.services.simulation_service import simulation_service
from app.websocket.manager import manager

STATIC_DIR = os.path.abspath(os.getenv("STATIC_DIR", os.path.join(os.path.dirname(__file__), "..", "static")))


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Capture the loop so background threads can broadcast WebSocket messages
    manager.set_loop(asyncio.get_running_loop())
    # Start the live simulation loop on startup
    if settings.SIMULATION_MODE:
        simulation_service.start()
    yield
    # Cleanly stop the background thread on shutdown
    simulation_service.stop()


app = FastAPI(
    title=settings.APP_NAME,
    description="AI-Powered Predictive Maintenance & Industrial Equipment Monitoring Platform",
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

_cors_origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()] or ["*"]
_allow_credentials = _cors_origins != ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=_allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")

# WebSocket route at /ws/live (not under /api/v1)
from app.websocket.router import router as websocket_router
app.include_router(websocket_router, prefix="/ws", tags=["websocket"])


@app.get("/health")
def health():
    return {"status": "healthy", "simulation": simulation_service.get_status()}


def _spa_index_path() -> str | None:
    index = os.path.join(STATIC_DIR, "index.html")
    return index if os.path.isfile(index) else None


@app.get("/")
def root():
    index = _spa_index_path()
    if index:
        return FileResponse(index)
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "operational",
        "simulation_mode": settings.SIMULATION_MODE,
    }


# Serve built frontend (single-origin / Render deployment) when present.
if os.path.isdir(STATIC_DIR):
    assets_dir = os.path.join(STATIC_DIR, "assets")
    if os.path.isdir(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def spa_fallback(full_path: str):
        if full_path.startswith(("api", "ws", "docs", "redoc", "openapi.json", "health")):
            raise HTTPException(status_code=404)
        index = _spa_index_path()
        if index:
            candidate = os.path.abspath(os.path.join(STATIC_DIR, full_path))
            if full_path and os.path.isfile(candidate) and candidate.startswith(STATIC_DIR):
                return FileResponse(candidate)
            return FileResponse(index)
        raise HTTPException(status_code=404)
