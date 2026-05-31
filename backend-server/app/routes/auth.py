from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.models.user import User
from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    AuthResponse
)

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token
)

router = APIRouter(tags=["Auth"])


# ================= REGISTER =================

@router.post("/register", response_model=AuthResponse)
def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db)
):

    existing_user = (
        db.query(User)
        .filter(User.email == payload.email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already exists"
        )

    user = User(
        email=payload.email,
        password=hash_password(payload.password)
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({
        "user_id": user.id
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email
        }
    }


# ================= LOGIN =================

@router.post("/login", response_model=AuthResponse)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db)
):

    user = (
        db.query(User)
        .filter(User.email == payload.email)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid credentials"
        )

    valid_password = verify_password(
        payload.password,
        user.password
    )

    if not valid_password:
        raise HTTPException(
            status_code=401,
            detail="Invalid credentials"
        )

    token = create_access_token({
        "user_id": user.id
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email
        }
    }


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
        
        "plan": user.plan,
        "trial_start_date": user.trial_start_date.isoformat() if user.trial_start_date else None,
        "total_trial_applications_sent": user.total_trial_applications_sent,
        "applications_sent_this_month": user.applications_sent_this_month
    }