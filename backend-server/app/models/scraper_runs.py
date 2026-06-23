from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from app.models.base import Base


class ScraperRun(Base):
    __tablename__ = "scraper_runs"

    id = Column(Integer, primary_key=True)

    scraper_name = Column(String)

    total_found = Column(Integer, default=0)

    inserted = Column(Integer, default=0)

    duplicates = Column(Integer, default=0)

    failures = Column(Integer, default=0)

    started_at = Column(
        DateTime,
        default=datetime.utcnow
    )

    completed_at = Column(DateTime)