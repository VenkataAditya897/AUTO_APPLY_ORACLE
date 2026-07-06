from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from datetime import datetime
from app.models.base import Base

class Device(Base):
    __tablename__ = "devices"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    fcm_token = Column(String, unique=True, index=True, nullable=False)
    platform = Column(String, default="android")
    device_name = Column(String, nullable=True)
    last_seen = Column(DateTime, default=datetime.utcnow)
