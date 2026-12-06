from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.crud import crud
from app.schemas.prediction import PredictionCreate, PredictionOut

router = APIRouter()


@router.get("/latest/{machine_id}", response_model=Optional[PredictionOut])
def latest_prediction(machine_id: str, db: Session = Depends(get_db)):
    return crud.get_latest_prediction(db, machine_id)


@router.get("/history/{machine_id}", response_model=List[PredictionOut])
def prediction_history(
    machine_id: str,
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    return crud.get_predictions_history(db, machine_id, limit=limit)


@router.get("/summary")
def predictions_summary(db: Session = Depends(get_db)):
    from app.models import Prediction, Machine

    machines = db.query(Machine).filter(Machine.is_active == True).all()  # noqa: E712
    latest = []
    for m in machines:
        p = crud.get_latest_prediction(db, m.machine_id)
        if p:
            latest.append(p)

    total = len(latest)
    critical = sum(1 for p in latest if p.risk_level == "critical")
    high = sum(1 for p in latest if p.risk_level == "high")
    warning = sum(1 for p in latest if p.risk_level in ("warning", "medium"))
    avg_health = (sum(p.health_score for p in latest) / total) if total else 0
    avg_prob = (sum(p.failure_probability for p in latest) / total) if total else 0
    return {
        "total_machines": total,
        "critical_risk": critical,
        "high_risk": high,
        "warning_risk": warning,
        "average_health": round(avg_health, 1),
        "average_failure_probability": round(avg_prob, 1),
        "predicted_failures": critical + high,
    }
