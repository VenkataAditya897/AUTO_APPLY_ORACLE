from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional

from app.core.db import get_db
from app.core.deps import get_current_user
from app.routes.admin import check_admin
from app.models.user import User
from app.models.telegram_message import TelegramMessage
from app.models.classified_message import ClassifiedMessage
from app.services.classifier import classify_message
from app.services.router import route_message
from app.queue import push_job

router = APIRouter()

class BroadcastRequest(BaseModel):
    raw_text: str
    target: str # "ALL_ELIGIBLE", "TRIAL", "PRO", "POWER", "SPECIFIC"
    user_ids: Optional[List[int]] = None

@router.post("/")
def broadcast_job(
    data: BroadcastRequest,
    db: Session = Depends(get_db),
    admin_id: int = Depends(get_current_user)
):
    check_admin(admin_id, db)
    
    text = data.raw_text
    
    # 1. Classify
    result = classify_message(text)
    
    # 2. Get target users
    eligible_users = []
    if data.target == "ALL_ELIGIBLE":
        eligible_users = db.query(User).filter(User.is_active == True).all()
    elif data.target == "SPECIFIC" and data.user_ids:
        eligible_users = db.query(User).filter(User.id.in_(data.user_ids)).all()
    else:
        eligible_users = db.query(User).filter(User.is_active == True).all()
    
    if not eligible_users:
        raise HTTPException(status_code=400, detail="No eligible users found for this target.")
        
    # 3. Save as Admin Broadcast TelegramMessage
    db_msg = TelegramMessage(
        user_id=admin_id,
        message_text=text,
        source="Admin Broadcast",
        raw_data={}
    )
    db.add(db_msg)
    db.commit()
    db.refresh(db_msg)
    
    classified = ClassifiedMessage(
        message_id=db_msg.id,
        type=result["type"],
        emails=result["emails"],
        phones=result["phones"],
        links=result["links"]
    )
    db.add(classified)
    db.commit()
    
    # 4. Route Message
    jobs = route_message(db, classified, db_msg, eligible_users)
    
    # 5. Queue Jobs
    pushed_count = 0
    for job in jobs:
        push_job({
            "job_id": job.id,
            "type": job.type
        })
        pushed_count += 1
        
    return {
        "message": f"Broadcast sent to {pushed_count} users.",
        "pushed_jobs": pushed_count
    }
