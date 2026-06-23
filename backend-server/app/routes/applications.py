from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user
from app.models.job import Job
from app.routes.ws import manager
from pydantic import BaseModel
from typing import List

router = APIRouter(tags=["Applications"])

class BulkActionPayload(BaseModel):
    ids: List[int]

async def trigger_dashboard_update(user_id: int):
    # Sends an UPDATE event to the user's websocket connections to trigger a UI refresh
    try:
        await manager.send_personal_message({"type": "UPDATE"}, user_id)
    except Exception as e:
        print(f"Failed to trigger dashboard update: {e}")

@router.post("/bulk-complete")
async def bulk_complete(
    payload: BulkActionPayload,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    if not payload.ids:
        return {"status": "ok", "updated": 0}
        
    updated = db.query(Job).filter(
        Job.id.in_(payload.ids),
        Job.user_id == user_id
    ).update({"status": "sent"}, synchronize_session=False)
    
    db.commit()
    
    if updated > 0:
        await trigger_dashboard_update(user_id)
        
    return {"status": "ok", "updated": updated}

@router.post("/bulk-pending")
async def bulk_pending(
    payload: BulkActionPayload,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    if not payload.ids:
        return {"status": "ok", "updated": 0}
        
    updated = db.query(Job).filter(
        Job.id.in_(payload.ids),
        Job.user_id == user_id
    ).update({"status": "pending"}, synchronize_session=False)
    
    db.commit()
    
    if updated > 0:
        await trigger_dashboard_update(user_id)
        
    return {"status": "ok", "updated": updated}

@router.delete("/bulk-delete")
async def bulk_delete(
    payload: BulkActionPayload,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    if not payload.ids:
        return {"status": "ok", "deleted": 0}
        
    deleted = db.query(Job).filter(
        Job.id.in_(payload.ids),
        Job.user_id == user_id
    ).delete(synchronize_session=False)
    
    db.commit()
    
    if deleted > 0:
        await trigger_dashboard_update(user_id)
        
    return {"status": "ok", "deleted": deleted}
