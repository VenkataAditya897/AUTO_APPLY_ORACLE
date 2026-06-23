from app.scrapers.sources.offcampusjobs4u import OffCampusJobs4UScraper


SCRAPERS = [
    OffCampusJobs4UScraper(),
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