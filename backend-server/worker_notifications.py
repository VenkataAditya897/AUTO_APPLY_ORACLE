import time
import os
import json
from datetime import datetime
from dotenv import load_dotenv

# Try importing firebase_admin; allow graceful failure if not configured
try:
    import firebase_admin
    from firebase_admin import credentials, messaging
    FIREBASE_AVAILABLE = True
except ImportError:
    FIREBASE_AVAILABLE = False
    print("WARNING: firebase-admin not installed. Notifications will not be sent.")

from app.core.db import SessionLocal
from app.models.device import Device
from app.queue import r as redis_client

load_dotenv()

# Initialize Firebase Admin SDK
if FIREBASE_AVAILABLE:
    # Use GOOGLE_APPLICATION_CREDENTIALS or a specific path for service account
    firebase_cred_path = os.getenv("FIREBASE_CREDENTIALS", None)
    try:
        if firebase_cred_path and os.path.exists(firebase_cred_path):
            cred = credentials.Certificate(firebase_cred_path)
            firebase_admin.initialize_app(cred)
            print("✅ Firebase Admin initialized.")
        else:
            # Fallback to default application credentials if set
            firebase_admin.initialize_app()
            print("✅ Firebase Admin initialized (default credentials).")
    except Exception as e:
        print(f"⚠️ Could not initialize Firebase Admin: {e}")
        FIREBASE_AVAILABLE = False

print("🚀 Notification Worker Started...")

def process_notifications():
    if not redis_client:
        time.sleep(5)
        return

    now = int(time.time())
    timer_key = "notifications:timers"

    # Fetch all users whose 15-second timer has expired
    # ZRANGEBYSCORE with score <= now
    expired_users = redis_client.zrangebyscore(timer_key, 0, now)

    if not expired_users:
        return

    db = SessionLocal()
    try:
        for user_id_str in expired_users:
            user_id = int(user_id_str)
            pending_key = f"notifications:pending:{user_id}"

            # Remove from timer set
            redis_client.zrem(timer_key, user_id_str)

            # Get all pending job IDs for this user
            job_ids = redis_client.smembers(pending_key)
            if not job_ids:
                continue
                
            # Clear the pending set
            redis_client.delete(pending_key)

            job_ids_list = list(job_ids)
            job_count = len(job_ids_list)
            # Pick a representative job id, e.g. the latest numerically
            latest_job_id = max(int(jid) for jid in job_ids_list)

            print(f"📦 Batching {job_count} jobs for user {user_id}")

            # Send FCM to all devices for this user
            devices = db.query(Device).filter_by(user_id=user_id).all()
            if not devices:
                print(f"ℹ️ No devices found for user {user_id}. Skipping push.")
                continue

            if not FIREBASE_AVAILABLE:
                print(f"⚠️ FCM payload for user {user_id}: {job_count} jobs. (Firebase not initialized)")
                continue

            for device in devices:
                try:
                    # Construct Data message payload
                    # Note: all values in 'data' must be strings
                    message = messaging.Message(
                        data={
                            "type": "jobs",
                            "count": str(job_count),
                            "latestJobId": str(latest_job_id),
                            "navigate": "/others",
                            "timestamp": datetime.utcnow().isoformat(),
                            "version": "1"
                        },
                        token=device.fcm_token,
                    )
                    # For Capacitor to show a native notification when backgrounded without custom native code,
                    # we often need to include the 'notification' payload as well.
                    # The prompt says: "Notification payload should use FCM DATA messages, not only notification messages."
                    # We will include both so standard system tray handles it if needed,
                    # or the frontend handles it purely based on data.
                    # We include 'notification' to ensure the OS displays it when backgrounded.
                    message.notification = messaging.Notification(
                        title="New Job Opportunity" if job_count == 1 else f"{job_count} New Job Opportunities",
                        body="1 new opportunity found." if job_count == 1 else f"{job_count} new opportunities are waiting for you.\nTap to view."
                    )

                    response = messaging.send(message)
                    print(f"✅ Successfully sent FCM to device {device.id}: {response}")
                except Exception as e:
                    print(f"❌ Failed to send FCM to device {device.id}: {e}")
                    # If token is invalid, we might want to delete it from DB in a robust setup
    finally:
        db.close()

if __name__ == "__main__":
    while True:
        try:
            process_notifications()
        except Exception as e:
            print("❌ Notification worker error:", e)
        time.sleep(1)
