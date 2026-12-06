from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.crud import crud
from app.schemas.anomaly import AnomalyAlertCreate, AnomalyAlertUpdate, AnomalyAlertOut

router = APIRouter()


@router.get("", response_model=List[AnomalyAlertOut])
def list_alerts(
    unresolved_only: bool = Query(False),
    severity: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    alerts = crud.get_alerts(db, unresolved_only=unresolved_only)
    if severity:
        alerts = [a for a in alerts if a.severity == severity]
    return alerts


@router.get("/{alert_id}", response_model=AnomalyAlertOut)
def get_alert(alert_id: int, db: Session = Depends(get_db)):
    a = db.query(__import__("app.models", fromlist=["AnomalyAlert"]).AnomalyAlert).filter(
        __import__("app.models", fromlist=["AnomalyAlert"]).AnomalyAlert.id == alert_id
    ).first()
    if not a:
        raise HTTPException(status_code=404, detail="Alert not found")
    return a


@router.patch("/{alert_id}", response_model=AnomalyAlertOut)
def update_alert(alert_id: int, alert_in: AnomalyAlertUpdate, db: Session = Depends(get_db)):
    a = crud.update_alert(db, alert_id, alert_in)
    if not a:
        raise HTTPException(status_code=404, detail="Alert not found")
    return a


@router.post("", response_model=AnomalyAlertOut)
def create_alert(alert_in: AnomalyAlertCreate, db: Session = Depends(get_db)):
    return crud.create_alert(db, alert_in)
