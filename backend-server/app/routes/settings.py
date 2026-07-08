from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.core.encryption import encrypt_value, decrypt_value
from pydantic import BaseModel

router = APIRouter(tags=["Settings"])


class GroqKeyUpdate(BaseModel):
    groq_api_key: str

import os
import httpx
from supabase import create_client, Client
from app.models.job import Job
from app.models.payment import Payment
from app.models.telegram_account import TelegramAccount
from app.models.skill import Skill
from app.models.education import Education
from app.models.experience import Experience
from app.models.project import Project
from app.models.certification import Certification
from app.models.google_account import GoogleAccount
from app.models.profile import Profile
from app.models.device import Device
from app.models.telegram_message import TelegramMessage
from app.models.user_channel import UserChannel
from app.models.feedback import Feedback

@router.delete("/account")
def delete_account(
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Permanently delete the user's account and all associated data."""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if user.email == os.getenv("ADMIN_USERNAME"):
        raise HTTPException(status_code=403, detail="Cannot delete admin user")
        
    clerk_secret = os.getenv("CLERK_SECRET_KEY")
    if not clerk_secret or not user.clerk_id:
        raise HTTPException(status_code=500, detail="Server configuration error: cannot contact authentication provider.")

    # 1. Delete from Supabase if a resume exists
    profile = db.query(Profile).filter(Profile.user_id == user.id).first()
    if profile and profile.resume_url:
        try:
            supabase_url = os.environ.get("SUPABASE_URL")
            supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_ANON_KEY")
            if supabase_url and supabase_key and "supabase.co" in profile.resume_url:
                supabase: Client = create_client(supabase_url, supabase_key)
                filename = profile.resume_url.split("/")[-1]
                supabase.storage.from_("resumes").remove([filename])
        except Exception as e:
            print(f"Error deleting resume from Supabase for user {user.id}: {e}")

    try:
        # 2. Delete all related DB records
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
        
        # 3. Flush to ensure DB constraints are met
        db.flush()
        
    except Exception as e:
        db.rollback()
        print(f"Database error during account deletion for user {user.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete account data from database.")

    # 4. Call Clerk API to delete user
    try:
        with httpx.Client() as client:
            res = client.delete(
                f"https://api.clerk.com/v1/users/{user.clerk_id}",
                headers={"Authorization": f"Bearer {clerk_secret}"}
            )
            if res.status_code not in (200, 404):
                print(f"Failed to delete Clerk user {user.clerk_id}: {res.text}")
                db.rollback()
                raise HTTPException(status_code=500, detail="Failed to delete authentication account.")
    except httpx.RequestError as e:
        print(f"Network error when deleting Clerk user {user.clerk_id}: {e}")
        db.rollback()
        raise HTTPException(status_code=500, detail="Network error contacting authentication provider.")

    # 5. Commit if everything succeeded
    db.commit()
    
    return {"status": "success", "message": "Account permanently deleted."}


@router.post("/groq-key")
def save_groq_key(
    data: GroqKeyUpdate,
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Save the user's own GROQ API key (encrypted at rest)."""
    raw_key = data.groq_api_key.strip()

    if not raw_key or len(raw_key) < 10:
        raise HTTPException(status_code=400, detail="Invalid GROQ API key provided.")

    # Basic format check — GROQ keys start with "gsk_"
    if not raw_key.startswith("gsk_"):
        raise HTTPException(
            status_code=400,
            detail="Invalid GROQ API key. Keys should start with 'gsk_'. Get yours at console.groq.com/keys"
        )

    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Encrypt before storing — never store plaintext
    user.groq_api_key = encrypt_value(raw_key)
    db.commit()

    return {"message": "GROQ API key saved successfully.", "has_key": True}


@router.get("/groq-key")
def get_groq_key_status(
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Return whether the user has a GROQ API key configured.
    Returns a masked preview ONLY — the actual key is never returned.
    """
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    has_key = bool(user.groq_api_key)
    return {"has_key": has_key, "masked_key": "gsk_****...****" if has_key else None}


@router.delete("/groq-key")
def delete_groq_key(
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Remove the user's GROQ API key."""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.groq_api_key = None
    db.commit()

    return {"message": "GROQ API key removed.", "has_key": False}


def get_decrypted_groq_key(user_id: int, db: Session) -> str:
    """
    Internal helper: retrieve and decrypt a user's GROQ key for AI generation.
    Raises HTTPException if the key is missing or corrupted.
    Never call this from a route that returns data to the frontend.
    """
    user = db.get(User, user_id)
    if not user or not user.groq_api_key:
        raise HTTPException(
            status_code=400,
            detail=(
                "GROQ API key not configured. "
                "Go to Settings → GROQ API Key to add your free key from console.groq.com/keys"
            )
        )
    try:
        return decrypt_value(user.groq_api_key)
    except ValueError:
        raise HTTPException(
            status_code=500,
            detail="Failed to read your GROQ API key. Please re-enter it in Settings."
        )
