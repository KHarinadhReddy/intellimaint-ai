from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.crud import crud
from app.schemas.reading import SensorReadingCreate, SensorReadingOut

router = APIRouter()


@router.get("/latest/{machine_id}", response_model=Optional[SensorReadingOut])
def latest_reading(machine_id: str, db: Session = Depends(get_db)):
    return crud.get_latest_reading(db, machine_id)


@router.get("/history/{machine_id}", response_model=List[SensorReadingOut])
def reading_history(
    machine_id: str,
    hours: int = Query(24, ge=1, le=720),
    db: Session = Depends(get_db),
):
    return crud.get_readings_history(db, machine_id, hours=hours)


@router.post("", response_model=SensorReadingOut)
def create_reading(reading_in: SensorReadingCreate, db: Session = Depends(get_db)):
    return crud.create_reading(db, reading_in)
