from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from app.models.base import Base


class ScrapedJob(Base):
    __tablename__ = "scraped_jobs"

    id = Column(Integer, primary_key=True)

    source = Column(String, nullable=False)

    title = Column(String, nullable=False)

    job_page = Column(String, nullable=False)

    apply_link = Column(
        String,
        nullable=False,
        unique=True
    )

    status = Column(String, nullable=False)

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )