import json

from fresher_resolver import (
    extract_apply_links
)
from utils import (
    load_json,
    save_limited_json
)

INPUT_FILE = "data/extracted_links.json"

OUTPUT_FILE = "data/resolved_links.json"

FAILED_FILE = "data/failed_links.json"


with open(
    INPUT_FILE,
    "r",
    encoding="utf-8"
) as f:

    records = json.load(f)

resolved = []

failed = []

stats = {
    "total_posts": 0,
    "with_links": 0,
    "without_links": 0,
    "failed": 0
}
existing_resolved = load_json(
    OUTPUT_FILE,
    []
)

existing_failed = load_json(
    FAILED_FILE,
    []
)

already_processed = set()

for item in existing_resolved:

    source = item.get("source")

    if source:
        already_processed.add(source)

new_scraped = 0
skipped = 0

for record in records:

    for url in record["links"]:

        stats["total_posts"] += 1

        if url in already_processed:

            skipped += 1

            print(
                f"⏭ SKIPPED: {url}"
            )

            continue

        new_scraped += 1

        print(
            f"🔍 SCRAPING: {url}"
        )
        if "fresheroffcampus.com" not in url:

            resolved.append({
                "source": url,
                "apply_links": [url]
            })

            stats["with_links"] += 1
            continue

        result = extract_apply_links(
            url
        )

        if (
            result["success"]
            and result["apply_links"]
        ):

            resolved.append({
                "source": url,
                "apply_links": result["apply_links"]
            })

            stats["with_links"] += 1

        else:

            failed.append(url)

            stats["failed"] += 1
            stats["without_links"] += 1




save_limited_json(
    OUTPUT_FILE,
    existing_resolved + resolved
)

save_limited_json(
    FAILED_FILE,
    existing_failed + failed
)

print("\n========== SUMMARY ==========")

print(f"Total URLs Seen: {stats['total_posts']}")
print(f"New URLs Scraped: {new_scraped}")
print(f"Skipped Existing: {skipped}")

print(f"With Apply Links: {stats['with_links']}")
print(f"Without Apply Links: {stats['without_links']}")
print(f"Failed To Scrape: {stats['failed']}")

print("=============================")