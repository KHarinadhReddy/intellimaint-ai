from app.schemas.machine import MachineCreate, MachineUpdate, MachineOut, MachineListOut
from app.schemas.reading import SensorReadingCreate, SensorReadingOut
from app.schemas.prediction import PredictionCreate, PredictionOut
from app.schemas.anomaly import AnomalyAlertCreate, AnomalyAlertUpdate, AnomalyAlertOut
from app.schemas.maintenance import (
    WorkOrderCreate, WorkOrderUpdate, WorkOrderOut,
    TechnicianCreate, TechnicianOut,
    SparePartCreate, SparePartOut,
)

__all__ = [
    "MachineCreate", "MachineUpdate", "MachineOut", "MachineListOut",
    "SensorReadingCreate", "SensorReadingOut",
    "PredictionCreate", "PredictionOut",
    "AnomalyAlertCreate", "AnomalyAlertUpdate", "AnomalyAlertOut",
    "WorkOrderCreate", "WorkOrderUpdate", "WorkOrderOut",
    "TechnicianCreate", "TechnicianOut",
    "SparePartCreate", "SparePartOut",
]
