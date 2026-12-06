from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.crud import crud
from app.schemas.machine import MachineCreate, MachineUpdate, MachineOut, MachineListOut
from app import models

router = APIRouter()


@router.get("", response_model=List[MachineListOut])
def list_machines(
    db: Session = Depends(get_db),
    status: Optional[str] = Query(None),
    criticality: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    q = db.query(models.Machine).filter(models.Machine.is_active == True)  # noqa: E712
    if status:
        q = q.filter(models.Machine.status == status)
    if criticality:
        q = q.filter(models.Machine.criticality == criticality)
    if search:
        q = q.filter(
            (models.Machine.machine_id.ilike(f"%{search}%"))
            | (models.Machine.name.ilike(f"%{search}%"))
            | (models.Machine.machine_type.ilike(f"%{search}%"))
        )
    machines = q.all()
    result = []
    for m in machines:
        latest = crud.get_latest_reading(db, m.machine_id)
        pred = crud.get_latest_prediction(db, m.machine_id)
        result.append(MachineListOut(
            id=m.id, machine_id=m.machine_id, name=m.name,
            machine_type=m.machine_type, location=m.location,
            status=m.status, criticality=m.criticality,
            operating_hours=m.operating_hours, last_maintenance=m.last_maintenance,
            is_active=m.is_active,
            latest_reading={
                "temperature": latest.temperature, "vibration": latest.vibration,
                "sound": latest.sound, "rpm": latest.rpm, "pressure": latest.pressure,
                "current": latest.current, "timestamp": latest.timestamp.isoformat(),
            } if latest else None,
            latest_prediction={
                "failure_probability": pred.failure_probability,
                "risk_level": pred.risk_level,
                "health_score": pred.health_score,
                "rul_hours": pred.rul_hours,
            } if pred else None,
        ))
    return result


@router.get("/{machine_id}", response_model=MachineOut)
def get_machine(machine_id: str, db: Session = Depends(get_db)):
    m = crud.get_machine(db, machine_id)
    if not m:
        raise HTTPException(status_code=404, detail="Machine not found")
    return m


@router.post("", response_model=MachineOut)
def create_machine(machine_in: MachineCreate, db: Session = Depends(get_db)):
    return crud.create_machine(db, machine_in)


@router.patch("/{machine_id}", response_model=MachineOut)
def update_machine(machine_id: str, machine_in: MachineUpdate, db: Session = Depends(get_db)):
    m = crud.update_machine(db, machine_id, machine_in)
    if not m:
        raise HTTPException(status_code=404, detail="Machine not found")
    return m


@router.delete("/{machine_id}")
def delete_machine(machine_id: str, db: Session = Depends(get_db)):
    ok = crud.delete_machine(db, machine_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Machine not found")
    return {"ok": True}
