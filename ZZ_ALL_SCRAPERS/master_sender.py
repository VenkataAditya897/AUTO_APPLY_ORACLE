import os
import json
import time
import requests
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
CHAT_ID = os.getenv("TELEGRAM_CHAT_ID")

SENT_FILE = "data/sent_apply_links.json"
FAILED_SENT_FILE = "data/sent_failed_links.json"

MSG_INTERVAL = 1.5
MAX_RETRIES = 5
RETRY_BASE = 2


def load_json(path):

    if not os.path.exists(path):
        return []

    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except:
        return []


def save_json(path, data):

    os.makedirs(
        os.path.dirname(path),
        exist_ok=True
    )

    with open(path, "w", encoding="utf-8") as f:
        json.dump(
            data,
            f,
            indent=2,
            ensure_ascii=False
        )


def send_message(text):

    if not BOT_TOKEN or not CHAT_ID:

        print(
            "[ERROR] TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID missing"
        )
        return False

    url = (
        f"https://api.telegram.org/bot"
        f"{BOT_TOKEN}/sendMessage"
    )

    payload = {
        "chat_id": CHAT_ID,
        "text": text,
        "disable_web_page_preview": False
    }

    for attempt in range(
        1,
        MAX_RETRIES + 1
    ):

        try:

            r = requests.post(
                url,
                json=payload,
                timeout=30
            )

            if r.status_code == 200:
                return True

            if r.status_code == 429:

                try:
                    retry_after = (
                        r.json()
                        .get(
                            "parameters",
                            {}
                        )
                        .get(
                            "retry_after",
                            5
                        )
                    )
                except:
                    retry_after = 5

                wait = retry_after + 1

                print(
                    f"[RATE LIMIT] Waiting {wait}s"
                )

                time.sleep(wait)

                continue

            wait = RETRY_BASE ** attempt

            print(
                f"[HTTP {r.status_code}] "
                f"{r.text[:200]}"
            )

            time.sleep(wait)

        except Exception as e:

            wait = RETRY_BASE ** attempt

            print(
                f"[ERROR] {e}"
            )

            time.sleep(wait)

    return False


all_jobs = []
all_failed = []


# ==========================================
# Freshershunt
# ==========================================

freshershunt = load_json(
    "Z_freshershunt_scraper/data/resolved_links.json"
)

for item in freshershunt:

    for link in item.get(
        "apply_links",
        []
    ):

        all_jobs.append(link)

all_failed.extend(
    load_json(
        "Z_freshershunt_scraper/data/failed_links.json"
    )
)


# ==========================================
# FresherOffCampus
# ==========================================

fresheroff = load_json(
    "Z_FresherOffCampus_scraping/data/resolved_links.json"
)

for item in fresheroff:

    for link in item.get(
        "apply_links",
        []
    ):

        all_jobs.append(link)

all_failed.extend(
    load_json(
        "Z_FresherOffCampus_scraping/data/failed_links.json"
    )
)


# ==========================================
# OffCampus
# ==========================================

offcampus_jobs = load_json(
    "Z_offcampus_scraping/apply_links.json"
)

for item in offcampus_jobs:

    if isinstance(item, dict):

        link = item.get(
            "apply_link"
        )

        if link:
            all_jobs.append(link)

    elif isinstance(item, str):

        all_jobs.append(item)

all_failed.extend(
    load_json(
        "Z_offcampus_scraping/failed_links.json"
    )
)


# ==========================================
# Cleanup
# ==========================================

all_jobs = list(
    dict.fromkeys(all_jobs)
)

all_failed = list(
    dict.fromkeys(all_failed)
)

success_set = set(
    all_jobs
)

all_failed = [
    x
    for x in all_failed
    if x not in success_set
]


sent = set(
    load_json(
        SENT_FILE
    )
)

sent_failed = set(
    load_json(
        FAILED_SENT_FILE
    )
)

new_jobs = [
    x
    for x in all_jobs
    if x not in sent
]

new_failed = [
    x
    for x in all_failed
    if x not in sent_failed
]

print(
    f"Total Jobs Found: {len(all_jobs)}"
)

print(
    f"New Jobs: {len(new_jobs)}"
)

print(
    f"Failed Links: {len(new_failed)}"
)


# ==========================================
# SEND JOBS
# ==========================================

for link in new_jobs:

    msg = (
        "🚀 NEW JOB\n\n"
        f"{link}"
    )

    print(
        f"[SEND] {link}"
    )

    ok = send_message(msg)

    if ok:

        sent.add(link)

        save_json(
            SENT_FILE,
            list(sent)[-800:]
        )

        

    else:

        print(
            f"[FAILED] {link}"
        )

    time.sleep(MSG_INTERVAL)


# ==========================================
# SEND FAILED LINKS
# ==========================================

for link in new_failed:

    msg = (
        "\n"
        f"{link}"
    )

    print(
        f"[SEND FAILED] {link}"
    )

    ok = send_message(msg)

    if ok:

        sent_failed.add(link)

        save_json(
            FAILED_SENT_FILE,
            list(sent_failed)[-800:]
        )

    time.sleep(MSG_INTERVAL)


print("\nDONE")