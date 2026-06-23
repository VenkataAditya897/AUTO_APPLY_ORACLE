import re
import requests
from bs4 import BeautifulSoup

from app.scrapers.telegram_base import BaseTelegramScraper
from app.models.scraped_jobs import ScrapedJob
from app.models.scraper_failures import ScraperFailure
from app.services.message_ingestion import process_incoming_message

class FreshersoffcampusScraper(BaseTelegramScraper):
    source_name = "freshersoffcampus"
    target_channel = "freshersoffcampus"

    def extract_article_links(self, text):
        if not text:
            return []
        
        urls = re.findall(r'https?://[^\s]+', text)
        filtered = []
        
        BLOCKED_DOMAINS = [
            "whatsapp.com",
            "t.me"
        ]
        
        for url in urls:
            url_lower = url.lower()
            if any(domain in url_lower for domain in BLOCKED_DOMAINS):
                continue
            filtered.append(url)
            
        return list(dict.fromkeys(filtered))

    def resolve_apply_links(self, article_url):
        try:
            response = requests.get(
                article_url,
                headers={
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
                },
                timeout=30
            )
            response.raise_for_status()
            soup = BeautifulSoup(response.text, "lxml")

            apply_links = []
            for strong in soup.find_all("strong"):
                text = strong.get_text(strip=True).lower()
                if "apply link" not in text:
                    continue

                parent = strong.parent
                anchors = parent.find_all("a", href=True)
                for a in anchors:
                    href = a["href"].strip()
                    if href.startswith("http"):
                        apply_links.append(href)

            return list(dict.fromkeys(apply_links))
        except Exception:
            return []

    async def process_message(self, msg, db, eligible_users):
        article_links = self.extract_article_links(msg.text)
        if not article_links:
            return 0, 0, 0
            
        inserted, duplicates, failures = 0, 0, 0
        
        for article_url in article_links:
            final_apply_links = self.resolve_apply_links(article_url)
            
            if not final_apply_links:
                # Track failure just like offcampusjobs4u
                failure = ScraperFailure(
                    source=self.source_name,
                    job_page=article_url,
                    reason="No valid apply link found"
                )
                db.add(failure)
                db.commit()
                failures += 1
                continue
                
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

                    message_text = f"{msg.text}\n\nApply Here:\n{final_apply_link}"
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
                
        return inserted, duplicates, failures
