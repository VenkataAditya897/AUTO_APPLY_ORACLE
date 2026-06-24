from app.services.user_data import get_user_data
from app.services.context_builder import build_context
from app.services.linkedin_generator import generate_linkedin_message


def extract_name_from_link(links):
    if not links:
        return None

    for link in links:
        if "linkedin.com/in/" in link:
            try:
                slug = link.split("/in/")[1].split("/")[0]
                name = slug.replace("-", " ").title()
                return name
            except Exception:
                return None
    return None


def process_linkedin_job(db, job, user_id):
    try:
        from app.models.user import User
        from app.core.encryption import decrypt_value

        user = db.get(User, user_id)
        if not user:
            return False

        # ✅ CHECK: User must have a GROQ API key configured
        if not user.groq_api_key:
            print(f"🚫 User {user.id} has no GROQ API key configured.")
            job.status = "failed"
            job.linkedin_message = (
                "GROQ API Key Required: Go to Settings → GROQ API Key to add your free key from https://console.groq.com/keys"
            )
            db.commit()
            return False

        # Decrypt the key — never log or expose this value
        try:
            groq_api_key = decrypt_value(user.groq_api_key)
        except Exception:
            print(f"🚫 User {user.id} GROQ key decryption failed.")
            job.status = "failed"
            job.linkedin_message = (
                "Your GROQ API key could not be read. Please re-enter it in Settings → GROQ API Key."
            )
            db.commit()
            return False

        user_data = get_user_data(db, user_id)
        context = build_context(user_data, job.message_text)
        name = extract_name_from_link(job.links)

        message = generate_linkedin_message(context, job.message_text, groq_api_key, name)

        # Immediately clear from memory after use
        del groq_api_key

        # ✅ STORE IN DB
        job.linkedin_message = message
        job.status = "pending"

        db.commit()
        print(f"💼 LinkedIn message generated (pending)")

        return True

    except ValueError as e:
        if str(e) == "REVOKE_GROQ_KEY":
            print("❌ Invalid GROQ key or quota exceeded. Revoking key for user", user_id)
            if user:
                user.groq_api_key = None
            job.status = "failed"
            job.linkedin_message = "Your GROQ API Key has expired, is invalid, or has reached its quota limit. Please add a new key in Settings."
            db.commit()
            return False
        
        print("ERROR:", e)
        job.status = "failed"
        db.commit()
        return False

    except Exception as e:
        print("ERROR:", e)
        job.status = "failed"
        db.commit()
        return False