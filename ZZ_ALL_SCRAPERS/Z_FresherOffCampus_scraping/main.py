import asyncio
import subprocess
import sys

from telegram_scraper import scrape_channel
from telegram_sender import (
    push_resolved_jobs
)

async def run():

    print("\nSTEP 1")
    print("Telegram Scraping")

    await scrape_channel()

    print("\nSTEP 2")
    print("Resolving Links")

    subprocess.run(
        [sys.executable, "resolve_all.py"],
        check=True
    )

    print("\nSTEP 3")
    print("Sending To Telegram")


    print("\nDONE")


if __name__ == "__main__":
    asyncio.run(run())