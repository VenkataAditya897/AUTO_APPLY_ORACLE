import requests
from bs4 import BeautifulSoup

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
}

def extract_apply_links(fresher_url):
    try:
        response = requests.get(
            fresher_url,
            headers=HEADERS,
            timeout=30
        )
        response.raise_for_status()

        soup = BeautifulSoup(response.text, "lxml")
        apply_links = []

        KEYWORDS = [
            "apply now", "apply here", "official apply", 
            "apply link", "click here"
        ]

        BLOCKED_DOMAINS = [
            "whatsapp", "t.me", "telegram","telegram.me","whatsapp.com",
            "youtube", "facebook", "instagram",
            "linkedin.com/company", "freshershunt", "fresherhunt",
            "twitter", "x.com"
        ]

        for a in soup.find_all("a", href=True):
            text = a.get_text(" ", strip=True).lower()
            href = a["href"].strip()

            if any(k in text for k in KEYWORDS):
                lower_href = href.lower()
                if lower_href.startswith("http"):
                    if not any(blocked in lower_href for blocked in BLOCKED_DOMAINS):
                        apply_links.append(href)

        return {
            "success": True,
            "apply_links": list(dict.fromkeys(apply_links))
        }

    except Exception as e:
        return {
            "success": False,
            "apply_links": [],
            "error": str(e)
        }
