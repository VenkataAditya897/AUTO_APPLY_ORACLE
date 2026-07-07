from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.models.user import User

router = APIRouter(tags=["Auth"])

# ================= CLERK AUTHENTICATION =================
# Registration, Login, OTP Verification, and Password Management
# are now handled entirely by Clerk on the frontend.
#
# Webhooks (in webhooks.py) automatically sync new users to this database.


# ================= ME =================

from app.core.deps import get_current_user

from app.models.profile import Profile
from app.models.google_account import GoogleAccount
from app.models.telegram_account import TelegramAccount
from app.models.device import Device
from app.models.job import Job
from app.models.payment import Payment
from app.models.skill import Skill
from app.models.experience import Experience
from app.models.education import Education
from app.models.project import Project
from app.models.certification import Certification
from app.models.user_channel import UserChannel
from app.models.telegram_message import TelegramMessage
import os
import requests
from worker_telegram import active_sessions


@router.get("/me")
def get_me(
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    user = db.get(User, user_id)

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    profile = (
        db.query(Profile)
        .filter(Profile.user_id == user_id)
        .first()
    )

    google = (
        db.query(GoogleAccount)
        .filter(GoogleAccount.user_id == user_id)
        .first()
    )

    telegram = (
        db.query(TelegramAccount)
        .filter(TelegramAccount.user_id == user_id)
        .first()
    )

    return {
        "id": user.id,
        "email": user.email,

        "first_name": profile.first_name if profile else "",
        "last_name": profile.last_name if profile else "",

        "is_onboarded": bool(
            profile and profile.first_name
        ),

        "is_google_connected": bool(
            google and google.access_token
        ),

        "is_telegram_connected": bool(
            telegram and telegram.is_connected
        ),
        "is_admin": user.email == __import__("os").getenv("ADMIN_USERNAME"),

        # GROQ API key status (never return the actual key)
        "has_groq_key": bool(user.groq_api_key),
    }

@router.delete("/me")
async def delete_me(
    user_id: int = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # 1. Stop Telegram
    telegram = db.query(TelegramAccount).filter_by(user_id=user_id).first()
    if telegram:
        telegram.is_running = False
        db.commit()

    client = active_sessions.get(user_id)
    if client and client != "starting":
        try:
            await client.disconnect()
        except Exception:
            pass
    if user_id in active_sessions:
        del active_sessions[user_id]

    # 2. Delete child records across the database
    db.query(GoogleAccount).filter_by(user_id=user_id).delete()
    db.query(TelegramAccount).filter_by(user_id=user_id).delete()
    db.query(Device).filter_by(user_id=user_id).delete()
    db.query(Job).filter_by(user_id=user_id).delete()
    db.query(Payment).filter_by(user_id=user_id).delete()
    db.query(UserChannel).filter_by(user_id=user_id).delete()
    db.query(TelegramMessage).filter_by(user_id=user_id).delete()
    
    # Profile children
    db.query(Skill).filter_by(user_id=user_id).delete()
    db.query(Experience).filter_by(user_id=user_id).delete()
    db.query(Education).filter_by(user_id=user_id).delete()
    db.query(Project).filter_by(user_id=user_id).delete()
    db.query(Certification).filter_by(user_id=user_id).delete()
    db.query(Profile).filter_by(user_id=user_id).delete()

    # 3. Delete Clerk user
    clerk_secret = os.getenv("CLERK_SECRET_KEY")
    if clerk_secret and user.clerk_id:
        try:
            requests.delete(
                f"https://api.clerk.com/v1/users/{user.clerk_id}",
                headers={"Authorization": f"Bearer {clerk_secret}"}
            )
        except Exception as e:
            print(f"Failed to delete Clerk user {user.clerk_id}: {e}")
    
    # 4. Delete user record
    db.delete(user)
    db.commit()

    return {"message": "Account permanently deleted"}