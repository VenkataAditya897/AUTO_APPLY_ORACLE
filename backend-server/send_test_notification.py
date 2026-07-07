import os
import sys
import json
from datetime import datetime
from dotenv import load_dotenv

# Add backend-server directory to path so imports work if run directly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    import firebase_admin
    from firebase_admin import credentials, messaging
except ImportError:
    print("Error: firebase-admin not installed.")
    sys.exit(1)

from app.core.db import SessionLocal
from app.models.device import Device

load_dotenv()

def send_test_notification(user_id=1):
    # Initialize Firebase
    firebase_cred_path = os.getenv("FIREBASE_CREDENTIALS", None)
    if not firebase_admin._apps:
        try:
            if firebase_cred_path and os.path.exists(firebase_cred_path):
                cred = credentials.Certificate(firebase_cred_path)
                firebase_admin.initialize_app(cred)
                print("✅ Firebase Admin initialized.")
            else:
                firebase_admin.initialize_app()
                print("✅ Firebase Admin initialized (default credentials).")
        except Exception as e:
            print(f"⚠️ Could not initialize Firebase Admin: {e}")
            sys.exit(1)

    db = SessionLocal()
    try:
        devices = db.query(Device).filter_by(user_id=user_id).all()
        if not devices:
            print(f"❌ No devices found for user {user_id}.")
            
            # Print all devices for debugging
            all_devices = db.query(Device).all()
            if all_devices:
                print("Found devices for other users:")
                for d in all_devices:
                    print(f" - User {d.user_id}, Device ID: {d.id}")
            else:
                print("No devices found in the database at all.")
            return

        print(f"📱 Found {len(devices)} device(s) for user {user_id}. Sending test notification...")

        for device in devices:
            try:
                # Same payload structure as worker_notifications.py
                message = messaging.Message(
                    data={
                        "type": "jobs",
                        "count": "1",
                        "latestJobId": "9999",
                        "navigate": "/others",
                        "timestamp": datetime.utcnow().isoformat(),
                        "version": "1",
                        "isTest": "true"
                    },
                    token=device.fcm_token,
                )
                
                # Include notification payload for OS-level display when backgrounded
                message.notification = messaging.Notification(
                    title="Test Notification",
                    body="This is a test notification from the admin script."
                )

                response = messaging.send(message)
                print(f"✅ Successfully sent test notification to device {device.id}: {response}")
            except Exception as e:
                print(f"❌ Failed to send to device {device.id}: {e}")
                
    finally:
        db.close()

if __name__ == "__main__":
    target_user = 1
    if len(sys.argv) > 1:
        try:
            target_user = int(sys.argv[1])
        except ValueError:
            print("Invalid user ID provided. Using default (1).")
            
    send_test_notification(target_user)
