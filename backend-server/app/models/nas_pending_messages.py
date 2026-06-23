from sqlalchemy import Column, Integer, String, DateTime, Text
from datetime import datetime
from app.models.base import Base


class NASPendingMessage(Base):
    __tablename__ = "nas_pending_messages"

    id = Column(Integer, primary_key=True)
    message = Column(Text)
    preview_title = Column(String)
    final_title = Column(String)
    fingerprint = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
