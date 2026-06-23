import os
import sys
from telethon.sync import TelegramClient
from dotenv import load_dotenv

# Ensure we can load .env from the backend-server root
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.append(BACKEND_DIR)
load_dotenv(os.path.join(BACKEND_DIR, ".env"))

API_ID = os.getenv("TELEGRAM_API_ID")
API_HASH = os.getenv("TELEGRAM_API_HASH")

if not API_ID or not API_HASH:
    print("❌ ERROR: Please set TELEGRAM_API_ID and TELEGRAM_API_HASH in your .env file.")
    sys.exit(1)

SESSION_DIR = os.path.join(BACKEND_DIR, "sessions")
os.makedirs(SESSION_DIR, exist_ok=True)

def login():
    phone_number = input("Enter the phone number for the shared scraper session (e.g., +918978057144): ").strip()
    if not phone_number:
        print("Phone number is required.")
        return

    session_name = f"user_{phone_number}"
    session_path = os.path.join(SESSION_DIR, session_name)
    
    # Check if session already exists
    if os.path.exists(f"{session_path}.session"):
        print(f"✅ Shared session already exists at {session_path}.session")
        print("Skipping login. All Telegram scrapers will use this session automatically.")
        return
        
    print(f"\nLogging in to generate shared session: {session_name}...")
    
    # Telethon automatically appends .session to the path
    client = TelegramClient(session_path, int(API_ID), API_HASH)
    
    # This will prompt for OTP in the terminal if not authorized
    client.start(phone=phone_number)
    
    if client.is_user_authorized():
        print(f"✅ Successfully generated and authorized shared session: {session_path}.session")
        print("All future Telegram scrapers will automatically use this session.")
    else:
        print(f"❌ Failed to authorize session.")
        
    client.disconnect()

if __name__ == "__main__":
    print("=" * 50)
    print(" SHARED TELEGRAM SCRAPER LOGIN UTILITY")
    print("=" * 50)
    login()
