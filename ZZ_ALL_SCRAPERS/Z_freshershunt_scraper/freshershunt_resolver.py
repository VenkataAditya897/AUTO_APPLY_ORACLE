import requests

from bs4 import BeautifulSoup


HEADERS = {
    "User-Agent":
    "Mozilla/5.0"
}


def extract_apply_link(url):

    try:

        response = requests.get(
            url,
            headers=HEADERS,
            timeout=30
        )

        response.raise_for_status()

        soup = BeautifulSoup(
            response.text,
            "lxml"
        )

        for a in soup.find_all(
            "a",
            href=True
        ):

            text = a.get_text(
                " ",
                strip=True
            ).lower()

            href = a["href"].strip()

            KEYWORDS = [
                "apply now",
                "apply here",
                "official apply",
                "apply link",
                "click here"
            ]

            if (
                any(k in text for k in KEYWORDS)
                and "freshershunt.in" not in href.lower()
            ):

                return {
                    "success": True,
                    "apply_link": href
                }

        return {
            "success": False,
            "apply_link": None
        }

    except Exception as e:

        return {
            "success": False,
            "error": str(e),
            "apply_link": None
        }