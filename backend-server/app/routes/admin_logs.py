from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user
from app.routes.admin import check_admin
from app.models.job import Job
from app.models.telegram_message import TelegramMessage
import os

router = APIRouter()

@router.get("/")
def get_system_logs(db: Session = Depends(get_db), user_id: int = Depends(get_current_user)):
    check_admin(user_id, db)
    
    # 1. Failed Jobs (including failed emails and AI generations)
    failed_jobs = db.query(Job).filter(Job.status == 'failed').order_by(Job.created_at.desc()).limit(20).all()
    failed_jobs_res = []
    for j in failed_jobs:
        failed_jobs_res.append({
            "id": j.id,
            "created_at": j.created_at.isoformat() if j.created_at else None,
            "error": getattr(j, 'error_message', None) or 'Unknown Error',
            "user_id": j.user_id,
            "type": j.type
        })
    
    # 2. Recent Broadcasts
    recent_broadcasts = db.query(TelegramMessage).filter(TelegramMessage.source == 'Admin Broadcast').order_by(TelegramMessage.created_at.desc()).limit(20).all()
    recent_broadcasts_res = []
    for b in recent_broadcasts:
        text = b.message_text or ""
        recent_broadcasts_res.append({
            "id": b.id,
            "created_at": b.created_at.isoformat() if b.created_at else None,
            "text": text[:100] + ('...' if len(text) > 100 else '')
        })
    
    # 3. Queue Stats
    queue_len = -1
    try:
        import redis
        r = redis.Redis.from_url(os.getenv("REDIS_URL", "redis://localhost:6379"))
        # Sum the lengths of the known job queues
        queue_len = r.llen("jobs:email") + r.llen("jobs:linkedin") + r.llen("jobs:telegram")
    except Exception:
        pass
        
    return {
        "failedJobs": failed_jobs_res,
        "recentBroadcasts": recent_broadcasts_res,
        "queueLength": queue_len
    }
