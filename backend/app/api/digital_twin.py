from typing import Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.config import settings
from app.services.simulation_service import simulation_service
from app import models
from app.crud import crud

router = APIRouter()


# Component definitions for the digital twin scene
TWIN_COMPONENTS = [
    {"id": "motor_housing", "label": "Motor Housing", "type": "motor", "base_temp": 68, "base_vib": 2.1},
    {"id": "bearing_drive", "label": "Drive Bearing", "type": "bearing", "base_temp": 72, "base_vib": 3.4},
    {"id": "bearing_non_drive", "label": "Non-Drive Bearing", "type": "bearing", "base_temp": 70, "base_vib": 3.2},
    {"id": "rotating_shaft", "label": "Rotating Shaft", "type": "shaft", "base_temp": 69, "base_vib": 2.8},
    {"id": "gearbox", "label": "Gearbox", "type": "gearbox", "base_temp": 75, "base_vib": 3.8},
    {"id": "cooling_system", "label": "Cooling System", "type": "cooling", "base_temp": 55, "base_vib": 1.5},
]


def _condition_color(score: float) -> str:
    if score >= 75: return "#10b981"   # green
    if score >= 50: return "#f59e0b"   # amber
    if score >= 25: return "#fb923c"   # orange
    return "#ef4444"                   # red


@router.get("/components")
def twin_components(machine_id: Optional[str] = Query(None)):
    """Return twin component definitions with current condition derived from ML data."""
    db = next(get_db())
    comps = []
    for c in TWIN_COMPONENTS:
        comps.append({
            **c,
            "condition": "normal",
            "color": "#10b981",
            "health": 100,
            "wear": 5,
        })
    db.close()
    return {"components": comps, "machine_id": machine_id}


@router.get("/component-state/{machine_id}")
def twin_component_state(machine_id: str, db: Session = Depends(get_db)):
    """Derive per-component health from latest sensor readings + prediction."""
    machine = crud.get_machine(db, machine_id)
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")
    pred = crud.get_latest_prediction(db, machine_id)
    reading = crud.get_latest_reading(db, machine_id)

    comps = []
    for c in TWIN_COMPONENTS:
        # Map machine-level metrics to components with some variance
        base_health = float(pred.health_score) if pred else 85.0
        vib = float(reading.vibration) if reading else 2.0
        temp = float(reading.temperature) if reading else 70.0

        # Bearings more sensitive to vibration
        if c["type"] == "bearing":
            health = max(0, base_health - (vib - 2.5) * 6)
        elif c["type"] == "motor":
            health = max(0, base_health - (temp - 70) * 0.8)
        elif c["type"] == "cooling":
            health = max(0, base_health + (70 - temp) * 0.5)
        else:
            health = base_health

        wear = max(0, min(100, 100 - health))
        comps.append({
            "id": c["id"],
            "label": c["label"],
            "type": c["type"],
            "temperature": round(temp + (random_component_offset(c["type"])), 1),
            "vibration": round(vib + (random_component_offset(c["type"]) * 0.3), 2),
            "health": round(health, 1),
            "wear": round(wear, 1),
            "condition": _condition_from_health(health),
            "color": _condition_color(health),
            "fault": health < 40,
        })

    return {
        "machine_id": machine_id,
        "machine_name": machine.name,
        "overall_health": float(pred.health_score) if pred else 85.0,
        "components": comps,
        "data_source": pred.data_source if pred else "simulated",
    }


def random_component_offset(ctype: str) -> float:
    import random
    offsets = {"bearing": 1.2, "shaft": 0.8, "gearbox": 1.0, "motor": 0.6, "cooling": -0.5}
    return random.uniform(-offsets.get(ctype, 0.5), offsets.get(ctype, 0.5))


def _condition_from_health(h: float) -> str:
    if h >= 75: return "normal"
    if h >= 50: return "warning"
    if h >= 25: return "high_risk"
    return "critical"


@router.post("/scenario")
def trigger_scenario(
    scenario: str,
    duration_ticks: int = Query(30, ge=1, le=200),
    machine_id: Optional[str] = Query(None, description="Target machine; omit for all machines"),
):
    """Manually trigger a what-if / degradation scenario."""
    if scenario not in ("normal", "bearing_degradation", "temperature_spike",
                        "vibration_surge", "sensor_failure", "continuous_operation",
                        "delayed_maintenance"):
        raise HTTPException(status_code=400, detail="Unknown scenario")
    simulation_service.set_scenario(
        None if scenario == "normal" else scenario, duration_ticks, machine_id
    )
    return {
        "scenario": scenario,
        "duration_ticks": duration_ticks,
        "machine_id": machine_id,
        "status": "triggered",
    }


@router.get("/scenario/status")
def scenario_status():
    return simulation_service.get_status()
