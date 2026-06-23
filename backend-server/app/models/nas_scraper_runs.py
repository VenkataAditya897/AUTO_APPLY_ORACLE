from sqlalchemy import Column, Integer, DateTime
from datetime import datetime
from app.models.base import Base


class NASScraperRun(Base):
    __tablename__ = "nas_scraper_runs"

    id = Column(Integer, primary_key=True)
    total_found = Column(Integer, default=0)
    inserted = Column(Integer, default=0)
    duplicates = Column(Integer, default=0)
    failures = Column(Integer, default=0)
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
