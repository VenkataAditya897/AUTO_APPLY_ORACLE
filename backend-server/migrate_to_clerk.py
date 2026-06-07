import os
import httpx
from dotenv import load_dotenv
from app.core.db import SessionLocal
from app.models.user import User

load_dotenv()
CLERK_SECRET_KEY = os.getenv("CLERK_SECRET_KEY")

if not CLERK_SECRET_KEY:
    print("CLERK_SECRET_KEY not found in .env")
    exit(1)

def migrate_users():
    db = SessionLocal()
    users = db.query(User).all()
    
    success_count = 0
    error_count = 0

    headers = {
        "Authorization": f"Bearer {CLERK_SECRET_KEY}",
        "Content-Type": "application/json"
    }

    for user in users:
        # Skip if already migrated
        if user.clerk_id:
            print(f"Skipping {user.email} (already has clerk_id: {user.clerk_id})")
            continue
            
        print(f"Migrating {user.email}...")
        
        # We need the bcrypt hash. If it's a passlib hash, it looks like $2b$12$...
        payload = {
            "external_id": str(user.id),
            "email_address": [user.email],
            "skip_password_checks": True,
            "skip_password_requirement": False,
        }
        
        if user.password:
            # We must pass the raw bcrypt string.
            payload["password_digest"] = user.password
            payload["password_hasher"] = "bcrypt"

        response = httpx.post(
            "https://api.clerk.com/v1/users",
            headers=headers,
            json=payload,
            timeout=10.0
        )
        
        if response.status_code == 200:
            data = response.json()
            clerk_id = data.get("id")
            
            # Update our database with the new clerk_id
            user.clerk_id = clerk_id
            db.commit()
            
            print(f"Successfully migrated {user.email} -> {clerk_id}")
            success_count += 1
        else:
            print(f"Failed to migrate {user.email}: {response.text}")
            error_count += 1

    db.close()
    print(f"\nMigration complete: {success_count} succeeded, {error_count} failed.")

if __name__ == "__main__":
    migrate_users()
