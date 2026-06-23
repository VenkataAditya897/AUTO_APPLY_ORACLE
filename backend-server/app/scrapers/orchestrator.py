from datetime import datetime, timezone, timedelta
from app.scrapers.sources.offcampusjobs4u import OffCampusJobs4UScraper
from app.scrapers.sources.freshershunt import FreshershuntScraper
from app.scrapers.sources.freshersoffcampus import FreshersoffcampusScraper
from app.core.db import SessionLocal
from app.models.scraper_runs import ScraperRun
from app.services.telegram_notifications import send_scraper_summary

SCRAPERS = [
    OffCampusJobs4UScraper(),
    FreshershuntScraper(),
    FreshersoffcampusScraper(),
]


def run_all():

    start_time = datetime.utcnow()

    print("=" * 60)
    print("STARTING SCRAPER ORCHESTRATOR")
    print("=" * 60)

    for scraper in SCRAPERS:

        print(f"\nRunning: {scraper.source_name}")

        try:
            scraper.run()

        except Exception as e:
            print(f"ERROR IN {scraper.source_name}: {e}")

    print("\nALL SCRAPERS COMPLETED")

    try:
        db = SessionLocal()
        runs = db.query(ScraperRun).filter(ScraperRun.started_at >= start_time).all()
        
        total_found = sum((run.total_found or 0) for run in runs)
        new_added = sum((run.inserted or 0) for run in runs)
        duplicates = sum((run.duplicates or 0) for run in runs)
        failures = sum((run.failures or 0) for run in runs)
        
        by_source = []
        for run in runs:
            by_source.append({
                "name": run.scraper_name,
                "found": run.total_found or 0,
                "added": run.inserted or 0,
                "duplicates": run.duplicates or 0,
                "failed": run.failures or 0
            })
            
        ist = timezone(timedelta(hours=5, minutes=30))
        run_time_str = datetime.now(ist).strftime("%d %b %Y, %I:%M %p IST")
        
        summary_data = {
            "run_time": run_time_str,
            "total_found": total_found,
            "new_added": new_added,
            "duplicates_skipped": duplicates,
            "failures": failures,
            "by_source": by_source
        }
        
        send_scraper_summary(summary_data)
    except Exception as e:
        print(f"[ERROR] Failed to compile or send scraper summary: {e}")
    finally:
        if 'db' in locals():
            db.close()