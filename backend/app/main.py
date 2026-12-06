import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.api_router import api_router
from app.services.simulation_service import simulation_service
from app.websocket.manager import manager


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


@app.get("/")
def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "operational",
        "simulation_mode": settings.SIMULATION_MODE,
    }


@app.get("/health")
def health():
    return {"status": "healthy", "simulation": simulation_service.get_status()}
