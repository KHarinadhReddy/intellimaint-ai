from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Text, Integer, func
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import BaseModel


class Prediction(Base, BaseModel):
    __tablename__ = "predictions"

    machine_id = Column(String(50), ForeignKey("machines.machine_id"), nullable=False, index=True)
    failure_probability = Column(Float, nullable=False)   # 0-100
    failure_category = Column(String(50), nullable=True)  # bearing, motor, electrical, lubrication, normal
    risk_level = Column(String(20), nullable=False)       # low, medium, high, critical
    health_score = Column(Float, nullable=False)          # 0-100
    rul_hours = Column(Float, nullable=True)              # remaining useful life hours
    confidence = Column(Float, nullable=True)             # 0-100
    model_version = Column(String(50), nullable=True)
    data_source = Column(String(20), default="model")     # model, rule-based, simulated
    computed_at = Column(DateTime(timezone=True), nullable=False, index=True, default=func.now())

    machine = relationship("Machine", back_populates="predictions")
