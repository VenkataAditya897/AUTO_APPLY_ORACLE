
from app.core.db import SessionLocal
from app.models.job import Job
from app.services.email_processor import process_email_job
from app.queue import pop_job, push_job
from app.notify import notify_frontend
from app.services.notification_service import NotificationService
import time
print("📧 Email Worker Started...")

while True:
    job_data = pop_job("email")

    if not job_data:
        time.sleep(1)
        continue

    job_id = job_data["job_id"]

    db = SessionLocal()

    try:
        job = db.get(Job, job_id)

        if job:
            print(f"📤 Processing job {job_id}")
            send_after_generate = job_data.get("send_after_generate", True)
            success = process_email_job(db, job, job.user_id, send_after_generate=send_after_generate)

            if success == "generated_only":
                print(f"📝 Job {job.id} generated (fallback to pending due to missing Gmail)")
                # Status already set to pending in process_email_job
                notify_frontend(job.user_id)
                NotificationService.enqueue_job(job.user_id, job.id)
            elif success:
                if send_after_generate:
                    # Email was generated AND sent — mark as sent
                    print(f"✅ Job {job.id} sent")
                    job.status = "sent"
                else:
                    # Email was generated only — keep status as pending, content is ready
                    print(f"📝 Job {job.id} generated (pending manual send)")
                db.commit()
                notify_frontend(job.user_id)
                NotificationService.enqueue_job(job.user_id, job.id)
            else:
                if job.status == "failed":
                    print(f"❌ Job {job.id} failed permanently")
                    db.commit()
                    notify_frontend(job.user_id)
                    NotificationService.enqueue_job(job.user_id, job.id)
                else:
                    job.retry_count = (job.retry_count or 0) + 1
                    db.commit()

                    if job.retry_count < 3:
                        print(f"🔁 Retrying job {job.id}")

                        push_job({
                            "job_id": job.id,
                            "type": "email",
                            "send_after_generate": send_after_generate
                        })
                    else:
                        print(f"❌ Job {job.id} failed")
                        notify_frontend(job.user_id)
                        NotificationService.enqueue_job(job.user_id, job.id)


    except Exception as e:
        print("❌ Email worker error:", e)

    finally:
        db.close()