import os
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

def get_connection():
    return psycopg2.connect(DATABASE_URL)

def get_all_failures(source: str):
    with get_connection() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                "SELECT id, job_page FROM scraper_failures WHERE source = %s",
                (source,)
            )
            return cur.fetchall()

def insert_job(source, title, job_page, apply_link, status):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO scraped_jobs (source, title, job_page, apply_link, status, created_at)
                VALUES (%s, %s, %s, %s, %s, NOW())
                ON CONFLICT (apply_link) DO NOTHING
                """,
                (source, title, job_page, apply_link, status)
            )
            conn.commit()

def delete_failure(failure_id: int):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "DELETE FROM scraper_failures WHERE id = %s",
                (failure_id,)
            )
            conn.commit()

def update_failure_reason(failure_id: int, reason: str):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE scraper_failures SET reason = %s WHERE id = %s",
                (reason, failure_id)
            )
            conn.commit()

def start_scraper_run(source: str) -> int:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO scraper_runs (scraper_name, started_at)
                VALUES (%s, NOW())
                RETURNING id
                """,
                (source,)
            )
            run_id = cur.fetchone()[0]
            conn.commit()
            return run_id

def is_duplicate(link: str) -> bool:
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT 1 FROM scraped_jobs WHERE apply_link = %s",
                (link,)
            )
            return cur.fetchone() is not None

def upsert_failure(source: str, job_page: str, reason: str):
    with get_connection() as conn:
        with conn.cursor() as cur:
            # First try to update
            cur.execute(
                "UPDATE scraper_failures SET reason = %s WHERE source = %s AND job_page = %s",
                (reason, source, job_page)
            )
            # If not updated, insert
            if cur.rowcount == 0:
                cur.execute(
                    """
                    INSERT INTO scraper_failures (source, job_page, reason, created_at)
                    VALUES (%s, %s, %s, NOW())
                    """,
                    (source, job_page, reason)
                )
            conn.commit()

def finish_scraper_run(run_id: int, total_found: int, inserted: int, duplicates: int, failures: int):
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE scraper_runs
                SET total_found = %s,
                    inserted = %s,
                    duplicates = %s,
                    failures = %s,
                    completed_at = NOW()
                WHERE id = %s
                """,
                (total_found, inserted, duplicates, failures, run_id)
            )
            conn.commit()
