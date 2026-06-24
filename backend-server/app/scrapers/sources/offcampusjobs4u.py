import requests
from bs4 import BeautifulSoup
from datetime import datetime, timezone, timedelta
import re
from app.core.db import SessionLocal

from app.models.scraped_jobs import ScrapedJob
from app.models.scraper_failures import ScraperFailure
from app.models.scraper_runs import ScraperRun
from app.models.user import User

from app.services.message_ingestion import process_incoming_message
from app.services.source_registry import SourceRegistry

from app.scrapers.base import BaseScraper

# ─────────────────────────────────────────────
# CONFIG
# ─────────────────────────────────────────────

WEBSITE = "https://offcampusjobs4u.com/"



HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}


BAD_DOMAINS = [
    "offcampusjobs4u", "facebook", "twitter",
    "instagram", "telegram", "youtube", "whatsapp",
    "instamojo", "bit.ly", "tinyurl",
]

ATS_KEYWORDS = [
    "greenhouse", "lever", "workday", "ashby",
    "smartrecruiters", "myworkdayjobs",
    "peoplestrong", "wd501", "wd1", "wd3", "wd5",
    "taleo", "icims", "successfactors", "breezy",
    "recruitee", "gohire", "keka", "darwinbox",
    "foundit", "naukri", "instahyre",
]

APPLY_KEYWORDS = [
    ("click here to apply", 45),  # ADD THIS - very specific
    ("apply now", 30), ("apply", 20), ("register", 15),
    ("click here", 10), ("career", 8), ("internship", 5),
]


# ─────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────

def indian_time() -> str:
    """Return current IST time as a readable string."""
    ist = timezone(timedelta(hours=5, minutes=30))
    return datetime.now(ist).strftime("%d %b %Y, %I:%M %p IST")


class OffCampusJobs4UScraper(BaseScraper):

    source_name = "offcampusjobs4u"

    def run(self):

        db = SessionLocal()

        try:
            self._run_scraper(db)

        finally:
            db.close()
    def _run_scraper(self, db):

        run = ScraperRun(
            scraper_name=self.source_name
        )

        db.add(run)
        db.commit()
        db.refresh(run)

        new_links = scrape_main_links(db)

        run.total_found = len(new_links)

        inserted, duplicates, failures = extract_apply_links(
            db,
            new_links
        )

        run.inserted = inserted
        run.duplicates = duplicates
        run.failures = failures

        run.completed_at = datetime.utcnow()

        db.commit()
# ─────────────────────────────────────────────
# STEP 1 — Scrape homepage for new job links
# ─────────────────────────────────────────────

def scrape_main_links(db) -> list[str]:
    print("=" * 55)
    print(f"  Scraping homepage  |  {indian_time()}")
    print("=" * 55)

    try:
        response = requests.get(WEBSITE, headers=HEADERS, timeout=20)
        response.raise_for_status()
    except requests.RequestException as e:
        print(f"[ERROR] Homepage fetch failed: {e}")
        return []

    soup = BeautifulSoup(response.text, "html.parser")

    # Load already-seen URLs as a set for O(1) lookups
    
    new_links: list[str] = []

    for card in soup.select(".tdb_module_loop"):
        tag = card.select_one(".entry-title a")
        if not tag:
            continue
        url = tag.get("href", "").strip()
        if not url:
            continue

        if SourceRegistry.is_processed(db, url):
            print(f"[SKIP] Source already processed: {url}")
            continue

        existing = db.query(ScrapedJob).filter(
            ScrapedJob.job_page == url
        ).first()

        if existing:
            print(f"[SKIP] Already scraped: {url}")
            continue
        new_links.append(url)
        print(f"  [NEW]  {url}")

    # Persist seen-set (no size cap — it's just URLs, stays small)
    # Keep only the most recent 200 seen URLs to avoid missing re-listed jobs
    print(f"\n  → {len(new_links)} new link(s) found.\n")
    return new_links


# ─────────────────────────────────────────────
# STEP 2 — Visit each job page, extract apply link
# ─────────────────────────────────────────────

def _score_anchor(href: str, text: str) -> int:
    """Return a relevance score for a candidate apply link."""
    combined = f"{text} {href}".lower()

    # Skip junk domains
    if any(bad in href.lower() for bad in BAD_DOMAINS):
        return -1

    score = 0
    for keyword, pts in APPLY_KEYWORDS:
        if keyword in combined:
            score += pts

    # External link bonus
    if "offcampusjobs4u.com" not in href:
        score += 25

    # Known ATS bonus
    if any(ats in href.lower() for ats in ATS_KEYWORDS):
        score += 40

    return score


def extract_apply_links(db, job_links: list[str]):
    """
    For each job page URL, find the best apply link.
    Returns (newly_extracted, newly_failed) — both are lists.
    """
    inserted = 0
    duplicates = 0
    failures = 0
    

    # Quick-lookup sets to avoid duplicates
    

   

    for job_page in job_links:
        if SourceRegistry.is_processed(db, job_page):
            print(f"[SKIP] Source already processed: {job_page}")
            continue

        print(f"\n  Processing: {job_page}")

        try:
            resp = requests.get(job_page, headers=HEADERS, timeout=15)
            resp.raise_for_status()
            final_url = resp.url

            soup  = BeautifulSoup(resp.text, "html.parser")
            # AFTER

            raw_title = soup.title.text.strip() if soup.title else "Untitled Job"
            # Strip " - OffCampusJobs4u.com" and similar suffixes
            title = re.sub(
                r'\s*[-|–]\s*offcampusjobs4u\.com.*$',
                '',
                raw_title,
                flags=re.IGNORECASE
            ).strip() or "Untitled Job"

            best_link  = None
            best_score = 0

            for a in soup.find_all("a", href=True):
                href = a.get("href", "").strip()
                href = requests.compat.urljoin(final_url, href)

                if not href or href.startswith(("#", "javascript:", "mailto:")):
                    continue

                text  = a.get_text(" ", strip=True).lower()
                score = _score_anchor(href, text)

                if score > best_score:
                    best_score = score
                    best_link  = href


            if best_link and best_score >= 20:

                existing_job = db.query(ScrapedJob).filter(
                    ScrapedJob.apply_link == best_link
                ).first()

                if existing_job:
                    print(f"[SKIP] Apply link already exists: {best_link}")
                    duplicates += 1
                    SourceRegistry.mark_processed(db, job_page, status="success")

                    continue

                print(f"[FOUND] score={best_score} {best_link}")

                scraped_job = ScrapedJob(
                    source="offcampusjobs4u",
                    title=title,
                    job_page=job_page,
                    apply_link=best_link,
                    status="success"
                )

                db.add(scraped_job)
                db.commit()
                db.refresh(scraped_job)
                inserted += 1

                all_users = db.query(User).all()

                eligible_users = [
                    u for u in all_users
                    if getattr(u, "is_eligible_for_jobs", True)
                ]

                message_text = f"""
            {title}

            Apply Here:
            {best_link}
            """

                process_incoming_message(
                    db=db,
                    text=message_text,
                    source="offcampusjobs4u",
                    eligible_users=eligible_users,
                    telegram_id=None,
                    user_id=1,
                    source_type="scraper"
                )
                SourceRegistry.mark_processed(db, job_page, status="success")
            else:

                print(f"[FALLBACK] score={best_score} {job_page}")

                failure = ScraperFailure(
                    source="offcampusjobs4u",
                    job_page=job_page,
                    reason="No valid apply link found"
                )

                db.add(failure)
                db.commit()
                failures += 1
                SourceRegistry.mark_processed(db, job_page, status="failed")
            

            

        except requests.RequestException as e:

            print(f"[ERROR] {e}")

            failure = ScraperFailure(
                source="offcampusjobs4u",
                job_page=job_page,
                reason=str(e)
            )

            db.add(failure)
            db.commit()
            failures += 1
            SourceRegistry.mark_processed(db, job_page, status="failed")
    return inserted, duplicates, failures

    

