from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.config import settings
from app.services.simulation_service import simulation_service

router = APIRouter()


@router.get("")
def get_settings():
    status = simulation_service.get_status()
    return {
        "simulation_mode": settings.SIMULATION_MODE,
        "simulation_interval_seconds": settings.SIMULATION_INTERVAL_SECONDS,
        "seed_historical_days": settings.SEED_HISTORICAL_DAYS,
        "models_ready": simulation_service._models_ready,
        "simulation_running": status["running"],
        "active_scenario": simulation_service.active_scenario,
        "version": settings.APP_VERSION,
    }


@router.post("/simulation/start")
def start_simulation():
    simulation_service.start()
    return {"status": "started"}


@router.post("/simulation/stop")
def stop_simulation():
    simulation_service.stop()
    return {"status": "stopped"}


@router.post("/retrain")
def retrain_models():
    """Re-train all ML models on synthetic data and reload them into the simulation service."""
    from app.ml.train_models import main as train_main

    train_main()
    simulation_service._load_models()
    return {"status": "retrained", "models_ready": simulation_service._models_ready}
