from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.profile import Profile
from app.models.job import Job
from app.models.telegram_account import TelegramAccount
from app.models.payment import Payment
from sqlalchemy import func
from pydantic import BaseModel
import os

router = APIRouter()

class PlanUpdate(BaseModel):
    plan: str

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
    active_subs = db.query(TelegramAccount).filter(TelegramAccount.is_running == True).count()
    
    # Calculate real revenue from payments
    total_revenue_paise = db.query(func.sum(Payment.amount)).scalar() or 0
    total_revenue = total_revenue_paise / 100
    
    conv_rate = f"{round((active_subs / total_users * 100), 1)}%" if total_users > 0 else "0%"
    
    return {
        "totalRevenue": total_revenue,
        "totalUsers": total_users,
        "activeSubscriptions": active_subs,
        "conversionRate": conv_rate
    }

@router.get("/users")
def get_users(db: Session = Depends(get_db), user_id: int = Depends(get_current_user)):
    check_admin(user_id, db)
    
    users = db.query(User).all()
    result = []
    
    for u in users:
        profile = db.query(Profile).filter(Profile.user_id == u.id).first()
        tg = db.query(TelegramAccount).filter(TelegramAccount.user_id == u.id).first()
        
        # Calculate real revenue per user
        user_revenue_paise = db.query(func.sum(Payment.amount)).filter(Payment.user_id == u.id).scalar() or 0
        user_revenue = user_revenue_paise / 100
        
        name = "Unknown"
        if profile and profile.first_name:
            name = f"{profile.first_name} {profile.last_name or ''}".strip()
            
        status = "ACTIVE" if tg and tg.is_running else "INACTIVE"
        joined_str = u.trial_start_date.strftime("%b %Y").upper() if getattr(u, 'trial_start_date', None) else "UNKNOWN"
        
        result.append({
            "id": str(u.id),
            "name": name,
            "email": u.email,
            "status": status,
            "plan": getattr(u, 'plan', "TRIAL") or "TRIAL",
            "joined": joined_str,
            "revenue": user_revenue
        })
        
    return result

@router.put("/users/{target_user_id}/plan")
def update_user_plan(target_user_id: int, data: PlanUpdate, db: Session = Depends(get_db), current_user_id: int = Depends(get_current_user)):
    check_admin(current_user_id, db)
    
    user = db.get(User, target_user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.plan = data.plan.upper()
    db.commit()
    
    return {"status": "success", "new_plan": user.plan}
