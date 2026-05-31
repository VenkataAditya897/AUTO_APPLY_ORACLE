import requests
from bs4 import BeautifulSoup
import json
import os
import time
from datetime import datetime, timezone, timedelta
from telegram_sender import push_jobs_to_telegram
import re

# ─────────────────────────────────────────────
# CONFIG
# ─────────────────────────────────────────────

WEBSITE = "https://offcampusjobs4u.com/"

STORAGE_FILE   = "scraped_links.json"    # seen job-page URLs (dedup)
APPLY_FILE     = "apply_links.json"      # stack of job objects  (max 150)
FAILED_FILE    = "failed_links.json"     # stack of failed URLs  (max 150)

STACK_LIMIT    = 150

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


def load_json(path: str, default):
    """Load JSON from path; return default if missing or corrupt."""
    if not os.path.exists(path):
        return default
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, OSError):
        print(f"[WARN] Could not read {path}, starting fresh.")
        return default


def save_json(path: str, data) -> None:
    """Atomically write JSON (write to tmp, then rename)."""
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    os.replace(tmp, path)


def push_stack(stack: list, item, limit: int = STACK_LIMIT) -> list:
    """
    Stack with capped size.
    New items go to the FRONT; oldest items fall off the END.
    """
    stack.insert(0, item)
    return stack[:limit]


# ─────────────────────────────────────────────
# STEP 1 — Scrape homepage for new job links
# ─────────────────────────────────────────────

def scrape_main_links() -> list[str]:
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
    seen: set = set(load_json(STORAGE_FILE, []))
    new_links: list[str] = []

    for card in soup.select(".tdb_module_loop"):
        tag = card.select_one(".entry-title a")
        if not tag:
            continue
        url = tag.get("href", "").strip()
        if not url:
            continue

        if url in seen:
            print(f"  [SKIP] {url}")
            continue

        seen.add(url)
        new_links.append(url)
        print(f"  [NEW]  {url}")

    # Persist seen-set (no size cap — it's just URLs, stays small)
    # Keep only the most recent 200 seen URLs to avoid missing re-listed jobs
    seen_list = list(seen)
    save_json(STORAGE_FILE, seen_list[-200:])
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


def extract_apply_links(job_links: list[str]) -> tuple[list, list]:
    """
    For each job page URL, find the best apply link.
    Returns (newly_extracted, newly_failed) — both are lists.
    """
    apply_stack: list = load_json(APPLY_FILE, [])
    failed_stack: list = load_json(FAILED_FILE, [])

    # Quick-lookup sets to avoid duplicates
    existing_apply = {item["apply_link"] for item in apply_stack}
    existing_failed = set(failed_stack)

    newly_extracted: list = []
    newly_failed:    list = []

    for job_page in job_links:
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

            posted_at = indian_time()

            if best_link and best_score >= 20:
                if best_link in existing_apply:
                    print("  [SKIP] Apply link already stored.")
                    continue

                print(f"  [FOUND]  score={best_score}  {best_link}")
                job_obj = {
                    "title":       title,
                    "job_page":    job_page,
                    "apply_link":  best_link,
                    "posted_at":   posted_at,
                    "status":      "success",
                }

            else:
                print(f"  [FALLBACK]  score={best_score} — using job page as apply link")
                if job_page not in existing_failed:
                    failed_stack = push_stack(failed_stack, job_page)
                    existing_failed.add(job_page)
                    newly_failed.append(job_page)

                job_obj = {
                    "title":      title,
                    "job_page":   job_page,
                    "apply_link": job_page,
                    "posted_at":  posted_at,
                    "status":     "fallback",
                }

            apply_stack = push_stack(apply_stack, job_obj)
            existing_apply.add(job_obj["apply_link"])
            newly_extracted.append(job_obj)

        except requests.RequestException as e:
            print(f"  [ERROR]  {e}")
            if job_page not in existing_failed:
                failed_stack = push_stack(failed_stack, job_page)
                existing_failed.add(job_page)
                newly_failed.append(job_page)

            error_obj = {
                "title":      "Failed Job",
                "job_page":   job_page,
                "apply_link": job_page,
                "posted_at":  indian_time(),
                "status":     "error",
            }
            apply_stack = push_stack(apply_stack, error_obj)
            newly_extracted.append(error_obj)

    save_json(APPLY_FILE,  apply_stack)
    save_json(FAILED_FILE, failed_stack)

    return newly_extracted, newly_failed


# ─────────────────────────────────────────────
# ENTRY POINT
# ─────────────────────────────────────────────

if __name__ == "__main__":
    new_links = scrape_main_links()

    if not new_links:
        print("No new jobs found. Exiting.")
    else:
        apply_links, failed_links = extract_apply_links(new_links)
        # push_jobs_to_telegram(apply_links, failed_links)

        print("\n" + "=" * 55)
        print("  SCRAPING COMPLETE")
        print("=" * 55)
        print(f"  New jobs processed  : {len(new_links)}")
        print(f"  Apply links in file : {len(load_json(APPLY_FILE,  []))}")
        print(f"  Failed in file      : {len(load_json(FAILED_FILE, []))}")
        print("=" * 55)