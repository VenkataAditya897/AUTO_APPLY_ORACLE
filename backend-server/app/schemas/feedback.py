from pydantic import BaseModel
from datetime import datetime

class FeedbackCreate(BaseModel):
    content: str

class FeedbackResponse(BaseModel):
    id: int
    content: str
    created_at: datetime

    class Config:
        from_attributes = True
