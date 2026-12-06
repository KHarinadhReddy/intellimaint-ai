from sqlalchemy import Column, String, Float, Integer, Text
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import BaseModel


class SparePart(Base, BaseModel):
    __tablename__ = "spare_parts"

    part_id = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    compatible_machines = Column(Text, nullable=True)  # comma-separated machine IDs
    stock_qty = Column(Integer, default=0)
    unit_cost = Column(Float, default=0.0)
    reorder_threshold = Column(Integer, default=2)
