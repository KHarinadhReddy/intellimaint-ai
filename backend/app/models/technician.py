from sqlalchemy import Column, String, Float, Boolean, Text, Integer
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import BaseModel


class Technician(Base, BaseModel):
    __tablename__ = "technicians"

    technician_id = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    skill = Column(String(100), nullable=True)
    availability = Column(Boolean, default=True)
    current_load = Column(Integer, default=0)
    max_load = Column(Integer, default=3)

    work_orders = relationship("WorkOrder", back_populates="technician")
