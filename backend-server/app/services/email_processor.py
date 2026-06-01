from app.services.user_data import get_user_data
from app.services.context_builder import build_context
from app.services.email_generator import generate_email
from app.services.email_sender import send_email

def process_email_job(db, job, user_id):
    try:
        user_data = get_user_data(db, user_id)

        context = build_context(user_data, job.message_text)

        email = generate_email(context, job.message_text)

        subject = email.get("subject")
        body = email.get("body")
        
        # ✅ QUOTA CHECK
        from app.models.user import User
        from datetime import datetime, timezone
        import calendar

        user = db.get(User, user_id)
        if not user:
            return False

        # Reset monthly count if a new month has started
        now = datetime.now(timezone.utc)
        if user.last_reset_date:
            # simple check: if month/year are different
            if user.last_reset_date.month != now.month or user.last_reset_date.year != now.year:
                user.applications_sent_this_month = 0
                user.last_reset_date = now
                db.commit()

        # Enforce limits
        can_send = True
        if user.plan == 'TRIAL':
            if (user.total_trial_applications_sent or 0) >= 100:
                print(f"🚫 User {user.id} trial quota exceeded (100). Downgrading to FREE.")
                user.plan = 'FREE'
                can_send = False
        
        if user.plan == 'FREE':
            if (user.applications_sent_this_month or 0) >= 5:
                print(f"🚫 User {user.id} FREE monthly quota exceeded (5).")
                can_send = False
                
        if user.plan == 'PRO':
            if (user.applications_sent_this_month or 0) >= 150:
                print(f"🚫 User {user.id} PRO monthly quota exceeded (150).")
                can_send = False

        if not can_send:
            job.status = "failed"
            job.generated_subject = "Quota Exceeded"
            job.generated_body = "You have reached the limit of your current plan. Please upgrade to Pro to send more applications."
            db.commit()
            return False

        # ✅ SEND EMAIL
        if job.emails and len(job.emails) > 0:
            profile = user_data.get("profile")
            resume_path = profile.resume_url if profile else None

            success = send_email(
                db,
                user_id,
                job.emails[0],
                subject,
                body,
                attachment_path=resume_path
            )
        else:
            success = False

        # ✅ UPDATE STATUS & USAGE
        if success:
            job.status = "sent"
            # Update user quotas
            user.total_trial_applications_sent = (user.total_trial_applications_sent or 0) + 1
            user.applications_sent_this_month = (user.applications_sent_this_month or 0) + 1
        else:
            job.status = "pending"

        job.generated_subject = subject
        job.generated_body = body

        db.commit()

        return success

    except Exception as e:
        print("ERROR:", e)
        job.status = "pending"
        db.commit()
        return None