from app.services.user_data import get_user_data
from app.services.context_builder import build_context
from app.services.email_generator import generate_email
from app.services.email_sender import send_email


def process_email_job(db, job, user_id, send_after_generate=True):
    try:
        from app.models.user import User
        from app.models.google_account import GoogleAccount
        from app.core.encryption import decrypt_value

        user = db.get(User, user_id)
        if not user:
            return False

        # ✅ CHECK: User must have a GROQ API key configured
        if not user.groq_api_key:
            print(f"🚫 User {user.id} has no GROQ API key configured.")
            job.status = "failed"
            job.generated_subject = "GROQ API Key Required"
            job.generated_body = (
                "You haven't added your GROQ API key yet. "
                "Go to Settings → GROQ API Key, visit https://console.groq.com/keys to get a free key, "
                "then paste it in AutoApply AI to enable AI-powered email generation."
            )
            db.commit()
            return False

        # Decrypt the key — never log or expose this value
        try:
            groq_api_key = decrypt_value(user.groq_api_key)
        except Exception:
            print(f"🚫 User {user.id} GROQ key decryption failed.")
            job.status = "failed"
            job.generated_subject = "API Key Error"
            job.generated_body = (
                "Your GROQ API key could not be read. Please re-enter it in Settings → GROQ API Key."
            )
            db.commit()
            return False

        # ✅ CHECK: Gmail must be connected to send
        google = db.query(GoogleAccount).filter(GoogleAccount.user_id == user_id).first()
        if not google or not google.access_token:
            print(f"🚫 User {user.id} has no Gmail connected. Skipping email generation.")
            job.status = "failed"
            job.generated_subject = "Gmail Connection Required"
            job.generated_body = (
                "Gmail connection is required to generate and send emails. "
                "Please connect your Gmail account in Settings."
            )
            db.commit()
            return False

        # ✅ GENERATE EMAIL using user's own (decrypted) GROQ key ONLY if not already generated
        user_data = get_user_data(db, user_id)
        
        if job.generated_subject and job.generated_body:
            subject = job.generated_subject
            body = job.generated_body
            # Clear key since it's not used
            del groq_api_key
        else:
            context = build_context(user_data, job.message_text)
            email = generate_email(context, job.message_text, groq_api_key)

            # Immediately clear from memory after use
            del groq_api_key

            subject = email.get("subject")
            body = email.get("body")

            # ✅ PERSIST generated content immediately so frontend can show it
            job.generated_subject = subject
            job.generated_body = body
            db.commit()
            db.refresh(job)

        # ✅ SEND EMAIL (only if send_after_generate is True)
        if send_after_generate and job.emails and len(job.emails) > 0:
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
        elif not send_after_generate:
            # Generate only — content already saved above; keep status as pending
            job.status = "pending"
            db.commit()
            return True
        else:
            success = False

        # ✅ UPDATE STATUS (generated_subject/body already saved above)
        if success:
            job.status = "sent"
        else:
            job.status = "pending"

        db.commit()

        return success

    except ValueError as e:
        if str(e) == "REVOKE_GROQ_KEY":
            print("❌ Invalid GROQ key or quota exceeded. Revoking key for user", user_id)
            user = db.get(User, user_id)
            if user:
                user.groq_api_key = None
            job.status = "pending"
            job.generated_subject = "Action Required: Invalid GROQ API Key"
            job.generated_body = "Your GROQ API Key has expired, is invalid, or has reached its quota limit. The key has been automatically removed. Please go to Settings to add a new, valid GROQ API key to resume AI generation."
            db.commit()
            return False
        
        print("ERROR:", e)
        job.status = "pending"
        db.commit()
        return None

    except Exception as e:
        print("ERROR:", e)
        job.status = "pending"
        db.commit()
        return None