from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.deps import get_current_user
from app.schemas.manual_input import ManualInput
from app.models.telegram_message import TelegramMessage
from app.models.classified_message import ClassifiedMessage
from app.models.job import Job

from app.services.classifier import classify_message
from app.services.router import route_message
from app.queue import push_job

router = APIRouter()


@router.post("/add")
def add_manual_message(
    data: ManualInput,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    text = data.text
    # ---------- SAVE MESSAGE ----------
    db_msg = TelegramMessage(
        user_id=user_id,
        message_text=text,
        source="manual_input",   # 🔥 important
        raw_data={}
    )

    db.add(db_msg)
    db.commit()
    db.refresh(db_msg)

    # ---------- CLASSIFY ----------
    result = classify_message(text)

    classified = ClassifiedMessage(
        message_id=db_msg.id,
        type=result["type"],
        emails=result["emails"],
        phones=result["phones"],
        links=result["links"]
    )

    db.add(classified)
    db.commit()

    # ---------- ROUTE ----------
    from app.models.user import User
    user = db.get(User, user_id)
    if not user:
        return {"error": "User not found"}

    jobs = route_message(db, classified, db_msg, [user])
    
    if not jobs:
        return {"error": "Failed to create job"}
        
    job = jobs[0]

    # ---------- QUEUE ----------
    push_job({
        "job_id": job.id,
        "type": job.type,
        "send_after_generate": data.auto_send
    })

    return {
        "message": "Added to queue",
        "job_id": job.id,
        "type": job.type
    }