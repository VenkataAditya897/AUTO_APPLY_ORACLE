import os
import json
import asyncio
from utils import save_limited_json

from dotenv import load_dotenv
from telethon import TelegramClient
from datetime import datetime, timedelta

from state_manager import (
    get_last_message_id,
    save_last_message_id
)

from freshershunt_extractor import (
    extract_freshershunt_links
)
load_dotenv()

API_ID = int(os.getenv("TELEGRAM_API_ID"))
API_HASH = os.getenv("TELEGRAM_API_HASH")

CHANNEL = os.getenv("CHANNEL_USERNAME")

OUTPUT_FILE = "data/extracted_links.json"



def save_links(data):

    os.makedirs("data", exist_ok=True)

    existing = []

    if os.path.exists(OUTPUT_FILE):

        with open(
            OUTPUT_FILE,
            "r",
            encoding="utf-8"
        ) as f:

            try:
                existing = json.load(f)
            except:
                pass

    merged = existing + data

    save_limited_json(
        OUTPUT_FILE,
        merged
    )

async def scrape_channel():

    client = TelegramClient(
        "telegram_session",
        API_ID,
        API_HASH
    )

    await client.start()

    print(f"Connected to {CHANNEL}")

    last_message_id = get_last_message_id()

    print(f"Last Message ID: {last_message_id}")

    max_message_id = last_message_id

    links_found = []

    # FIRST RUN
    if last_message_id == 0:

        four_days_ago = datetime.utcnow() - timedelta(days=4)

        async for msg in client.iter_messages(CHANNEL):

            if msg.date.replace(tzinfo=None) < four_days_ago:
                break

            if msg.id > max_message_id:
                max_message_id = msg.id

            links = extract_freshershunt_links(
                msg.message
            )

            if links:

                links_found.append({
                    "message_id": msg.id,
                    "date": str(msg.date),
                    "links": links
                })

    else:

        async for msg in client.iter_messages(
            CHANNEL,
            min_id=last_message_id
        ):

            if msg.id > max_message_id:
                max_message_id = msg.id

            links = extract_freshershunt_links(
                msg.message
            )

            if links:

                links_found.append({
                    "message_id": msg.id,
                    "date": str(msg.date),
                    "links": links
                })

    save_last_message_id(max_message_id)

    save_links(links_found)

    print(f"Messages Processed: {len(links_found)}")
    print(f"Latest Message ID: {max_message_id}")

    await client.disconnect()


if __name__ == "__main__":
    asyncio.run(scrape_channel())