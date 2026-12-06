from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class AnomalyAlertBase(BaseModel):
    machine_id: str
    timestamp: datetime
    severity: str
    alert_type: str
    message: str
    possible_cause: Optional[str] = None
    recommended_action: Optional[str] = None
    acknowledged: Optional[bool] = False
    resolved: Optional[bool] = False


class AnomalyAlertCreate(AnomalyAlertBase):
    pass


class AnomalyAlertUpdate(BaseModel):
    acknowledged: Optional[bool] = None
    resolved: Optional[bool] = None


class AnomalyAlertOut(AnomalyAlertBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
