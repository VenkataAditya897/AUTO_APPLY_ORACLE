import os
import glob
import asyncio
from datetime import datetime, timezone, timedelta
from telethon import TelegramClient
from dotenv import load_dotenv

from app.core.db import SessionLocal
from app.models.scraped_jobs import ScrapedJob
from app.models.scraper_failures import ScraperFailure
from app.models.scraper_runs import ScraperRun
from app.models.user import User
from app.services.message_ingestion import process_incoming_message
from app.services.source_registry import SourceRegistry
from app.scrapers.base import BaseScraper

load_dotenv()

API_ID = os.getenv("TELEGRAM_API_ID")
API_HASH = os.getenv("TELEGRAM_API_HASH")

def get_shared_session_path():
    """Finds the shared Telegram session to be used by all scrapers."""
    session_dir = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 
        "sessions"
    )
    
    # Specifically look for user_+918978057144.session as requested
    specific_session = os.path.join(session_dir, "user_+918978057144.session")
    if os.path.exists(specific_session):
        return specific_session.replace(".session", "")

    # Fallback: Find any session matching user_*.session
    session_files = glob.glob(os.path.join(session_dir, "user_*.session"))
    if session_files:
        return session_files[0].replace(".session", "")

    # Default fallback path
    return os.path.join(session_dir, "user_+918978057144")

def indian_time() -> str:
    """Return current IST time as a readable string."""
    ist = timezone(timedelta(hours=5, minutes=30))
    return datetime.now(ist).strftime("%d %b %Y, %I:%M %p IST")

class BaseTelegramScraper(BaseScraper):
    """
    Centralized architecture for Telegram-based scrapers.
    Child classes only need to specify 'source_name' and 'target_channel'.
    """
    source_name = "unknown"
    target_channel = "unknown"

    def run(self):
        db = SessionLocal()
        try:
            asyncio.run(self._run_scraper_async(db))
        except Exception as e:
            print(f"[ERROR] Fatal error in {self.source_name}: {e}")
        finally:
            db.close()

    async def _run_scraper_async(self, db):
        run = ScraperRun(scraper_name=self.source_name)
        db.add(run)
        db.commit()
        db.refresh(run)

        inserted, duplicates, failures = await self.scrape_messages(db)

        run.total_found = inserted + duplicates + failures
        run.inserted = inserted
        run.duplicates = duplicates
        run.failures = failures
        run.completed_at = datetime.utcnow()
        db.commit()

    async def scrape_messages(self, db):
        print("=" * 55)
        print(f"  Scraping Telegram: {self.target_channel}  |  {indian_time()}")
        print("=" * 55)

        if not API_ID or not API_HASH:
            print("[ERROR] TELEGRAM_API_ID or TELEGRAM_API_HASH missing in .env.")
            return 0, 0, 1

        session_path = get_shared_session_path()
        client = TelegramClient(session_path, int(API_ID), API_HASH)
        
        inserted = 0
        duplicates = 0
        failures = 0
        
        await client.connect()
        if not await client.is_user_authorized():
            print(f"[ERROR] Session at '{session_path}' is not authorized. Please run the login script.")
            await client.disconnect()
            return 0, 0, 1

        try:
            messages = await client.get_messages(self.target_channel, limit=50)
            
            all_users = db.query(User).all()
            eligible_users = [
                u for u in all_users if getattr(u, "is_eligible_for_jobs", True)
            ]

            for msg in reversed(messages):
                if not msg.text:
                    continue
                
                i, d, f = await self.process_message(msg, db, eligible_users)
                inserted += i
                duplicates += d
                failures += f
                    
        except Exception as e:
            print(f"[ERROR] Telegram scraping failed for {self.target_channel}: {e}")
            failure = ScraperFailure(
                source=self.source_name,
                job_page=f"channel:{self.target_channel}",
                reason=str(e)
            )
            db.add(failure)
            db.commit()
            failures += 1
        finally:
            await client.disconnect()

        print(f"\n  → Found {inserted} new, {duplicates} duplicate, {failures} failed.\n")
        return inserted, duplicates, failures

    async def process_message(self, msg, db, eligible_users):
        """
        Default message processing logic.
        Treats the Telegram message URL as both job_page and apply_link.
        Deduplicates based on job_page.
        Subclasses can override this to extract intermediary links and resolve final apply links.
        Returns: (inserted, duplicates, failures)
        """
        job_url = f"https://t.me/{self.target_channel}/{msg.id}"
        
        if SourceRegistry.is_processed(db, job_url):
            print(f"[SKIP] Source already processed/resolved/deleted: {job_url}")
            return 0, 1, 0

        existing = db.query(ScrapedJob).filter(
            ScrapedJob.job_page == job_url
        ).first()

        if existing:
            print(f"[SKIP] Already scraped message {msg.id}")
            return 0, 1, 0

        print(f"[NEW] Processing message {msg.id}")
        try:
            scraped_job = ScrapedJob(
                source=self.source_name,
                title=f"Telegram Post {msg.id}",
                job_page=job_url,
                apply_link=job_url,
                status="success"
            )

            db.add(scraped_job)
            db.commit()
            db.refresh(scraped_job)

            process_incoming_message(
                db=db,
                text=msg.text,
                source=self.source_name,
                eligible_users=eligible_users,
                telegram_id=msg.id,
                user_id=1,
                source_type="scraper"
            )
            SourceRegistry.mark_processed(db, job_url, status="success")
            return 1, 0, 0
        except Exception as e:
            print(f"[ERROR] Failed to process message {msg.id}: {e}")
            SourceRegistry.mark_processed(db, job_url, status="failed")
            return 0, 0, 1
