from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user
from app.models.feedback import Feedback
from app.schemas.feedback import FeedbackCreate, FeedbackResponse
from app.routes.admin import check_admin
from typing import List

router = APIRouter(tags=["Feedback"])

@router.post("/", response_model=FeedbackResponse)
def submit_feedback(
    payload: FeedbackCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    feedback = Feedback(content=payload.content)
    db.add(feedback)
    db.commit()
    db.refresh(feedback)
    return feedback

@router.get("/", response_model=List[FeedbackResponse])
def get_all_feedback(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    check_admin(user_id, db)
    
    feedbacks = db.query(Feedback).order_by(Feedback.created_at.desc()).all()
    return feedbacks
