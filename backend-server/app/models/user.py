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

    @property
    def is_eligible_for_jobs(self):
        if self.plan in ["PRO", "POWER"]:
            return True
        if self.plan == "TRIAL":
            import datetime
            # Check if within 7 days of trial start
            if self.trial_start_date:
                now = datetime.datetime.now(datetime.timezone.utc)
                # handle naive datetime safely
                trial_start = self.trial_start_date
                if trial_start.tzinfo is None:
                    trial_start = trial_start.replace(tzinfo=datetime.timezone.utc)
                return (now - trial_start).days <= 7
            return True # If no trial start date set, grant access
        return False