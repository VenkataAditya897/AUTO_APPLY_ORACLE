import os
import glob
from telethon import TelegramClient
from dotenv import load_dotenv

load_dotenv()

API_ID = os.getenv("TELEGRAM_API_ID")
API_HASH = os.getenv("TELEGRAM_API_HASH")

class TelegramBase:
    def __init__(self):
        # We look for the sessions directory right here in Z_techrise
        session_dir = os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            "sessions"
        )
        
        # Ensure it exists
        os.makedirs(session_dir, exist_ok=True)
        
        sessions = glob.glob(
            os.path.join(session_dir, "*.session")
        )

        if not sessions:
            raise Exception(
                f"No session found in {session_dir}. You need to authorize first or place a .session file there."
            )

        session_path = sessions[0].replace(".session", "")

        self.client = TelegramClient(
            session_path,
            int(API_ID),
            API_HASH
        )

    async def connect(self):
        print("Connecting to Telegram...")
        await self.client.connect()
        if not await self.client.is_user_authorized():
            raise Exception("Session not authorized.")
        print("Connected.")

    async def disconnect(self):
        await self.client.disconnect()
        print("Disconnected.")

    async def get_latest_messages(self, channel, limit=10):
        entity = await self.client.get_entity(channel)
        print("Channel found:", channel)
        messages = await self.client.get_messages(entity, limit=limit)
        print(f"Fetched {len(messages)} messages")
        return messages
