import asyncio
import subprocess

from telegram_scraper import scrape_channel


async def run():

    print("\nSTEP 1")
    print("Telegram Scraping")

    await scrape_channel()

    print("\nSTEP 2")
    print("Resolving Links")

    subprocess.run(
        ["python", "resolve_all.py"],
        check=True
    )

    print("\nSTEP 3")
    print("Sending To Telegram")

    subprocess.run(
        ["python", "-c",
         "from telegram_sender import push_resolved_jobs; push_resolved_jobs()"],
        check=True
    )

    print("\nDONE")


if __name__ == "__main__":
    asyncio.run(run())