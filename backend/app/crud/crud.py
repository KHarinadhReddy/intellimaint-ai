from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import desc, func

from app.models import (
    Machine, MachineProfile, SensorReading, Prediction,
    AnomalyAlert, WorkOrder, Technician, SparePart, ModelMetadata,
)
from app.schemas import (
    MachineCreate, MachineUpdate, MachineOut,
    SensorReadingCreate, SensorReadingOut,
    PredictionCreate, PredictionOut,
    AnomalyAlertCreate, AnomalyAlertUpdate, AnomalyAlertOut,
    WorkOrderCreate, WorkOrderUpdate, WorkOrderOut,
    TechnicianCreate, TechnicianOut,
    SparePartCreate, SparePartOut,
)


# ---------------------------------------------------------------------------
# Machines
# ---------------------------------------------------------------------------
def get_machine(db: Session, machine_id: str) -> Optional[Machine]:
    return db.query(Machine).filter(Machine.machine_id == machine_id).first()


def get_machines(db: Session, skip: int = 0, limit: int = 100) -> List[Machine]:
    return db.query(Machine).offset(skip).limit(limit).all()


def create_machine(db: Session, machine_in: MachineCreate) -> Machine:
    db_obj = Machine(**machine_in.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj


def update_machine(db: Session, machine_id: str, machine_in: MachineUpdate) -> Optional[Machine]:
    db_obj = get_machine(db, machine_id)
    if not db_obj:
        return None
    data = machine_in.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(db_obj, field, value)
    db.commit()
    db.refresh(db_obj)
    return db_obj


def delete_machine(db: Session, machine_id: str) -> bool:
    db_obj = get_machine(db, machine_id)
    if not db_obj:
        return False
    db.delete(db_obj)
    db.commit()
    return True


# ---------------------------------------------------------------------------
# Machine Profiles
# ---------------------------------------------------------------------------
def get_profile(db: Session, machine_id: str) -> Optional[MachineProfile]:
    return db.query(MachineProfile).filter(MachineProfile.machine_id == machine_id).first()


def create_or_update_profile(db: Session, machine_id: str, values: Dict[str, Any]) -> MachineProfile:
    profile = get_profile(db, machine_id)
    if not profile:
        profile = MachineProfile(machine_id=machine_id, **values)
        db.add(profile)
    else:
        for field, value in values.items():
            setattr(profile, field, value)
    db.commit()
    db.refresh(profile)
    return profile


# ---------------------------------------------------------------------------
# Sensor Readings
# ---------------------------------------------------------------------------
def create_reading(db: Session, reading_in: SensorReadingCreate) -> SensorReading:
    db_obj = SensorReading(**reading_in.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj


def get_latest_reading(db: Session, machine_id: str) -> Optional[SensorReading]:
    return (
        db.query(SensorReading)
        .filter(SensorReading.machine_id == machine_id)
        .order_by(desc(SensorReading.timestamp))
        .first()
    )


def get_readings_history(
    db: Session, machine_id: str, hours: int = 24
) -> List[SensorReading]:
    since = datetime.utcnow() - timedelta(hours=hours)
    return (
        db.query(SensorReading)
        .filter(SensorReading.machine_id == machine_id)
        .filter(SensorReading.timestamp >= since)
        .order_by(SensorReading.timestamp)
        .all()
    )


# ---------------------------------------------------------------------------
# Predictions
# ---------------------------------------------------------------------------
def create_prediction(db: Session, prediction_in: PredictionCreate) -> Prediction:
    db_obj = Prediction(**prediction_in.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj


def get_latest_prediction(db: Session, machine_id: str) -> Optional[Prediction]:
    return (
        db.query(Prediction)
        .filter(Prediction.machine_id == machine_id)
        .order_by(desc(Prediction.computed_at))
        .first()
    )


def get_predictions_history(
    db: Session, machine_id: str, limit: int = 50
) -> List[Prediction]:
    return (
        db.query(Prediction)
        .filter(Prediction.machine_id == machine_id)
        .order_by(desc(Prediction.computed_at))
        .limit(limit)
        .all()
    )


# ---------------------------------------------------------------------------
# Anomaly Alerts
# ---------------------------------------------------------------------------
def create_alert(db: Session, alert_in: AnomalyAlertCreate) -> AnomalyAlert:
    db_obj = AnomalyAlert(**alert_in.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj


def get_alerts(
    db: Session, skip: int = 0, limit: int = 100, unresolved_only: bool = False
) -> List[AnomalyAlert]:
    q = db.query(AnomalyAlert).order_by(desc(AnomalyAlert.timestamp))
    if unresolved_only:
        q = q.filter(AnomalyAlert.resolved == False)  # noqa: E712
    return q.offset(skip).limit(limit).all()


def update_alert(
    db: Session, alert_id: int, alert_in: AnomalyAlertUpdate
) -> Optional[AnomalyAlert]:
    db_obj = db.query(AnomalyAlert).filter(AnomalyAlert.id == alert_id).first()
    if not db_obj:
        return None
    data = alert_in.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(db_obj, field, value)
    db.commit()
    db.refresh(db_obj)
    return db_obj


# ---------------------------------------------------------------------------
# Work Orders
# ---------------------------------------------------------------------------
def create_work_order(db: Session, wo_in: WorkOrderCreate) -> WorkOrder:
    db_obj = WorkOrder(**wo_in.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj


def get_work_orders(db: Session, skip: int = 0, limit: int = 100) -> List[WorkOrder]:
    return db.query(WorkOrder).order_by(desc(WorkOrder.created_at)).offset(skip).limit(limit).all()


def get_work_order(db: Session, wo_id: str) -> Optional[WorkOrder]:
    return db.query(WorkOrder).filter(WorkOrder.wo_id == wo_id).first()


def update_work_order(
    db: Session, wo_id: str, wo_in: WorkOrderUpdate
) -> Optional[WorkOrder]:
    db_obj = get_work_order(db, wo_id)
    if not db_obj:
        return None
    data = wo_in.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(db_obj, field, value)
    db.commit()
    db.refresh(db_obj)
    return db_obj


# ---------------------------------------------------------------------------
# Technicians
# ---------------------------------------------------------------------------
def get_technicians(db: Session) -> List[Technician]:
    return db.query(Technician).all()


def create_technician(db: Session, tech_in: TechnicianCreate) -> Technician:
    db_obj = Technician(**tech_in.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj


# ---------------------------------------------------------------------------
# Spare Parts
# ---------------------------------------------------------------------------
def get_spare_parts(db: Session) -> List[SparePart]:
    return db.query(SparePart).all()


def create_spare_part(db: Session, part_in: SparePartCreate) -> SparePart:
    db_obj = SparePart(**part_in.model_dump())
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    return db_obj


# ---------------------------------------------------------------------------
# Model Metadata
# ---------------------------------------------------------------------------
def get_model_metadata(db: Session, model_name: str) -> Optional[ModelMetadata]:
    return (
        db.query(ModelMetadata)
        .filter(ModelMetadata.model_name == model_name)
        .order_by(desc(ModelMetadata.version))
        .first()
    )


def upsert_model_metadata(
    db: Session, model_name: str, version: str, **fields
) -> ModelMetadata:
    obj = get_model_metadata(db, model_name)
    if obj:
        obj.version = version
        for field, value in fields.items():
            setattr(obj, field, value)
    else:
        obj = ModelMetadata(model_name=model_name, version=version, **fields)
        db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj
