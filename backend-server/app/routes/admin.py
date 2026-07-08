from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.profile import Profile
from app.models.job import Job
from app.models.telegram_account import TelegramAccount
from app.models.payment import Payment
from app.models.scraper_failures import ScraperFailure
from app.models.scraped_jobs import ScrapedJob
from app.services.message_ingestion import process_incoming_message
from app.services.source_registry import SourceRegistry
from pydantic import BaseModel
import os

router = APIRouter()

class StatusUpdate(BaseModel):
    is_active: bool

def check_admin(user_id: int, db: Session):
    user = db.get(User, user_id)
    admin_email = os.getenv("ADMIN_USERNAME")
    if not user or not admin_email or user.email != admin_email:
        raise HTTPException(status_code=403, detail="Not authorized")
    return user

@router.get("/stats")
def get_stats(db: Session = Depends(get_db), user_id: int = Depends(get_current_user)):
    check_admin(user_id, db)

    total_users = db.query(User).count()
    active_bots = db.query(TelegramAccount).filter(TelegramAccount.is_running == True).count()

    active_users = db.query(User).filter(User.is_active == True).count()
    suspended_users = db.query(User).filter(User.is_active == False).count()
    users_with_groq = db.query(User).filter(User.groq_api_key != None, User.groq_api_key != '').count()

    import datetime
    today = datetime.datetime.now(datetime.timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    from app.models.telegram_message import TelegramMessage

    jobs_today = db.query(TelegramMessage).filter(
        TelegramMessage.created_at >= today,
        TelegramMessage.source != 'Admin Broadcast'
    ).count()


    broadcasts_today = db.query(TelegramMessage).filter(
        TelegramMessage.created_at >= today,
        TelegramMessage.source == 'Admin Broadcast'
    ).count()

    emails_today = db.query(Job).filter(
        Job.created_at >= today,
        Job.type == 'email',
        Job.status == 'sent'
    ).count()

    from sqlalchemy import func
    chart_data = []
    for i in range(6, -1, -1):
        day_start = today - datetime.timedelta(days=i)
        day_end = day_start + datetime.timedelta(days=1)

        daily_jobs = db.query(TelegramMessage).filter(
            TelegramMessage.created_at >= day_start,
            TelegramMessage.created_at < day_end,
            TelegramMessage.source != 'Admin Broadcast'
        ).count()

        chart_data.append({
            "name": day_start.strftime("%a"),
            "date": day_start.strftime("%Y-%m-%d"),
            "jobs": daily_jobs,
        })

    return {
        "totalUsers": total_users,
        "activeUsers": active_users,
        "suspendedUsers": suspended_users,
        "usersWithGroqKey": users_with_groq,
        "jobsToday": jobs_today,
        "emailsToday": emails_today,
        "broadcastsToday": broadcasts_today,
        "activeBots": active_bots,
        "chartData": chart_data
    }

@router.get("/users")
def get_users(db: Session = Depends(get_db), user_id: int = Depends(get_current_user)):
    check_admin(user_id, db)

    import httpx
    clerk_users_map = {}
    clerk_secret = os.getenv("CLERK_SECRET_KEY")
    if clerk_secret:
        try:
            with httpx.Client() as client:
                res = client.get(
                    "https://api.clerk.com/v1/users?limit=100",
                    headers={"Authorization": f"Bearer {clerk_secret}"}
                )
                if res.status_code == 200:
                    for cu in res.json():
                        clerk_users_map[cu["id"]] = cu.get("last_sign_in_at")
        except Exception as e:
            print("Failed to fetch clerk users", e)

    import datetime
    def format_last_active(epoch_ms):
        if not epoch_ms:
            return "Never"
        dt = datetime.datetime.fromtimestamp(epoch_ms / 1000, datetime.timezone.utc)
        ist_dt = dt + datetime.timedelta(hours=5, minutes=30)
        return ist_dt.strftime("%b %d, %Y %I:%M %p IST")

    users = db.query(User).all()
    result = []

    for u in users:
        profile = db.query(Profile).filter(Profile.user_id == u.id).first()
        tg = db.query(TelegramAccount).filter(TelegramAccount.user_id == u.id).first()

        total_jobs = db.query(Job).filter(Job.user_id == u.id).count()
        completed_jobs = db.query(Job).filter(Job.user_id == u.id, Job.status == 'sent').count()

        name = "Unknown"
        phone = ""
        location = ""
        linkedin = ""
        github = ""
        skills = []

        if profile:
            name = f"{profile.first_name} {profile.last_name or ''}".strip()
            phone = profile.phone or ""
            location = profile.location or ""
            linkedin = profile.linkedin or ""
            github = profile.github or ""

            from app.models.skill import Skill
            skill_objs = db.query(Skill).filter(Skill.user_id == u.id).all()
            skills = [s.name for s in skill_objs]

        bot_status = "ACTIVE" if tg and tg.is_running else "INACTIVE"
        is_admin = u.email == os.getenv("ADMIN_USERNAME")

        last_login = "Unknown"
        if u.clerk_id and u.clerk_id in clerk_users_map:
            last_login = format_last_active(clerk_users_map[u.clerk_id])
        elif is_admin:
            last_login = "Admin Override"

        result.append({
            "id": str(u.id),
            "name": name,
            "email": u.email,
            "status": "ADMIN" if is_admin else ("ACTIVE" if getattr(u, 'is_active', True) else "SUSPENDED"),
            "bot_status": bot_status,
            "is_active": getattr(u, 'is_active', True),
            "is_admin": is_admin,
            "has_groq_key": bool(u.groq_api_key),
            "phone": phone,
            "location": location,
            "linkedin": linkedin,
            "github": github,
            "skills": skills,
            "total_jobs": total_jobs,
            "completed_jobs": completed_jobs,
            "last_login": last_login
        })

    return result

@router.put("/users/{target_user_id}/status")
def update_user_status(target_user_id: int, data: StatusUpdate, db: Session = Depends(get_db), current_user_id: int = Depends(get_current_user)):
    check_admin(current_user_id, db)

    user = db.get(User, target_user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.is_active = data.is_active
    db.commit()

    return {"status": "success", "is_active": user.is_active}

@router.delete("/users/{target_user_id}")
def delete_user(target_user_id: int, db: Session = Depends(get_db), current_user_id: int = Depends(get_current_user)):
    check_admin(current_user_id, db)

    user = db.get(User, target_user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.email == os.getenv("ADMIN_USERNAME"):
        raise HTTPException(status_code=403, detail="Cannot delete admin user")

    # Delete from Supabase if a resume exists
    profile = db.query(Profile).filter(Profile.user_id == user.id).first()
    if profile and profile.resume_url:
        try:
            from supabase import create_client, Client
            supabase_url = os.environ.get("SUPABASE_URL")
            supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_ANON_KEY")
            if supabase_url and supabase_key and "supabase.co" in profile.resume_url:
                supabase: Client = create_client(supabase_url, supabase_key)
                filename = profile.resume_url.split("/")[-1]
                supabase.storage.from_("resumes").remove([filename])
        except Exception as e:
            print(f"Error deleting resume from Supabase for user {user.id}: {e}")

    try:
        from app.models.skill import Skill
        from app.models.education import Education
        from app.models.experience import Experience
        from app.models.project import Project
        from app.models.certification import Certification
        from app.models.google_account import GoogleAccount
        from app.models.telegram_message import TelegramMessage
        from app.models.user_channel import UserChannel
        from app.models.device import Device
        from app.models.feedback import Feedback

        db.query(Job).filter(Job.user_id == user.id).delete(synchronize_session=False)
        db.query(Payment).filter(Payment.user_id == user.id).delete(synchronize_session=False)
        db.query(TelegramAccount).filter(TelegramAccount.user_id == user.id).delete(synchronize_session=False)
        db.query(TelegramMessage).filter(TelegramMessage.user_id == user.id).delete(synchronize_session=False)
        db.query(UserChannel).filter(UserChannel.user_id == user.id).delete(synchronize_session=False)
        db.query(Device).filter(Device.user_id == user.id).delete(synchronize_session=False)
        db.query(Feedback).filter(Feedback.user_id == user.id).delete(synchronize_session=False)
        db.query(Skill).filter(Skill.user_id == user.id).delete(synchronize_session=False)
        db.query(Education).filter(Education.user_id == user.id).delete(synchronize_session=False)
        db.query(Experience).filter(Experience.user_id == user.id).delete(synchronize_session=False)
        db.query(Project).filter(Project.user_id == user.id).delete(synchronize_session=False)
        db.query(Certification).filter(Certification.user_id == user.id).delete(synchronize_session=False)
        db.query(GoogleAccount).filter(GoogleAccount.user_id == user.id).delete(synchronize_session=False)

        if profile:
            db.delete(profile)

        db.delete(user)
        db.flush()
    except Exception as e:
        db.rollback()
        print(f"Database error during admin account deletion for user {user.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete account data from database.")

    # 1. DELETE USER FROM CLERK FIRST
    import httpx
    clerk_secret = os.getenv("CLERK_SECRET_KEY")
    if clerk_secret and user.clerk_id:
        try:
            with httpx.Client() as client:
                res = client.delete(
                    f"https://api.clerk.com/v1/users/{user.clerk_id}",
                    headers={"Authorization": f"Bearer {clerk_secret}"}
                )
                if res.status_code == 404:
                    print(f"Warning: User {user.clerk_id} already missing in Clerk. Continuing local cleanup.")
                elif res.status_code != 200:
                    print(f"Failed to delete Clerk user {user.clerk_id}: {res.text}")
                    db.rollback()
                    raise HTTPException(status_code=400, detail="Failed to delete Clerk account. Local deletion aborted to prevent mismatch.")
        except httpx.RequestError as e:
            print(f"Network error when deleting Clerk user: {e}")
            db.rollback()
            raise HTTPException(status_code=500, detail="Network error contacting Clerk. Local deletion aborted.")

    db.commit()

    return {"status": "success", "message": "User permanently deleted from system"}

class ResolveFailureRequest(BaseModel):
    actual_apply_link: str

class BulkDeleteFailureRequest(BaseModel):
    failure_ids: list[int]

@router.get("/scraper-failures")
def get_scraper_failures(db: Session = Depends(get_db), user_id: int = Depends(get_current_user)):
    check_admin(user_id, db)
    failures = db.query(ScraperFailure).order_by(ScraperFailure.created_at.desc()).all()
    
    return [{
        "id": f.id,
        "source": f.source,
        "job_page": f.job_page,
        "reason": f.reason,
        "created_at": f.created_at.isoformat() if f.created_at else None
    } for f in failures]

@router.post("/scraper-failures/{failure_id}/resolve")
def resolve_scraper_failure(
    failure_id: int, 
    req: ResolveFailureRequest, 
    db: Session = Depends(get_db), 
    user_id: int = Depends(get_current_user)
):
    check_admin(user_id, db)
    failure = db.query(ScraperFailure).filter(ScraperFailure.id == failure_id).first()
    if not failure:
        raise HTTPException(status_code=404, detail="Failure not found")
        
    actual_apply_link = req.actual_apply_link.strip()
    
    existing = db.query(ScrapedJob).filter(ScrapedJob.apply_link == actual_apply_link).first()
    if existing:
        db.delete(failure)
        db.commit()
        return {"status": "skipped_duplicate"}
        
    sj = ScrapedJob(
        source=failure.source,
        title="Manual Resolution",
        job_page=failure.job_page,
        apply_link=actual_apply_link,
        status="success"
    )
    db.add(sj)
    
    all_users = db.query(User).all()
    eligible_users = [u for u in all_users if getattr(u, "is_eligible_for_jobs", True)]
    
    try:
        process_incoming_message(
            db=db,
            text=actual_apply_link,
            source=failure.source,
            eligible_users=eligible_users,
            telegram_id=None,
            user_id=1,
            source_type="scraper"
        )
    except Exception as e:
        print(f"Error processing manually resolved link: {e}")
    
    SourceRegistry.mark_processed(db, failure.job_page, status="resolved")
    db.delete(failure)
    db.commit()
    return {"status": "resolved"}

@router.delete("/scraper-failures/{failure_id}")
def delete_scraper_failure(
    failure_id: int, 
    db: Session = Depends(get_db), 
    user_id: int = Depends(get_current_user)
):
    check_admin(user_id, db)
    failure = db.query(ScraperFailure).filter(ScraperFailure.id == failure_id).first()
    if not failure:
        raise HTTPException(status_code=404, detail="Failure not found")
    
    SourceRegistry.mark_processed(db, failure.job_page, status="deleted")
    db.delete(failure)
    db.commit()
    return {"status": "success"}

@router.post("/scraper-failures/bulk-delete")
def bulk_delete_scraper_failures(
    req: BulkDeleteFailureRequest,
    db: Session = Depends(get_db), 
    user_id: int = Depends(get_current_user)
):
    check_admin(user_id, db)
    if req.failure_ids:
        failures = db.query(ScraperFailure).filter(ScraperFailure.id.in_(req.failure_ids)).all()
        for f in failures:
            SourceRegistry.mark_processed(db, f.job_page, status="deleted")
            db.delete(f)
        db.commit()
    return {"status": "success"}

@router.delete("/scraper-failures")
def delete_all_scraper_failures(
    db: Session = Depends(get_db), 
    user_id: int = Depends(get_current_user)
):
    check_admin(user_id, db)
    failures = db.query(ScraperFailure).all()
    for f in failures:
        SourceRegistry.mark_processed(db, f.job_page, status="deleted")
        db.delete(f)
    db.commit()
    return {"status": "success"}
