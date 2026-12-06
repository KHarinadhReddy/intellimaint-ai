from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.crud import crud

router = APIRouter()


@router.get("/summary")
def rul_summary(db: Session = Depends(get_db)):
    machines = crud.get_machines(db, limit=10000)
    seen = {}
    for m in machines:
        pred = crud.get_latest_prediction(db, m.machine_id)
        if pred is not None:
            seen[m.machine_id] = pred
    ruls = [p.rul_hours for p in seen.values() if p.rul_hours is not None]
    avg = (sum(ruls) / len(ruls)) if ruls else 0
    critical = sum(1 for r in ruls if r < 72)  # < 3 days
    return {
        "average_rul_hours": round(avg, 1),
        "average_rul_days": round(avg / 24.0, 1),
        "machines_critical_rul": critical,
        "total_machines": len(seen),
    }


@router.get("/{machine_id}")
def rul_for_machine(machine_id: str, db: Session = Depends(get_db)):
    pred = crud.get_latest_prediction(db, machine_id)
    if not pred:
        raise HTTPException(status_code=404, detail="No prediction found for machine")
    return {
        "machine_id": machine_id,
        "rul_hours": pred.rul_hours,
        "rul_days": round((pred.rul_hours or 0) / 24.0, 1),
        "confidence": pred.confidence,
        "health_score": pred.health_score,
        "computed_at": pred.computed_at,
        "data_source": pred.data_source,
    }
