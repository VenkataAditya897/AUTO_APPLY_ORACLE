import os
from dotenv import load_dotenv

load_dotenv()


def get_env(key: str):
    value = os.getenv(key)
    if not value:
        raise ValueError(f"❌ Missing required env variable: {key}")
    return value


def get_env_optional(key: str, default: str = "") -> str:
    return os.getenv(key, default)


# ---------------- REQUIRED ----------------
DATABASE_URL = get_env("DATABASE_URL")
TELEGRAM_API_ID = int(get_env("TELEGRAM_API_ID"))
TELEGRAM_API_HASH = get_env("TELEGRAM_API_HASH")

# ---------------- OPTIONAL ----------------
# GROQ_API_KEY is only needed for the form autofill service (server-side).
# Email and LinkedIn AI generation uses per-user keys stored encrypted in DB.
GROQ_API_KEY = get_env_optional("GROQ_API_KEY")
SCRAPER_API_KEY = get_env("SCRAPER_API_KEY")