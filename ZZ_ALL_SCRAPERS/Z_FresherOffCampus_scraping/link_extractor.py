import re

URL_REGEX = r'https?://[^\s]+'

BLOCKED_DOMAINS = [
    "whatsapp.com",
    "t.me"
]


def extract_links(text):
    if not text:
        return []

    urls = re.findall(URL_REGEX, text)

    filtered = []

    for url in urls:

        url_lower = url.lower()

        if any(domain in url_lower for domain in BLOCKED_DOMAINS):
            continue

        filtered.append(url)

    return filtered