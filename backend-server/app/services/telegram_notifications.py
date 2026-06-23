import os
import requests
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.getenv("BOT_TOKEN")
CHAT_ID = os.getenv("CHAT_ID")

def send_scraper_summary(summary_data):
    """
    Sends a formatted summary message to the Telegram channel.
    summary_data expected format:
    {
        "run_time": "23 Jun 2026, 04:00 PM IST",
        "total_found": 42,
        "new_added": 15,
        "duplicates_skipped": 24,
        "failures": 3,
        "by_source": [
            {
                "name": "offcampusjobs4u",
                "found": 3,
                "added": 1,
                "duplicates": 1,
                "failed": 1
            },
            ...
        ]
    }
    """
    if not BOT_TOKEN or not CHAT_ID:
        print("[WARNING] Telegram BOT_TOKEN or CHAT_ID is missing in .env. Cannot send notification.")
        return

    # Build message string
    message = "🚀 *AutoApply Scraper Report*\n\n"
    message += f"🕒 Run Time: {summary_data.get('run_time')}\n\n"
    
    message += "📊 *Overall Summary*\n"
    message += f"• Total Jobs Found: {summary_data.get('total_found', 0)}\n"
    message += f"• New Jobs Added: {summary_data.get('new_added', 0)}\n"
    message += f"• Duplicates Skipped: {summary_data.get('duplicates_skipped', 0)}\n"
    message += f"• Failures: {summary_data.get('failures', 0)}\n\n"

    by_source = summary_data.get("by_source", [])
    if by_source:
        message += "📂 *By Source*\n\n"
        for source in by_source:
            name = source.get('name', 'Unknown')
            emoji = "🌐" if "offcampusjobs4u" in name.lower() else "📢"
            message += f"{emoji} *{name}*\n"
            message += f"• Found: {source.get('found', 0)}\n"
            message += f"• Added: {source.get('added', 0)}\n"
            message += f"• Duplicates: {source.get('duplicates', 0)}\n"
            message += f"• Failed: {source.get('failed', 0)}\n\n"

    message += "✅ Scraper run completed successfully."

    url = f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage"
    payload = {
        "chat_id": CHAT_ID,
        "text": message,
        "parse_mode": "Markdown"
    }

    try:
        response = requests.post(url, json=payload, timeout=10)
        response.raise_for_status()
        print("[SUCCESS] Sent Telegram scraper summary.")
    except Exception as e:
        print(f"[ERROR] Failed to send Telegram scraper summary: {e}")
