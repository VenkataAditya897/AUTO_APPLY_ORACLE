from pydantic import BaseModel
from datetime import datetime
from typing import List, Optional

class FeedbackBase(BaseModel):
    content: str

class FeedbackCreate(FeedbackBase):
    pass

class FeedbackResponse(FeedbackBase):
    id: int
    screenshots: Optional[List[str]] = []
    is_read: bool = False
    created_at: datetime

    class Config:
        from_attributes = True
