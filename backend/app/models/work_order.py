from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Text, Integer
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import BaseModel


class WorkOrder(Base, BaseModel):
    __tablename__ = "work_orders"

    wo_id = Column(String(50), unique=True, index=True, nullable=False)  # WO-0001
    machine_id = Column(String(50), ForeignKey("machines.machine_id"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    activity = Column(String(200), nullable=True)
    priority = Column(String(20), default="medium")  # low, medium, high, critical
    scheduled_date = Column(DateTime(timezone=True), nullable=True)
    technician_id = Column(String(50), ForeignKey("technicians.id"), nullable=True)
    spare_parts = Column(Text, nullable=True)  # JSON string of part names
    estimated_cost = Column(Float, default=0.0)
    estimated_downtime = Column(Float, default=0.0)  # hours
    status = Column(String(20), default="scheduled")  # scheduled, in_progress, completed, cancelled
    completed_at = Column(DateTime(timezone=True), nullable=True)

    machine = relationship("Machine", back_populates="work_orders")
    technician = relationship("Technician", back_populates="work_orders")
