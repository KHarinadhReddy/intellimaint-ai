from sqlalchemy import Column, String, DateTime, Boolean, Integer, Text, Float
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import BaseModel


class Machine(Base, BaseModel):
    __tablename__ = "machines"

    machine_id = Column(String(50), unique=True, index=True, nullable=False)  # M-101
    name = Column(String(100), nullable=False)
    machine_type = Column(String(100), nullable=False)
    location = Column(String(100), nullable=True)
    status = Column(String(20), default="normal")  # normal, warning, critical, offline
    criticality = Column(String(20), default="medium")  # low, medium, high, critical
    install_date = Column(DateTime(timezone=True), nullable=True)
    last_maintenance = Column(DateTime(timezone=True), nullable=True)
    operating_hours = Column(Float, default=0.0)
    is_active = Column(Boolean, default=True)

    readings = relationship("SensorReading", back_populates="machine", cascade="all, delete-orphan")
    predictions = relationship("Prediction", back_populates="machine", cascade="all, delete-orphan")
    anomalies = relationship("AnomalyAlert", back_populates="machine", cascade="all, delete-orphan")
    work_orders = relationship("WorkOrder", back_populates="machine", cascade="all, delete-orphan")
