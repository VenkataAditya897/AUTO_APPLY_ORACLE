from sqlalchemy import Column, Integer, String, Boolean
from app.models.base import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    clerk_id = Column(String, unique=True, index=True, nullable=True)
    email = Column(String, unique=True)

    # We will eventually remove these but keeping for now during transition
    password = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    verification_code = Column(String, nullable=True)

    # Per-user GROQ API key for AI generation
    groq_api_key = Column(String, nullable=True)

    @property
    def is_eligible_for_jobs(self):
        """All active users are eligible — platform is free."""
        return bool(self.is_active)