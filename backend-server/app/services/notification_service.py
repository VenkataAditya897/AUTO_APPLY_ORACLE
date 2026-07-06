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
