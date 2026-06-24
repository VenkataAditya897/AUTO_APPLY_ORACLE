from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from app.models.base import Base

class ProcessedSource(Base):
    __tablename__ = "processed_sources"

    id = Column(Integer, primary_key=True)
    source_url = Column(String, unique=True, index=True, nullable=False)
    status = Column(String, nullable=False) # success, failed, resolved, deleted, ignored
    first_seen_at = Column(DateTime, default=datetime.utcnow)
