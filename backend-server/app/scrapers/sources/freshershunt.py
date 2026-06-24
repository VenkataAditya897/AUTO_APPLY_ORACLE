import re
import requests
from bs4 import BeautifulSoup

from app.scrapers.telegram_base import BaseTelegramScraper
from app.scrapers.resolvers.resolver import resolve_apply_links
from app.models.scraped_jobs import ScrapedJob

URL_REGEX = r'https?://[^\s]+'

BLOCKED_PATTERNS = [
    "youtube.com",
    "youtu.be",
    "t.me",
    "telegram.me",
    "instagram.com",
    "openinapp.co",
    "/WhatsApp",
    "whatsapp",
]
BLOCKED_EXACT_PATHS = [
    "/pro",
    "/free-resume-ats-checker/"
]
from app.models.scraper_failures import ScraperFailure
from app.services.message_ingestion import process_incoming_message
from app.services.source_registry import SourceRegistry

class FreshershuntScraper(BaseTelegramScraper):
    source_name = "freshershunt"
    target_channel = "freshershunt"

    def extract_article_links(self, text):
        if not text:
            return []

        urls = re.findall(URL_REGEX, text)

        result = []

        for url in urls:

            lower = url.lower()

            if any(
                pattern.lower() in lower
                for pattern in BLOCKED_PATTERNS
            ):
                continue

            if any(
                lower.endswith(path.lower())
                for path in BLOCKED_EXACT_PATHS
            ):
                continue

            if "freshershunt.in" in lower:
                result.append(url)

        return list(dict.fromkeys(result))



    async def process_message(self, msg, db, eligible_users):
        article_links = self.extract_article_links(msg.text)
        if not article_links:
            return 0, 0, 0
            
        inserted, duplicates, failures = 0, 0, 0
        
        for article_url in article_links:
            if SourceRegistry.is_processed(db, article_url):
                print(f"[SKIP] Source already processed/resolved/deleted: {article_url}")
                continue

            result = resolve_apply_links(article_url)
            
            if not result.get("success") or not result.get("apply_links"):
                failure = ScraperFailure(
                    source=self.source_name,
                    job_page=article_url,
                    reason=result.get("error") or "No valid apply link found"
                )
                db.add(failure)
                db.commit()
                failures += 1
                SourceRegistry.mark_processed(db, article_url, status="failed")
                continue
                
            final_apply_links = result.get("apply_links", [])
            for final_apply_link in final_apply_links:
                # Deduplicate ONLY on apply_link
                existing = db.query(ScrapedJob).filter(ScrapedJob.apply_link == final_apply_link).first()
                if existing:
                    print(f"[SKIP] Apply link already exists: {final_apply_link}")
                    duplicates += 1
                    continue
                    
                print(f"[NEW] Found apply link: {final_apply_link}")
                try:
                    scraped_job = ScrapedJob(
                        source=self.source_name,
                        title=f"Telegram Post {msg.id}",
                        job_page=article_url,
                        apply_link=final_apply_link,
                        status="success"
                    )
                    db.add(scraped_job)
                    db.commit()
                    db.refresh(scraped_job)
                    inserted += 1

                    message_text = final_apply_link
                    process_incoming_message(
                        db=db,
                        text=message_text,
                        source=self.source_name,
                        eligible_users=eligible_users,
                        telegram_id=msg.id,
                        user_id=1,
                        source_type="scraper"
                    )
                except Exception as e:
                    print(f"[ERROR] DB/Ingestion failed for {final_apply_link}: {e}")
                    failures += 1
            
            SourceRegistry.mark_processed(db, article_url, status="success")
                
        return inserted, duplicates, failures
