from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict


class WorkOrderBase(BaseModel):
    wo_id: str
    machine_id: str
    title: str
    activity: Optional[str] = None
    priority: Optional[str] = "medium"
    scheduled_date: Optional[datetime] = None
    technician_id: Optional[str] = None
    spare_parts: Optional[str] = None
    estimated_cost: Optional[float] = 0.0
    estimated_downtime: Optional[float] = 0.0
    status: Optional[str] = "scheduled"


class WorkOrderCreate(WorkOrderBase):
    pass


class WorkOrderUpdate(BaseModel):
    title: Optional[str] = None
    activity: Optional[str] = None
    priority: Optional[str] = None
    scheduled_date: Optional[datetime] = None
    technician_id: Optional[str] = None
    spare_parts: Optional[str] = None
    estimated_cost: Optional[float] = None
    estimated_downtime: Optional[float] = None
    status: Optional[str] = None
    completed_at: Optional[datetime] = None


class WorkOrderOut(WorkOrderBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    completed_at: Optional[datetime] = None


class TechnicianBase(BaseModel):
    technician_id: str
    name: str
    skill: Optional[str] = None
    availability: Optional[bool] = True
    current_load: Optional[int] = 0
    max_load: Optional[int] = 3


class TechnicianCreate(TechnicianBase):
    pass


class TechnicianOut(TechnicianBase):
    model_config = ConfigDict(from_attributes=True)

    id: int


class SparePartBase(BaseModel):
    part_id: str
    name: str
    compatible_machines: Optional[str] = None
    stock_qty: Optional[int] = 0
    unit_cost: Optional[float] = 0.0
    reorder_threshold: Optional[int] = 2


class SparePartCreate(SparePartBase):
    pass


class SparePartOut(SparePartBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
