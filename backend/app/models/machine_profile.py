from sqlalchemy import Column, String, Float, Integer, ForeignKey
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import BaseModel


class MachineProfile(Base, BaseModel):
    __tablename__ = "machine_profiles"

    machine_id = Column(String(50), ForeignKey("machines.machine_id"), unique=True, nullable=False)
    temp_min = Column(Float, default=60.0)
    temp_max = Column(Float, default=85.0)
    temp_normal = Column(Float, default=70.0)
    vibration_min = Column(Float, default=1.0)
    vibration_max = Column(Float, default=5.0)
    vibration_normal = Column(Float, default=2.5)
    sound_min = Column(Float, default=60.0)
    sound_max = Column(Float, default=95.0)
    sound_normal = Column(Float, default=75.0)
    rpm_min = Column(Float, default=500.0)
    rpm_max = Column(Float, default=4000.0)
    rpm_normal = Column(Float, default=2000.0)
    pressure_min = Column(Float, default=1.0)
    pressure_max = Column(Float, default=10.0)
    pressure_normal = Column(Float, default=4.0)
    current_min = Column(Float, default=5.0)
    current_max = Column(Float, default=20.0)
    current_normal = Column(Float, default=12.0)
    wear_rate = Column(Float, default=0.01)  # % per hour
