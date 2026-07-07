import time
from app.queue import r as redis_client

class NotificationService:
    @staticmethod
    def enqueue_job(user_id: int, job_id: int):
        """
        Enqueues a job for FCM notification.
        Uses a 15-second batching window.
        """
        if not redis_client:
            print("WARNING: Redis not available. Skipping notification enqueue.")
            return

        pending_key = f"notifications:pending:{user_id}"
        timer_key = "notifications:timers"

        try:
            # Add the job to the user's pending set
            redis_client.sadd(pending_key, job_id)

            # Set the timer for 15 seconds from now ONLY IF it doesn't exist
            # ZADD with NX option ensures the score is only set if the member is not already in the sorted set
            execution_time = int(time.time()) + 15
            redis_client.zadd(timer_key, {str(user_id): execution_time}, nx=True)
            print(f"🔔 Notification queued for user {user_id}, job {job_id}")
        except Exception as e:
            print(f"ERROR: Failed to enqueue notification for user {user_id}: {e}")

    @staticmethod
    def notify_admin_new_user(email: str):
        """
        Sends an instant push notification to the admin (user_id=1) 
        when a new user signs up.
        """
        import os
        from app.models.device import Device
        from app.core.db import SessionLocal
        
        try:
            import firebase_admin
            from firebase_admin import credentials, messaging
        except ImportError:
            return

        db = SessionLocal()
        try:
            devices = db.query(Device).filter_by(user_id=1).all()
            if not devices:
                return
                
            firebase_cred_path = os.getenv("FIREBASE_CREDENTIALS")
            if not firebase_admin._apps:
                try:
                    if firebase_cred_path and os.path.exists(firebase_cred_path):
                        cred = credentials.Certificate(firebase_cred_path)
                        firebase_admin.initialize_app(cred)
                    else:
                        firebase_admin.initialize_app()
                except Exception as e:
                    print(f"Firebase Init Error: {e}")
                    return
                    
            for device in devices:
                try:
                    message = messaging.Message(
                        data={
                            "type": "new_user",
                            "email": email,
                            "navigate": "/admin"
                        },
                        token=device.fcm_token,
                    )
                    message.notification = messaging.Notification(
                        title="New User Signup! 🎉",
                        body=f"{email} just joined the platform."
                    )
                    messaging.send(message)
                except Exception as e:
                    print(f"FCM Admin Send Error: {e}")
        except Exception as e:
            print(f"FCM Admin DB Error: {e}")
        finally:
            db.close()
