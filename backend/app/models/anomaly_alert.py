from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Text, Integer, Boolean
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import BaseModel


class AnomalyAlert(Base, BaseModel):
    __tablename__ = "anomaly_alerts"

    machine_id = Column(String(50), ForeignKey("machines.machine_id"), nullable=False, index=True)
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)
    severity = Column(String(20), nullable=False)   # low, medium, high, critical
    alert_type = Column(String(50), nullable=False)  # temperature, vibration, sound, pressure, rpm, disconnect, degradation
    message = Column(Text, nullable=False)
    possible_cause = Column(Text, nullable=True)
    recommended_action = Column(Text, nullable=True)
    acknowledged = Column(Boolean, default=False)
    resolved = Column(Boolean, default=False)

    machine = relationship("Machine", back_populates="anomalies")
