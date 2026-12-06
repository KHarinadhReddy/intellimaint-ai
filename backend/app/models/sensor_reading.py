from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import BaseModel


class SensorReading(Base, BaseModel):
    __tablename__ = "sensor_readings"

    machine_id = Column(String(50), ForeignKey("machines.machine_id"), nullable=False, index=True)
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)
    temperature = Column(Float, nullable=False)       # °C
    vibration = Column(Float, nullable=False)         # mm/s
    sound = Column(Float, nullable=False)             # dB
    rpm = Column(Float, nullable=False)               # RPM
    pressure = Column(Float, nullable=False)          # bar
    current = Column(Float, nullable=False)           # Amps
    operating_hours = Column(Float, default=0.0)
    source = Column(String(20), default="simulated")  # simulated, mqtt, esp32

    machine = relationship("Machine", back_populates="readings")
