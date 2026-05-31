import requests

from bs4 import BeautifulSoup


HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 "
        "(Windows NT 10.0; Win64; x64)"
    )
}


def extract_apply_links(fresher_url):

    try:

        response = requests.get(
            fresher_url,
            headers=HEADERS,
            timeout=30
        )

        response.raise_for_status()

        soup = BeautifulSoup(
            response.text,
            "lxml"
        )

        apply_links = []

        for strong in soup.find_all("strong"):

            text = strong.get_text(
                strip=True
            ).lower()

            if "apply link" not in text:
                continue

            parent = strong.parent

            anchors = parent.find_all(
                "a",
                href=True
            )

            for a in anchors:

                href = a["href"].strip()

                if href.startswith("http"):
                    apply_links.append(href)

        return {
            "success": True,
            "apply_links": list(
                dict.fromkeys(apply_links)
            )
        }

    except Exception as e:

        return {
            "success": False,
            "apply_links": [],
            "error": str(e)
        }