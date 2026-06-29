import asyncio
import traceback
import os
import requests

from telegram.base import TelegramBase
from utils.extractor import extract_links
import db

# ─────────────────────────────────────────────
#  Webhook helper
# ─────────────────────────────────────────────

def _send_webhook(link: str) -> dict:
    """
    Send a single link to the webhook.

    Returns:
        {"success": True}                       on HTTP 200/201
        {"success": False, "reason": <str>}     on any failure

    Never raises — all exceptions are caught and returned as reason strings.
    """
    webhook_url = os.getenv("WEBHOOK_URL")
    scraper_api_key = os.getenv("SCRAPER_API_KEY")

    if not webhook_url:
        return {"success": False, "reason": "WEBHOOK_URL missing"}

    if not scraper_api_key:
        return {"success": False, "reason": "SCRAPER_API_KEY missing"}

    payload = {
        "message_text": link,
        "source": "techuprise"
    }
    headers = {
        "x-api-key": scraper_api_key,
        "Content-Type": "application/json"
    }

    try:
        response = requests.post(
            webhook_url,
            json=payload,
            headers=headers,
            timeout=15
        )

        status = response.status_code

        if status in (200, 201):
            return {"success": True}

        elif status == 400:
            return {"success": False, "reason": f"400 Bad Request: {response.text}"}

        elif status == 401:
            return {"success": False, "reason": f"401 Unauthorized: {response.text}"}

        elif status == 403:
            return {"success": False, "reason": f"403 Forbidden — Invalid API Key: {response.text}"}

        elif status == 404:
            return {"success": False, "reason": f"404 Webhook URL not found: {response.text}"}

        elif status == 500:
            return {"success": False, "reason": f"500 Internal Server Error: {response.text}"}

        else:
            return {"success": False, "reason": f"{status} Unexpected Response: {response.text}"}

    except requests.exceptions.Timeout:
        return {"success": False, "reason": "Timeout waiting for webhook"}

    except requests.exceptions.ConnectionError as e:
        return {"success": False, "reason": f"Connection Error — Could not reach backend: {str(e)}"}

    except requests.exceptions.RequestException as e:
        return {"success": False, "reason": f"Request Error: {str(e)}"}

    except Exception as e:
        traceback.print_exc()
        return {"success": False, "reason": f"Unexpected Error: {str(e)}"}


# ─────────────────────────────────────────────
#  Scraper
# ─────────────────────────────────────────────

class TechUpriseScraper:
    def __init__(self):
        self.name = "TechUprise Scraper"
        self.channel = "TechUprise_Updates"
        self.telegram = TelegramBase()

    # ── RETRY PHASE ──────────────────────────

    async def _retry_failures(self) -> tuple:
        """
        Retry every row currently in scraper_failures for this source.
        Returns (newly_inserted, still_failed) counts.
        """
        failures_list = db.get_all_failures("techuprise")

        if not failures_list:
            print("No previous failures to retry.")
            print()
            return 0, 0, set()

        print(f"Found {len(failures_list)} previous failure(s) to retry.")
        print()

        newly_inserted = 0
        still_failed = 0
        failed_links_this_run = set()

        for row in failures_list:
            failure_id = row["id"]
            link = row["job_page"]  # apply_link was stored as job_page for retries

            print(f"[RETRY] {link}")
            await asyncio.sleep(1)

            result = _send_webhook(link)

            if result["success"]:
                db.insert_job(
                    source="techuprise",
                    title="Retry — TechUprise",
                    job_page=link,
                    apply_link=link,
                    status="success"
                )
                db.delete_failure(failure_id)
                newly_inserted += 1
                print("  -> Success")
            else:
                db.update_failure_reason(failure_id, result["reason"])
                still_failed += 1
                failed_links_this_run.add(link)
                print(f"  -> Failed: {result['reason']}")

        return newly_inserted, still_failed, failed_links_this_run

    # ── MAIN RUN ─────────────────────────────

    async def run(self):
        print("=" * 58)
        print(self.name)
        print("=" * 58)
        print()

        run_id = db.start_scraper_run("techuprise")

        total_found = 0
        inserted = 0
        duplicates = 0
        failures = 0
        messages_read = 0

        # ── Step 1: Retry previous failures ──
        print("=" * 58)
        print()
        print("Retrying Failed Webhooks")
        print()
        print("=" * 58)
        print()

        retry_inserted, retry_failed, failed_links_this_run = await self._retry_failures()
        inserted += retry_inserted
        failures += retry_failed

        # ── Step 2: Connect and read Telegram ──
        print("Reading latest 10 messages...")
        print()

        try:
            await self.telegram.connect()
            messages = await self.telegram.get_latest_messages(self.channel, limit=2)
            messages_read = len(messages)

            print("-" * 58)

            for message in messages:
                links = extract_links(message)
                total_found += len(links)
                
                print(f"Message ID: {message.id} | Found Links: {len(links)}")

                for link in links:
                    job_page = f"https://t.me/{self.channel}/{message.id}"

                    try:
                        if link in failed_links_this_run:
                            print(f"[PREVIOUSLY FAILED] {link}")
                            continue

                        # ── Step 4: Duplicate check (scraped_jobs only) ──
                        if db.is_duplicate(link):
                            print(f"[DUPLICATE] {link}")
                            duplicates += 1
                        else:
                            print(f"[NEW] {link}")

                            try:
                                await asyncio.sleep(1)

                                result = _send_webhook(link)

                                if result["success"]:
                                    db.insert_job(
                                        source="techuprise",
                                        title=f"Telegram Post {message.id}",
                                        job_page=job_page,
                                        apply_link=link,
                                        status="success"
                                    )
                                    print("  -> Success")
                                    inserted += 1
                                else:
                                    failures += 1
                                    db.upsert_failure(
                                        source="techuprise",
                                        job_page=link,
                                        reason=result["reason"]
                                    )
                                    print(f"  -> Failed: {result['reason']}")

                            except Exception as e:
                                print(f"  -> Unexpected Error: {str(e)}")
                                traceback.print_exc()
                                failures += 1
                                db.upsert_failure(
                                    source="techuprise",
                                    job_page=link,
                                    reason=f"Unexpected Error: {str(e)}"
                                )
                                print()

                    except Exception as e:
                        print(f"Error processing link {link}: {e}")
                        traceback.print_exc()

                print("-" * 58)

        except Exception as e:
            print(f"Error running {self.name}: {e}")
            traceback.print_exc()
        finally:
            try:
                await self.telegram.disconnect()
            except Exception:
                pass

            db.finish_scraper_run(
                run_id=run_id,
                total_found=total_found,
                inserted=inserted,
                duplicates=duplicates,
                failures=failures
            )

            print()
            print("RUN SUMMARY")
            print()
            print(f"Messages Read : {messages_read}")
            print(f"Links Found   : {total_found}")
            print(f"Inserted      : {inserted}")
            print(f"Duplicates    : {duplicates}")
            print(f"Failures      : {failures}")

            return {
                "scraper_name": "techuprise",
                "messages_read": messages_read,
                "total_found": total_found,
                "inserted": inserted,
                "duplicates": duplicates,
                "failures": failures
            }
