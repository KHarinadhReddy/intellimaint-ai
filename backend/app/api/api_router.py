from fastapi import APIRouter

from app.api import (
    machines,
    readings,
    predictions,
    rul,
    anomalies,
    maintenance,
    spares,
    copilot,
    digital_twin,
    xai,
    reports,
    settings as settings_api,
)
from app.websocket.router import router as websocket_router  # noqa: F401

api_router = APIRouter()

api_router.include_router(machines.router, prefix="/machines", tags=["machines"])
api_router.include_router(readings.router, prefix="/readings", tags=["readings"])
api_router.include_router(predictions.router, prefix="/predictions", tags=["predictions"])
api_router.include_router(rul.router, prefix="/rul", tags=["remaining-useful-life"])
api_router.include_router(anomalies.router, prefix="/anomalies", tags=["anomalies"])
api_router.include_router(maintenance.router, prefix="/maintenance", tags=["maintenance"])
api_router.include_router(spares.router, prefix="/spares", tags=["spare-parts"])
api_router.include_router(copilot.router, prefix="/copilot", tags=["copilot"])
api_router.include_router(digital_twin.router, prefix="/digital-twin", tags=["digital-twin"])
api_router.include_router(xai.router, prefix="/xai", tags=["explainable-ai"])
api_router.include_router(reports.router, prefix="/reports", tags=["reports"])
api_router.include_router(settings_api.router, prefix="/settings", tags=["settings"])
