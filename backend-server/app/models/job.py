from sqlalchemy import Column, Integer, String, DateTime, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import ARRAY
from datetime import datetime
from app.models.base import Base

class Job(Base):
    __tablename__ = "jobs"
    __table_args__ = (
        UniqueConstraint('user_id', 'message_id', name='uix_user_message'),
    )

    id = Column(Integer, primary_key=True)

    user_id = Column(Integer, nullable=True)
    message_id = Column(Integer)

    type = Column(String)

    emails = Column(ARRAY(String))
    phones = Column(ARRAY(String))
    links = Column(ARRAY(String))

    message_text = Column(Text)
    generated_subject = Column(Text)
    generated_body = Column(Text)
    retry_count = Column(Integer, default=0)
    linkedin_message = Column(Text, nullable=True)

    status = Column(String, default="pending")
    error_message = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)