from fastapi import APIRouter, Depends, HTTPException, File, Form, UploadFile
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.core.deps import get_current_user
from app.models.feedback import Feedback
from app.schemas.feedback import FeedbackCreate, FeedbackResponse
from app.routes.admin import check_admin
from typing import List, Optional
import os
import uuid
from supabase import create_client, Client

router = APIRouter(tags=["Feedback"])

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_ANON_KEY")

@router.post("/", response_model=FeedbackResponse)
async def submit_feedback(
    content: str = Form(...),
    screenshots: Optional[List[UploadFile]] = File(None),
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    screenshot_urls = []
    
    if screenshots:
        # Filter out empty files that might be sent if no file was selected but field was appended
        valid_screenshots = [s for s in screenshots if s.filename and s.size is not None and s.size > 0]
        
        if len(valid_screenshots) > 5:
            raise HTTPException(status_code=400, detail="Maximum 5 screenshots allowed")
            
        if valid_screenshots:
            if not SUPABASE_URL or not SUPABASE_KEY:
                print("Warning: Supabase credentials not found, cannot upload screenshots")
            else:
                try:
                    supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
                    for file in valid_screenshots:
                        file_bytes = await file.read()
                        if len(file_bytes) > 10 * 1024 * 1024:
                            raise HTTPException(status_code=400, detail="Screenshot size exceeds 10MB limit")
                        
                        ext = file.filename.split('.')[-1]
                        unique_filename = f"{uuid.uuid4()}.{ext}"
                        
                        # upload file
                        res = supabase.storage.from_("feedback-screenshots").upload(unique_filename, file_bytes, {"content-type": file.content_type})
                        public_url = supabase.storage.from_("feedback-screenshots").get_public_url(unique_filename)
                        screenshot_urls.append(public_url)
                except Exception as e:
                    print(f"Failed to upload screenshot: {e}")
                    raise HTTPException(status_code=500, detail="Failed to process screenshots")

    feedback = Feedback(content=content, screenshots=screenshot_urls)
    db.add(feedback)
    db.commit()
    db.refresh(feedback)

    # Notify admin via websocket
    admin_email = os.environ.get("ADMIN_USERNAME")
    if admin_email:
        from app.models.user import User
        admin_user = db.query(User).filter(User.email == admin_email).first()
        if admin_user:
            from app.routes.ws import manager
            try:
                await manager.send_personal_message({"type": "NEW_FEEDBACK"}, admin_user.id)
            except Exception as e:
                print(f"Failed to send websocket notification: {e}")

    return feedback

@router.get("/", response_model=List[FeedbackResponse])
def get_all_feedback(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    check_admin(user_id, db)
    
    feedbacks = db.query(Feedback).order_by(Feedback.created_at.desc()).all()
    return feedbacks

@router.patch("/{feedback_id}/read", response_model=FeedbackResponse)
def mark_feedback_read(
    feedback_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    check_admin(user_id, db)
    
    feedback = db.query(Feedback).filter(Feedback.id == feedback_id).first()
    if not feedback:
        raise HTTPException(status_code=404, detail="Feedback not found")
        
    feedback.is_read = True
    db.commit()
    db.refresh(feedback)
    return feedback

@router.delete("/{feedback_id}")
def delete_feedback(
    feedback_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    check_admin(user_id, db)
    
    feedback = db.query(Feedback).filter(Feedback.id == feedback_id).first()
    if not feedback:
        raise HTTPException(status_code=404, detail="Feedback not found")
        
    db.delete(feedback)
    db.commit()
    return {"status": "success", "message": "Feedback deleted"}
