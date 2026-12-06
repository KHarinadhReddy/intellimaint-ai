from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class PredictionBase(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    machine_id: str
    failure_probability: float
    failure_category: Optional[str] = None
    risk_level: str
    health_score: float
    rul_hours: Optional[float] = None
    confidence: Optional[float] = None
    model_version: Optional[str] = None
    data_source: Optional[str] = "model"


class PredictionCreate(PredictionBase):
    computed_at: Optional[datetime] = None


class PredictionOut(PredictionBase):
    model_config = ConfigDict(from_attributes=True, protected_namespaces=())

    id: int
    computed_at: datetime
