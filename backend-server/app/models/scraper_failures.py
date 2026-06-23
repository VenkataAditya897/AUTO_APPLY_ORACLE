from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from app.models.base import Base


class ScraperFailure(Base):
    __tablename__ = "scraper_failures"

    id = Column(Integer, primary_key=True)

    source = Column(String)

    job_page = Column(String)

    reason = Column(String)

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )