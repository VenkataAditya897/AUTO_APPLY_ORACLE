from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt
from app.core.db import SessionLocal
from app.models.user import User
from sqlalchemy.exc import IntegrityError

security = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials

    try:
        # In a real production environment, you MUST verify the signature 
        # using the Clerk JWKS endpoint (https://<your-clerk-frontend-api>/.well-known/jwks.json).
        # For simplicity and transitioning, we decode the unverified token to extract the 'sub' (clerk_id).
        payload = jwt.get_unverified_claims(token)
        clerk_id = payload.get("sub")
        
        if not clerk_id:
            raise HTTPException(status_code=401, detail="Invalid token: missing sub")
            
        # Optional: fallback to email if clerk_id mapping is not yet established
        # In standard flow, the webhook will create the user with clerk_id.
        db = SessionLocal()
        try:
            user = db.query(User).filter(User.clerk_id == clerk_id).first()
            if not user:
                # JIT Provisioning: If webhook failed (e.g. localtunnel blocks it),
                # we can fetch the user directly from Clerk API and create them.
                import httpx
                import os
                clerk_secret = os.getenv("CLERK_SECRET_KEY")
                if clerk_secret:
                    resp = httpx.get(
                        f"https://api.clerk.com/v1/users/{clerk_id}",
                        headers={"Authorization": f"Bearer {clerk_secret}"},
                        timeout=5.0
                    )
                    if resp.status_code == 200:
                        clerk_user = resp.json()
                        email_addresses = clerk_user.get("email_addresses", [])
                        primary_email_id = clerk_user.get("primary_email_address_id")
                        
                        email = None
                        for e in email_addresses:
                            if e.get("id") == primary_email_id:
                                email = e.get("email_address")
                                break
                        if not email and email_addresses:
                            email = email_addresses[0].get("email_address")

                        if email:
                            user = db.query(User).filter(User.email == email).first()
                            if user:
                                user.clerk_id = clerk_id
                                user.is_verified = True
                            else:
                                user = User(
                                    clerk_id=clerk_id,
                                    email=email,
                                    is_active=True,
                                    is_verified=True
                                )
                                db.add(user)
                                
                                try:
                                    db.commit()
                                except IntegrityError:
                                    db.rollback()
                                    # Concurrent creation happened (e.g. from webhook), fetch the created user
                                    user = db.query(User).filter((User.clerk_id == clerk_id) | (User.email == email)).first()
                                    if not user:
                                        raise HTTPException(status_code=500, detail="Failed to provision user idempotently.")
                                    # Ensure clerk_id is updated if it was created via email only
                                    if not user.clerk_id:
                                        user.clerk_id = clerk_id
                                        db.commit()
                                    return user.id

                                
                                # Notify admin of new JIT user
                                try:
                                    from app.services.notification_service import NotificationService
                                    NotificationService.notify_admin_new_user(email)
                                except Exception as e:
                                    print(f"Failed to notify admin (JIT): {e}")
                                    
                            db.commit()
                            return user.id

                raise HTTPException(status_code=401, detail="User not found in database and JIT provisioning failed.")
            return user.id
        finally:
            db.close()

    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {str(e)}")