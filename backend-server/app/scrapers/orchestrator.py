from app.scrapers.sources.offcampusjobs4u import OffCampusJobs4UScraper
from app.scrapers.sources.freshershunt import FreshershuntScraper
from app.scrapers.sources.freshersoffcampus import FreshersoffcampusScraper

SCRAPERS = [
    OffCampusJobs4UScraper(),
    FreshershuntScraper(),
    FreshersoffcampusScraper(),
]


def run_all():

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