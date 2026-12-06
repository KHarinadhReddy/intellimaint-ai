from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.crud import crud
from app.schemas.maintenance import (
    WorkOrderCreate, WorkOrderUpdate, WorkOrderOut,
    TechnicianCreate, TechnicianOut,
)

router = APIRouter()


# --- Work Orders ---
@router.get("/work-orders", response_model=List[WorkOrderOut])
def list_work_orders(db: Session = Depends(get_db)):
    return crud.get_work_orders(db)


@router.get("/work-orders/{wo_id}", response_model=WorkOrderOut)
def get_work_order(wo_id: str, db: Session = Depends(get_db)):
    w = crud.get_work_order(db, wo_id)
    if not w:
        raise HTTPException(status_code=404, detail="Work order not found")
    return w


@router.post("/work-orders", response_model=WorkOrderOut)
def create_work_order(wo_in: WorkOrderCreate, db: Session = Depends(get_db)):
    return crud.create_work_order(db, wo_in)


@router.patch("/work-orders/{wo_id}", response_model=WorkOrderOut)
def update_work_order(wo_id: str, wo_in: WorkOrderUpdate, db: Session = Depends(get_db)):
    w = crud.update_work_order(db, wo_id, wo_in)
    if not w:
        raise HTTPException(status_code=404, detail="Work order not found")
    return w


# --- Technicians ---
@router.get("/technicians", response_model=List[TechnicianOut])
def list_technicians(db: Session = Depends(get_db)):
    return crud.get_technicians(db)


@router.post("/technicians", response_model=TechnicianOut)
def create_technician(tech_in: TechnicianCreate, db: Session = Depends(get_db)):
    return crud.create_technician(db, tech_in)


# --- Optimization / Recommendation ---
@router.get("/recommendations")
def maintenance_recommendations(db: Session = Depends(get_db)):
    """Auto-recommend which machines need maintenance first."""
    preds = db.query(__import__("app.models", fromlist=["Prediction"]).Prediction).all()
    latest_by_machine = {}
    for p in preds:
        latest_by_machine[p.machine_id] = p  # last wins (desc order in crud, but safety)

    recs = []
    for mid, p in latest_by_machine.items():
        score = p.failure_probability + (50 if p.risk_level == "critical" else 0) + (25 if p.risk_level == "high" else 0)
        recs.append({
            "machine_id": mid,
            "failure_probability": p.failure_probability,
            "risk_level": p.risk_level,
            "rul_hours": p.rul_hours,
            "priority_score": round(score, 1),
            "recommended_activity": _activity_for(p.failure_category or "normal"),
            "urgency": "immediate" if p.risk_level == "critical" else ("soon" if p.risk_level == "high" else "planned"),
        })
    recs.sort(key=lambda x: x["priority_score"], reverse=True)
    return {"recommendations": recs}


def _activity_for(category: str) -> str:
    m = {
        "bearing_wear": "Replace bearings and inspect shaft alignment",
        "motor_overheat": "Inspect cooling system and motor windings",
        "electrical_fault": "Check electrical connections and current draw",
        "lubrication_issue": "Re-lubricate moving parts and check seals",
        "misalignment": "Perform shaft alignment and coupling check",
        "sensor_drift": "Recalibrate or replace faulty sensor",
        "normal": "Routine preventive inspection",
    }
    return m.get(category, "General inspection")
