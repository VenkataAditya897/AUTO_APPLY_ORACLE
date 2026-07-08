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