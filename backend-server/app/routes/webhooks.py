import os
from fastapi import APIRouter, Request, HTTPException
from svix.webhooks import Webhook
from sqlalchemy.orm import Session
from app.core.db import SessionLocal
from app.models.user import User
from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.config import SCRAPER_API_KEY

from app.models.user import User

from app.schemas.scraper_job import ScraperJobRequest

from app.services.message_ingestion import process_incoming_message
router = APIRouter()

# You must set this in your .env
CLERK_WEBHOOK_SECRET = os.getenv("CLERK_WEBHOOK_SECRET")

@router.post("/clerk")
async def clerk_webhook(request: Request):
    if not CLERK_WEBHOOK_SECRET:
        raise HTTPException(status_code=500, detail="CLERK_WEBHOOK_SECRET not set")

    headers = request.headers
    svix_id = headers.get("svix-id")
    svix_timestamp = headers.get("svix-timestamp")
    svix_signature = headers.get("svix-signature")

    if not svix_id or not svix_timestamp or not svix_signature:
        raise HTTPException(status_code=400, detail="Missing svix headers")

    payload = await request.body()
    wh = Webhook(CLERK_WEBHOOK_SECRET)
    
    try:
        event = wh.verify(payload, {
            "svix-id": svix_id,
            "svix-timestamp": svix_timestamp,
            "svix-signature": svix_signature
        })
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Webhook verification failed: {str(e)}")

    event_type = event.get("type")
    data = event.get("data", {})

    db = SessionLocal()
    try:
        if event_type == "user.created":
            clerk_id = data.get("id")
            email_addresses = data.get("email_addresses", [])
            primary_email_id = data.get("primary_email_address_id")
            
            # Find the primary email
            email = None
            for email_obj in email_addresses:
                if email_obj.get("id") == primary_email_id:
                    email = email_obj.get("email_address")
                    break
                    
            if not email and len(email_addresses) > 0:
                email = email_addresses[0].get("email_address")
                
            if email and clerk_id:
                # Check if user exists by email (legacy mapping)
                user = db.query(User).filter(User.email == email).first()
                if user:
                    user.clerk_id = clerk_id
                    user.is_verified = True # Clerk verifies it
                else:
                    user = User(
                        clerk_id=clerk_id,
                        email=email,
                        is_active=True,
                        is_verified=True
                    )
                    db.add(user)
                    
                    # Notify admin of new user
                    try:
                        from app.services.notification_service import NotificationService
                        NotificationService.notify_admin_new_user(email)
                    except Exception as e:
                        print(f"Failed to notify admin: {e}")
                        
                db.commit()

        elif event_type == "user.deleted":
            clerk_id = data.get("id")
            user = db.query(User).filter(User.clerk_id == clerk_id).first()
            if user:
                user.is_active = False
                db.commit()

    finally:
        db.close()

    return {"message": "Webhook processed successfully"}


@router.post("/jobs")
def ingest_scraped_job(
    data: ScraperJobRequest,
    db: Session = Depends(get_db),
    x_api_key: str = Header(None)
):
    if x_api_key != SCRAPER_API_KEY:
        raise HTTPException(
            status_code=401,
            detail="Invalid API key"
        )

    all_users = db.query(User).all()

    eligible_users = [
        u for u in all_users
        if u.is_eligible_for_jobs
    ]

    jobs = process_incoming_message(
        db=db,
        text=data.message_text,
        source=data.source,
        eligible_users=eligible_users,
        telegram_id=None,
        user_id=1,
        source_type="scraper"
    )

    return {
        "success": True,
        "jobs_created": len(jobs)
    }