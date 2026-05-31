import json
import os

MAX_ITEMS = 50


def load_json(path, default=None):

    if default is None:
        default = []

    if not os.path.exists(path):
        return default

    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except:
        return default


def remove_duplicates(data):

    seen = set()
    result = []

    for item in reversed(data):

        # extracted_links.json
        if (
            isinstance(item, dict)
            and "message_id" in item
        ):
            key = f"msg_{item['message_id']}"

        # resolved_links.json
        elif (
            isinstance(item, dict)
            and "apply_links" in item
        ):

            links = sorted(
                item.get(
                    "apply_links",
                    []
                )
            )

            key = "|".join(links)

        # failed_links.json
        elif isinstance(item, str):

            key = item

        else:

            key = str(item)

        if key in seen:
            continue

        seen.add(key)

        result.append(item)

    result.reverse()

    return result
def save_limited_json(path, data):

    if isinstance(data, list):

        data = remove_duplicates(data)

        # keep only newest 50
        data = data[-MAX_ITEMS:]

    with open(path, "w", encoding="utf-8") as f:
        json.dump(
            data,
            f,
            indent=2,
            ensure_ascii=False
        )