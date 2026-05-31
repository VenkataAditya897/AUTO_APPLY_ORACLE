from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func
from app.models.base import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    email = Column(String, unique=True)
    password = Column(String)
    
    # Monetization fields
    plan = Column(String, default="TRIAL")
    trial_start_date = Column(DateTime(timezone=True), server_default=func.now())
    total_trial_applications_sent = Column(Integer, default=0)
    applications_sent_this_month = Column(Integer, default=0)
    last_reset_date = Column(DateTime(timezone=True), server_default=func.now())