import json

from freshershunt_resolver import (
    extract_apply_link
)

from utils import (
    load_json,
    save_limited_json
)

INPUT_FILE = "data/extracted_links.json"
OUTPUT_FILE = "data/resolved_links.json"
FAILED_FILE = "data/failed_links.json"

records = load_json(INPUT_FILE, [])

existing_resolved = load_json(
    OUTPUT_FILE,
    []
)

existing_failed = load_json(
    FAILED_FILE,
    []
)

already_processed = {
    item["source"]
    for item in existing_resolved
    if "source" in item
}

resolved = []
failed = []

new_scraped = 0
skipped = 0

for record in records:

    for url in record["links"]:

        if url in already_processed:

            skipped += 1

            print(
                f"⏭ SKIPPED: {url}"
            )

            continue

        print(
            f"🔍 SCRAPING: {url}"
        )

        result = extract_apply_link(
            url
        )

        if (
            result["success"]
            and result["apply_link"]
        ):

            resolved.append({
                "source": url,
                "apply_links": [
                    result["apply_link"]
                ]
            })

            new_scraped += 1

        else:

            failed.append(url)

save_limited_json(
    OUTPUT_FILE,
    existing_resolved + resolved
)

save_limited_json(
    FAILED_FILE,
    existing_failed + failed
)

print()
print(f"New: {new_scraped}")
print(f"Skipped: {skipped}")