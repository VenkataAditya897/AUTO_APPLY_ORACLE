import os
from fastapi import APIRouter, Request, HTTPException
from svix.webhooks import Webhook
from sqlalchemy.orm import Session
from app.core.db import SessionLocal
from app.models.user import User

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
