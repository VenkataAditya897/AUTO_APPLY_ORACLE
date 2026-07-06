from fastapi import APIRouter, Depends
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user
from app.models.google_account import GoogleAccount
import requests
import os
from app.models.telegram_account import TelegramAccount
from worker_telegram import active_sessions
router = APIRouter()

CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI")
FRONTEND_URL = os.getenv("FRONTEND_URL")
# ---------------- LOGIN ----------------


@router.get("/google/login")
def google_login(user_id: int = Depends(get_current_user), mobile: bool = False):
    state_val = f"{user_id}_mobile" if mobile else str(user_id)
    url = f"https://accounts.google.com/o/oauth2/v2/auth?client_id={CLIENT_ID}&redirect_uri={REDIRECT_URI}&response_type=code&scope=https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email&access_type=offline&prompt=consent&state={state_val}"
    
    return {"url": url}
# ---------------- SSO LOGIN ----------------
@router.get("/google/sso-login")
def google_sso_login():
    url = f"https://accounts.google.com/o/oauth2/v2/auth?client_id={CLIENT_ID}&redirect_uri={REDIRECT_URI}&response_type=code&scope=openid email profile&access_type=online&prompt=consent&state=sso"
    return {"url": url}

# ---------------- CALLBACK ----------------
@router.get("/google/callback")
def google_callback(
    code: str,
    state: str,
    db: Session = Depends(get_db)
):
    # exchange code
    token_url = "https://oauth2.googleapis.com/token"

    data = {
        "code": code,
        "client_id": CLIENT_ID,
        "client_secret": CLIENT_SECRET,
        "redirect_uri": REDIRECT_URI,
        "grant_type": "authorization_code"
    }

    token_res = requests.post(token_url, data=data).json()

    access_token = token_res.get("access_token")
    refresh_token = token_res.get("refresh_token")
    
    if not access_token:
        return RedirectResponse(f"{FRONTEND_URL}/auth?error=google_failed")

    # get user email
    user_info = requests.get(
        "https://www.googleapis.com/oauth2/v2/userinfo",
        headers={"Authorization": f"Bearer {access_token}"}
    ).json()

    email = user_info.get("email")
    if not email:
        return RedirectResponse(f"{FRONTEND_URL}/auth?error=no_email")

    if state == "sso":
        from app.models.user import User
        from app.core.security import create_access_token, hash_password
        import random, string
        
        user = db.query(User).filter_by(email=email).first()
        if not user:
            # Create new user
            random_pwd = ''.join(random.choices(string.ascii_letters + string.digits, k=16))
            user = User(
                email=email,
                password=hash_password(random_pwd),
                is_active=True,
                is_verified=True,
                plan="FREE"
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        else:
            if not user.is_verified:
                user.is_verified = True
                db.commit()

        if not user.is_active:
            return RedirectResponse(f"{FRONTEND_URL}/auth?error=suspended")

        # Generate JWT
        token = create_access_token({"user_id": user.id})
        return RedirectResponse(f"{FRONTEND_URL}/auth?token={token}")
    else:
        # Standard Gmail connection for existing user
        try:
            state_parts = state.split("_")
            user_id = int(state_parts[0])
            is_mobile = len(state_parts) > 1 and state_parts[1] == "mobile"
        except ValueError:
            return RedirectResponse(f"{FRONTEND_URL}/dashboard?error=invalid_state")
            
        acc = db.query(GoogleAccount).filter_by(user_id=user_id).first()

        if acc:
            acc.access_token = access_token
            if refresh_token:
                acc.refresh_token = refresh_token
            acc.email = email
        else:
            acc = GoogleAccount(
                user_id=user_id,
                email=email,
                access_token=access_token,
                refresh_token=refresh_token
            )
            db.add(acc)

        db.commit()
        if is_mobile:
            return RedirectResponse(f"{FRONTEND_URL}/gmailconnected")
        return RedirectResponse(f"{FRONTEND_URL}/dashboard")

@router.get("/google/status")
def gmail_status(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    acc = db.query(GoogleAccount).filter_by(user_id=user_id).first()

    return {
        "connected": acc is not None,
        "email": acc.email if acc else None
    }
@router.post("/google/disconnect")
async def disconnect_google(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    acc = db.query(GoogleAccount).filter_by(user_id=user_id).first()

    if not acc:
        return {"message": "Already disconnected"}

    # ✅ STEP 1: DELETE GOOGLE
    db.delete(acc)

    # ✅ STEP 2: STOP TELEGRAM LISTENER
    tg = db.query(TelegramAccount).filter_by(user_id=user_id).first()

    if tg:
        tg.is_running = False

    db.commit()

    # ✅ STEP 3: FORCE DISCONNECT TELEGRAM CLIENT
    client = active_sessions.get(user_id)

    if client and client != "starting":
        try:
            await client.disconnect()
            print("🛑 Telegram stopped due to Google disconnect")
        except Exception as e:
            print("❌ Error stopping telegram:", e)

    # ✅ STEP 4: REMOVE FROM MEMORY
    if user_id in active_sessions:
        del active_sessions[user_id]

    return {"message": "disconnected"}