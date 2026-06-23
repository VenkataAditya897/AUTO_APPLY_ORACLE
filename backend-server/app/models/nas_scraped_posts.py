from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from app.models.base import Base


class NASScrapedPost(Base):
    __tablename__ = "nas_scraped_posts"

    id = Column(Integer, primary_key=True)
    fingerprint = Column(String, unique=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
