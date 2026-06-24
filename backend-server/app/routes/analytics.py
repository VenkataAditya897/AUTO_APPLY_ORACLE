from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List
from app.core.db import get_db
from app.core.deps import get_current_user
from app.models.telegram_message import TelegramMessage
from app.models.classified_message import ClassifiedMessage
from app.models.job import Job
from sqlalchemy import func
from datetime import datetime, timedelta
from app.models.profile import Profile  # ✅ ADD THIS
from app.queue import push_job

def get_ist_time_bounds(range_str: str):
    now = datetime.utcnow()
    ist_now = now + timedelta(hours=5, minutes=30)
    
    if range_str == "today":
        ist_start = ist_now.replace(hour=0, minute=0, second=0, microsecond=0)
        start = ist_start - timedelta(hours=5, minutes=30)
        return start, None
    elif range_str == "yesterday":
        ist_start = (ist_now - timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
        ist_end = ist_now.replace(hour=0, minute=0, second=0, microsecond=0)
        start = ist_start - timedelta(hours=5, minutes=30)
        end = ist_end - timedelta(hours=5, minutes=30)
        return start, end
    elif range_str == "last_3_days":
        ist_start = (ist_now - timedelta(days=3)).replace(hour=0, minute=0, second=0, microsecond=0)
        start = ist_start - timedelta(hours=5, minutes=30)
        return start, None
    elif range_str == "last_7_days":
        ist_start = (ist_now - timedelta(days=7)).replace(hour=0, minute=0, second=0, microsecond=0)
        start = ist_start - timedelta(hours=5, minutes=30)
        return start, None
    elif range_str == "last_month":
        ist_start = (ist_now - timedelta(days=30)).replace(hour=0, minute=0, second=0, microsecond=0)
        start = ist_start - timedelta(hours=5, minutes=30)
        return start, None
    elif range_str == "this_month":
        ist_start = ist_now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        start = ist_start - timedelta(hours=5, minutes=30)
        return start, None
    elif range_str == "all":
        return None, None
    else:
        ist_start = (ist_now - timedelta(days=7)).replace(hour=0, minute=0, second=0, microsecond=0)
        start = ist_start - timedelta(hours=5, minutes=30)
        return start, None

router = APIRouter()

@router.get("/dashboard")
def dashboard(
    range: str = "day",  # day / week / month
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    # -------- TIME FILTER --------
    start, end = get_ist_time_bounds(range)

    # -------- TOTAL MESSAGES --------
    if start:
        total_msg_query = db.query(TelegramMessage).filter(TelegramMessage.user_id == user_id).filter(TelegramMessage.created_at >= start)
        if end:
            total_msg_query = total_msg_query.filter(TelegramMessage.created_at < end)
        total = total_msg_query.count()

        sources_query = db.query(TelegramMessage.source, func.count().label("count")).filter(TelegramMessage.user_id == user_id).filter(TelegramMessage.created_at >= start)
        if end:
            sources_query = sources_query.filter(TelegramMessage.created_at < end)
        sources = sources_query.group_by(TelegramMessage.source).all()

        types_query = db.query(ClassifiedMessage.type, func.count().label("count")).join(TelegramMessage, ClassifiedMessage.message_id == TelegramMessage.id).filter(TelegramMessage.user_id == user_id).filter(ClassifiedMessage.created_at >= start)
        if end:
            types_query = types_query.filter(ClassifiedMessage.created_at < end)
        types = types_query.group_by(ClassifiedMessage.type).all()

        llm_query = db.query(Job.status, func.count().label("count")).filter(Job.user_id == user_id).filter(Job.created_at >= start)
        if end:
            llm_query = llm_query.filter(Job.created_at < end)
        llm = llm_query.group_by(Job.status).all()

        sent_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.status == "sent").filter(Job.created_at >= start)
        if end:
            sent_query = sent_query.filter(Job.created_at < end)
        sent = sent_query.count()

        pending_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.status == "pending").filter(Job.created_at >= start)
        if end:
            pending_query = pending_query.filter(Job.created_at < end)
        pending = pending_query.count()

        # ---------------- EMAILS ----------------
        email_sent_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "email").filter(Job.status == "sent").filter(Job.created_at >= start)
        if end:
            email_sent_query = email_sent_query.filter(Job.created_at < end)
        email_sent = email_sent_query.count()

        email_pending_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "email").filter(Job.status == "pending").filter(Job.created_at >= start)
        if end:
            email_pending_query = email_pending_query.filter(Job.created_at < end)
        email_pending = email_pending_query.count()

        # ---------------- LINKS ----------------
        links_pending_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "link").filter(Job.created_at >= start)
        if end:
            links_pending_query = links_pending_query.filter(Job.created_at < end)
        links_pending = links_pending_query.count()

        links_sent_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "link").filter(Job.status == "sent").filter(Job.created_at >= start)
        if end:
            links_sent_query = links_sent_query.filter(Job.created_at < end)
        links_sent = links_sent_query.count()

        # ---------------- GOOGLE FORMS ----------------
        forms_pending_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "google_form").filter(Job.created_at >= start)
        if end:
            forms_pending_query = forms_pending_query.filter(Job.created_at < end)
        forms_pending = forms_pending_query.count()

        forms_sent_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "google_form").filter(Job.status == "sent").filter(Job.created_at >= start)
        if end:
            forms_sent_query = forms_sent_query.filter(Job.created_at < end)
        forms_sent = forms_sent_query.count()

        # ---------------- PHONE ----------------
        phones_pending_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "phone").filter(Job.created_at >= start)
        if end:
            phones_pending_query = phones_pending_query.filter(Job.created_at < end)
        phones_pending = phones_pending_query.count()

        phones_sent_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "phone").filter(Job.status == "sent").filter(Job.created_at >= start)
        if end:
            phones_sent_query = phones_sent_query.filter(Job.created_at < end)
        phones_sent = phones_sent_query.count()

        # ---------------- TOTAL ----------------
        total_jobs_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.created_at >= start)
        if end:
            total_jobs_query = total_jobs_query.filter(Job.created_at < end)
        total_jobs = total_jobs_query.count()

        # ---------------- EMAIL TOTAL ----------------
        email_total_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "email").filter(Job.created_at >= start)
        if end:
            email_total_query = email_total_query.filter(Job.created_at < end)
        email_total = email_total_query.count()

        # ---------------- LINKS TOTAL ----------------
        links_total_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "link").filter(Job.created_at >= start)
        if end:
            links_total_query = links_total_query.filter(Job.created_at < end)
        links_total = links_total_query.count()

        # ---------------- FORMS TOTAL ----------------
        forms_total_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "google_form").filter(Job.created_at >= start)
        if end:
            forms_total_query = forms_total_query.filter(Job.created_at < end)
        forms_total = forms_total_query.count()

        # ---------------- PHONES TOTAL ----------------
        phones_total_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "phone").filter(Job.created_at >= start)
        if end:
            phones_total_query = phones_total_query.filter(Job.created_at < end)
        phones_total = phones_total_query.count()

        # ---------------- LINKEDIN ----------------
        linkedin_sent_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "linkedin").filter(Job.status == "sent").filter(Job.created_at >= start)
        if end:
            linkedin_sent_query = linkedin_sent_query.filter(Job.created_at < end)
        linkedin_sent = linkedin_sent_query.count()

        linkedin_total_query = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "linkedin").filter(Job.created_at >= start)
        if end:
            linkedin_total_query = linkedin_total_query.filter(Job.created_at < end)
        linkedin_total = linkedin_total_query.count()
    else:
        total = db.query(TelegramMessage).filter(TelegramMessage.user_id == user_id).count()
        sources = db.query(TelegramMessage.source, func.count().label("count")).filter(TelegramMessage.user_id == user_id).group_by(TelegramMessage.source).all()
        types = db.query(ClassifiedMessage.type, func.count().label("count")).join(TelegramMessage, ClassifiedMessage.message_id == TelegramMessage.id).filter(TelegramMessage.user_id == user_id).group_by(ClassifiedMessage.type).all()
        llm = db.query(Job.status, func.count().label("count")).filter(Job.user_id == user_id).group_by(Job.status).all()
        sent = db.query(Job).filter(Job.user_id == user_id).filter(Job.status == "sent").count()
        pending = db.query(Job).filter(Job.user_id == user_id).filter(Job.status == "pending").count()
        email_sent = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "email").filter(Job.status == "sent").count()
        email_pending = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "email").filter(Job.status == "pending").count()
        links_pending = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "link").count()
        links_sent = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "link").filter(Job.status == "sent").count()
        forms_pending = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "google_form").count()
        forms_sent = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "google_form").filter(Job.status == "sent").count()
        phones_pending = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "phone").count()
        phones_sent = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "phone").filter(Job.status == "sent").count()
        total_jobs = db.query(Job).filter(Job.user_id == user_id).count()
        email_total = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "email").count()
        links_total = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "link").count()
        forms_total = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "google_form").count()
        phones_total = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "phone").count()
        linkedin_sent = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "linkedin").filter(Job.status == "sent").count()
        linkedin_total = db.query(Job).filter(Job.user_id == user_id).filter(Job.type == "linkedin").count()

    # -------- LATEST MESSAGE --------
    latest = db.query(TelegramMessage)\
        .order_by(TelegramMessage.created_at.desc())\
        .first()

    return {
        "total_jobs": total_jobs,

        "emails": {
            "sent": email_sent,
            "total": email_total
        },

        "links": {
            "sent": links_sent,
            "total": links_total
        },

        "forms": {
            "sent": forms_sent,
            "total": forms_total
        },

        "phones": {
            "sent": phones_sent,
            "total": phones_total
        },
        "linkedin": {   # ✅ ADD THIS
            "sent": linkedin_sent,
            "total": linkedin_total
        }
    }
@router.get("/emails")
def get_emails(
    status: str = "all",
    range: str = "all",
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    query = db.query(Job)\
        .filter(Job.user_id == user_id)\
        .filter(Job.type == "email")   # ✅ ADD THIS

    start, end = get_ist_time_bounds(range)
    if start:
        query = query.filter(Job.created_at >= start)
    if end:
        query = query.filter(Job.created_at < end)

    total_all = query.count()
    total_pending = query.filter(Job.status == "pending").count()
    total_sent = query.filter(Job.status == "sent").count()

    if status == "sent":
        query = query.filter(Job.status == "sent")
    elif status == "pending":
        query = query.filter(Job.status == "pending")

    total_count = query.count()
    jobs = query.order_by(Job.created_at.desc()).offset(skip).limit(limit).all()
     # ✅ GET USER RESUME ONCE
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    resume = profile.resume_url if profile else None

    items = [
        {
            "id": j.id,
            "message": j.message_text,
            "status": j.status,
            "created_at": j.created_at,
            "subject": j.generated_subject,
            "body": j.generated_body,
            "emails": j.emails,
            "attachment_path": resume
        }
        for j in jobs
    ]

    return {
        "items": items,
        "total": total_count,
        "counts": {
            "all": total_all,
            "pending": total_pending,
            "completed": total_sent
        }
    }
@router.get("/others")
def get_others(
    status: str = "all",
    type: str = "all",
    range: str = "all",
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    query_base = db.query(Job)\
        .filter(Job.user_id == user_id)\
        .filter(Job.type != "email")
        
    if type != "all":
        # Handle 'FORM' which maps to 'google_form' in the backend, and other types
        type_lower = type.lower()
        if type_lower == "form":
            type_lower = "google_form"
        query_base = query_base.filter(Job.type == type_lower)
        
    start, end = get_ist_time_bounds(range)
    if start:
        query_base = query_base.filter(Job.created_at >= start)
    if end:
        query_base = query_base.filter(Job.created_at < end)

    total_all = query_base.count()
    total_pending = query_base.filter(Job.status == "pending").count()
    total_sent = query_base.filter(Job.status == "sent").count()

    query = query_base
    if status != "all":
        query = query.filter(Job.status == status.lower())

    total_count = query.count()
    jobs = query.order_by(Job.created_at.desc()).offset(skip).limit(limit).all()

    items = [
        {
            "id": j.id,
            "type": j.type,              # ✅ IMPORTANT
            "message": j.message_text,
            "phones": j.phones,
            "links": j.links,
            "emails": j.emails,
            "status": j.status,
            "linkedin_message": j.linkedin_message,
            "created_at": j.created_at
        }
        for j in jobs
    ]

    return {
        "items": items,
        "total": total_count,
        "counts": {
            "all": total_all,
            "pending": total_pending,
            "completed": total_sent
        }
    }

@router.post("/complete/{job_id}")
def mark_complete(
    job_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    job = db.query(Job).filter(
        Job.id == job_id,
        Job.user_id == user_id
    ).first()

    if not job:
        return {"error": "Job not found"}

    job.status = "sent"   # ✅ reuse same logic
    db.commit()

    return {"message": "completed"}

class BulkActionRequest(BaseModel):
    job_ids: List[int]

@router.post("/bulk-complete")
def bulk_complete(
    request: BulkActionRequest,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    jobs = db.query(Job).filter(
        Job.id.in_(request.job_ids),
        Job.user_id == user_id
    ).all()

    for job in jobs:
        job.status = "sent"

    db.commit()
    return {"message": "completed", "updated_count": len(jobs)}

@router.post("/bulk-pending")
def bulk_pending(
    request: BulkActionRequest,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    jobs = db.query(Job).filter(
        Job.id.in_(request.job_ids),
        Job.user_id == user_id
    ).all()

    for job in jobs:
        job.status = "pending"

    db.commit()
    return {"message": "marked pending", "updated_count": len(jobs)}

@router.post("/emails/regenerate/{job_id}")
def regenerate_email(
    job_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    job = db.query(Job).filter(
        Job.id == job_id,
        Job.user_id == user_id,
        Job.type == "email"
    ).first()

    if not job:
        return {"error": "Job not found"}

    from app.models.user import User
    from app.models.google_account import GoogleAccount
    user = db.get(User, user_id)

    if not user.groq_api_key:
        return {"error": "Please add your GROQ API key in Settings to enable email generation."}

    google = db.query(GoogleAccount).filter(GoogleAccount.user_id == user_id).first()
    if not google or not google.access_token:
        return {"error": "Gmail connection required"}

    # reset fields
    job.generated_subject = None
    job.generated_body = None
    job.retry_count = 0
    job.status = "pending"
    db.commit()

    from app.services.email_processor import process_email_job
    success = process_email_job(db, job, user_id, send_after_generate=False)
    
    if success:
        db.refresh(job)
        return {
            "message": "regeneration successful", 
            "subject": job.generated_subject, 
            "body": job.generated_body
        }
    else:
        return {"error": "Failed to regenerate email"}

@router.post("/emails/send/{job_id}")
def send_email_now(
    job_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    job = db.query(Job).filter(
        Job.id == job_id,
        Job.user_id == user_id,
        Job.type == "email"
    ).first()

    if not job:
        return {"error": "Job not found"}

    from app.models.user import User
    from app.models.google_account import GoogleAccount
    user = db.get(User, user_id)

    if not user.groq_api_key:
        return {"error": "Please add your GROQ API key in Settings to enable email sending."}

    google = db.query(GoogleAccount).filter(GoogleAccount.user_id == user_id).first()
    if not google or not google.access_token:
        return {"error": "Gmail connection required"}

    if job.status == "sent":
        return {"message": "Already sent"}

    # push to queue
    push_job({
        "job_id": job.id,
        "type": "email"
    })

    return {"message": "email queued"}