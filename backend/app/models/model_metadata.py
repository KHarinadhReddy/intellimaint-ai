from sqlalchemy import Column, String, Float, DateTime, Boolean, Text
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.base import BaseModel


class ModelMetadata(Base, BaseModel):
    __tablename__ = "model_metadata"

    model_name = Column(String(100), nullable=False)
    version = Column(String(50), nullable=False)
    accuracy = Column(Float, nullable=True)
    last_trained = Column(DateTime(timezone=True), nullable=True)
    needs_retraining = Column(Boolean, default=False)
    drift_score = Column(Float, default=0.0)
    description = Column(Text, nullable=True)
