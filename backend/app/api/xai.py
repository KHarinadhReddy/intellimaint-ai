from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.crud import crud
from app import models
from app.ml.xai import XAIExplainer

router = APIRouter()

explainer = XAIExplainer()
explainer.load()


@router.get("/explain/{machine_id}")
def explain_machine(machine_id: str, db: Session = Depends(get_db)):
    pred = crud.get_latest_prediction(db, machine_id)
    reading = crud.get_latest_reading(db, machine_id)
    if not reading:
        raise HTTPException(status_code=404, detail="No sensor data for machine")

    # Baseline = recent history average
    history = crud.get_readings_history(db, machine_id, hours=168)
    baseline = [
        {
            "machine_id": r.machine_id, "timestamp": r.timestamp,
            "temperature": r.temperature, "vibration": r.vibration, "sound": r.sound,
            "rpm": r.rpm, "pressure": r.pressure, "current": r.current,
            "operating_hours": r.operating_hours,
        }
        for r in history
    ]

    reading_dict = {
        "machine_id": reading.machine_id, "timestamp": reading.timestamp,
        "temperature": reading.temperature, "vibration": reading.vibration,
        "sound": reading.sound, "rpm": reading.rpm, "pressure": reading.pressure,
        "current": reading.current, "operating_hours": reading.operating_hours,
    }

    explanation = explainer.explain(reading_dict, baseline if baseline else None)

    return {
        "machine_id": machine_id,
        "failure_probability": float(pred.failure_probability) if pred else 0,
        "risk_level": pred.risk_level if pred else "unknown",
        "health_score": float(pred.health_score) if pred else 0,
        "explanation": explanation["explanation"],
        "top_features": explanation["top_features"],
        "shap_available": explanation["shap_available"],
        "note": explanation["note"],
        "data_source": pred.data_source if pred else "simulated",
    }
