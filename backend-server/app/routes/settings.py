from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.core.encryption import encrypt_value, decrypt_value
from pydantic import BaseModel
import os
import httpx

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

router = APIRouter(tags=["Settings"])


class GroqKeyUpdate(BaseModel):
    groq_api_key: str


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


@router.delete("/account")
def delete_user_account(
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Permanently deletes the authenticated user's account, 
    all their associated data, and their Clerk authentication identity.
    """
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.email == os.getenv("ADMIN_USERNAME"):
        raise HTTPException(status_code=403, detail="Cannot delete admin user via settings")

    # 1. Delete from Clerk (External Identity)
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
                    raise HTTPException(status_code=400, detail="Failed to delete authentication account. Local deletion aborted.")
        except httpx.RequestError as e:
            print(f"Network error when deleting Clerk user: {e}")
            raise HTTPException(status_code=500, detail="Network error contacting authentication service. Local deletion aborted.")

    # 2. Local Database Cleanup
    try:
        db.query(Job).filter(Job.user_id == user.id).delete(synchronize_session=False)
        db.query(Payment).filter(Payment.user_id == user.id).delete(synchronize_session=False)
        db.query(TelegramAccount).filter(TelegramAccount.user_id == user.id).delete(synchronize_session=False)
        db.query(Skill).filter(Skill.user_id == user.id).delete(synchronize_session=False)
        db.query(Education).filter(Education.user_id == user.id).delete(synchronize_session=False)
        db.query(Experience).filter(Experience.user_id == user.id).delete(synchronize_session=False)
        db.query(Project).filter(Project.user_id == user.id).delete(synchronize_session=False)
        db.query(Certification).filter(Certification.user_id == user.id).delete(synchronize_session=False)
        db.query(GoogleAccount).filter(GoogleAccount.user_id == user.id).delete(synchronize_session=False)
        db.query(Device).filter(Device.user_id == user.id).delete(synchronize_session=False)
        db.query(TelegramMessage).filter(TelegramMessage.user_id == user.id).delete(synchronize_session=False)
        db.query(UserChannel).filter(UserChannel.user_id == user.id).delete(synchronize_session=False)

        profile = db.query(Profile).filter(Profile.user_id == user.id).first()
        if profile:
            db.delete(profile)

        # 3. Delete the user
        db.delete(user)
        db.commit()

        return {"status": "success", "message": "Account permanently deleted."}
    except Exception as e:
        db.rollback()
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail="Failed to clean up database records.")

