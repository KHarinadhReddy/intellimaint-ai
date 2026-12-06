from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict


class SensorReadingBase(BaseModel):
    machine_id: str
    timestamp: datetime
    temperature: float
    vibration: float
    sound: float
    rpm: float
    pressure: float
    current: float
    operating_hours: Optional[float] = 0.0
    source: Optional[str] = "simulated"


class SensorReadingCreate(SensorReadingBase):
    pass


class SensorReadingOut(SensorReadingBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
