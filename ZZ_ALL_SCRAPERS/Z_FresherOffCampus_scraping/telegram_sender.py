import os
import json
import time
import requests
from dotenv import load_dotenv
from datetime import datetime, timezone, timedelta

load_dotenv()

# ─────────────────────────────────────────────
# CONFIG
# ─────────────────────────────────────────────

TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
TELEGRAM_CHAT_ID   = os.getenv("TELEGRAM_CHAT_ID")

SENT_APPLY_FILE  = "data/sent_apply_links.json"
SENT_FAILED_FILE = "data/sent_failed_links.json"

# Telegram limits: 30 messages/sec per bot, but in practice ~1/sec is safe
MSG_INTERVAL   = 1.5      # seconds between messages
MAX_RETRIES    = 5        # max retry attempts per message
RETRY_BASE     = 2        # exponential back-off base (seconds)


# ─────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────

def indian_time() -> str:
    ist = timezone(timedelta(hours=5, minutes=30))
    return datetime.now(ist).strftime("%d %b %Y, %I:%M %p IST")


def load_json(path: str, default):
    if not os.path.exists(path):
        return default
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, OSError):
        return default


def save_json(path: str, data) -> None:
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    os.replace(tmp, path)


def escape_html(text: str) -> str:
    """Escape the four special HTML chars Telegram cares about."""
    return (
        str(text)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


# ─────────────────────────────────────────────
# CORE SENDER  — one message, retries + back-off
# ─────────────────────────────────────────────

def send_message(text: str, parse_mode: str = "HTML") -> bool:
    """
    Send a single Telegram message.
    Handles rate-limits (429) with Telegram's retry_after value,
    and transient errors with exponential back-off.
    Returns True on success, False after all retries exhausted.
    """
    if not TELEGRAM_BOT_TOKEN or not TELEGRAM_CHAT_ID:
        print("[ERROR] TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set.")
        return False

    url     = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    payload = {
        "chat_id":                  TELEGRAM_CHAT_ID,
        "text":                     text,
        "parse_mode":               parse_mode,
        "disable_web_page_preview": False,
    }

    for attempt in range(1, MAX_RETRIES + 1):
        try:
            resp = requests.post(url, json=payload, timeout=30)
        except requests.RequestException as e:
            wait = RETRY_BASE ** attempt
            print(f"  [NETWORK ERROR] {e}  — retry {attempt}/{MAX_RETRIES} in {wait}s")
            time.sleep(wait)
            continue

        if resp.status_code == 200:
            return True

        # Telegram flood control
        if resp.status_code == 429:
            try:
                retry_after = resp.json().get("parameters", {}).get("retry_after", 5)
            except Exception:
                retry_after = 5
            wait = int(retry_after) + 1
            print(f"  [RATE LIMIT] Waiting {wait}s (retry {attempt}/{MAX_RETRIES})")
            time.sleep(wait)
            continue

        # Other HTTP errors — may be recoverable
        wait = RETRY_BASE ** attempt
        print(f"  [HTTP {resp.status_code}] {resp.text[:200]}  — retry {attempt}/{MAX_RETRIES} in {wait}s")
        time.sleep(wait)

    print("  [FAIL] Gave up after all retries.")
    return False


# ─────────────────────────────────────────────
# MESSAGE FORMATTER
# ─────────────────────────────────────────────

def format_job_message(item: dict) -> str:
    """
    Format a job object into the standardised Telegram message.

    Layout:
        🚀  <title>

        👤  Posted By: Daily Jobs + Smart Apply
        🕒  Posted:    <IST time>

        ━━━━━━━━━━━━━━━

        🔗  Apply Now → <link>

        ━━━━━━━━━━━━━━━
        🔥  Daily Jobs + Smart Apply
    """
    title      = escape_html(item.get("title", "New Opportunity"))
    posted_at  = escape_html(item.get("posted_at", indian_time()))
    apply_link = item.get("apply_link", item.get("job_page", "#"))
    status     = item.get("status", "success")

    # Emoji hint for fallback/error jobs
    status_note = ""
    if status == "error":
        status_note = "\n❌ <i>Job page could not be loaded.</i>"

    message = (
        f"🚀 <b>{title}</b>\n"
        f"\n"
        f"👤 <b>Posted By:</b> Daily Jobs + Smart Apply\n"
        f"🕒 <b>Posted:</b> {posted_at}"
        f"{status_note}\n"
        f"\n"
        f"━━━━━━━━━━━━━━━\n"
        f"\n"
        f"🔗 <b>Apply Now →</b> {apply_link}\n"
        f"\n"
        f"━━━━━━━━━━━━━━━\n"
        f"🔥 <b>Daily Jobs + Smart Apply</b>"
    )

    return message.strip()


def format_failed_message(link: str) -> str:
    """Format a single failed link into a Telegram message."""
    posted_at = escape_html(indian_time())
    return (
        f"\n"
        f"👤 <b>Posted By:</b> Daily Jobs + Smart Apply\n"
        f"🕒 <b>Posted:</b> {posted_at}\n"
        f"\n"
        f"━━━━━━━━━━━━━━━\n"
        f"\n"
        f"🔗 <b>Job Page →</b> {link}\n"
        f"\n"
        f"━━━━━━━━━━━━━━━\n"
        f"🔥 <b>Daily Jobs + Smart Apply</b>"
    ).strip()


# ─────────────────────────────────────────────
# PUBLIC API
# ─────────────────────────────────────────────

def push_apply_links(apply_links: list) -> None:
    """Send each new job as a separate Telegram message."""
    sent: set = set(load_json(SENT_APPLY_FILE, []))
    sent_this_run: list = []

    for item in apply_links:
        apply_link = item.get("apply_link")
        if not apply_link or apply_link in sent:
            print(f"  [SKIP] Already sent: {apply_link}")
            continue

        msg = format_job_message(item)
        print(f"  [SEND] {item.get('apply_link', 'Unknown')}")

        ok = send_message(msg)
        if ok:
            sent.add(apply_link)
            sent_this_run.append(apply_link)
        else:
            print(f"  [WARN] Failed to send: {apply_link}")

        time.sleep(MSG_INTERVAL)   # respect Telegram rate limits

    sent_list = list(sent)
    save_json(SENT_APPLY_FILE, sent_list[-300:])
    print(f"  → Sent {len(sent_this_run)} job message(s).")


def push_failed_links(failed_links: list) -> None:
    """Send each new failed link as a separate Telegram message."""
    sent: set = set(load_json(SENT_FAILED_FILE, []))
    sent_this_run: list = []

    for link in failed_links:
        if not link or link in sent:
            continue

        msg = format_failed_message(link)
        print(f"  [SEND FAILED] {link}")

        ok = send_message(msg)
        if ok:
            sent.add(link)
            sent_this_run.append(link)
        else:
            print(f"  [WARN] Failed to send: {link}")

        time.sleep(MSG_INTERVAL)

    sent_list = list(sent)
    save_json(SENT_FAILED_FILE, sent_list[-300:])
    print(f"  → Sent {len(sent_this_run)} failed-link message(s).")

def push_resolved_jobs():

    resolved = load_json(
        "data/resolved_links.json",
        []
    )

    jobs = []

    for item in resolved:

        for link in item.get(
            "apply_links",
            []
        ):

            jobs.append({
                "apply_link": link,
                "status": "success"
            })

    push_apply_links(jobs)
def push_jobs_to_telegram(apply_links: list, failed_links: list) -> None:
    """Entry point called from scraper.py."""
    print("\n── Pushing job alerts to Telegram ──")
    push_apply_links(apply_links)

    if failed_links:
        print("\n── Pushing failed links ──")
        push_failed_links(failed_links)