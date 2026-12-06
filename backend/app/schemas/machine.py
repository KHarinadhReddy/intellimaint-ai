from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict


class MachineBase(BaseModel):
    machine_id: str
    name: str
    machine_type: str
    location: Optional[str] = None
    status: Optional[str] = "normal"
    criticality: Optional[str] = "medium"
    operating_hours: Optional[float] = 0.0


class MachineCreate(MachineBase):
    pass


class MachineUpdate(BaseModel):
    name: Optional[str] = None
    machine_type: Optional[str] = None
    location: Optional[str] = None
    status: Optional[str] = None
    criticality: Optional[str] = None
    operating_hours: Optional[float] = None
    last_maintenance: Optional[datetime] = None
    is_active: Optional[bool] = None


class MachineOut(MachineBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    last_maintenance: Optional[datetime] = None
    is_active: bool


class MachineListOut(MachineOut):
    latest_reading: Optional[dict] = None
    latest_prediction: Optional[dict] = None
