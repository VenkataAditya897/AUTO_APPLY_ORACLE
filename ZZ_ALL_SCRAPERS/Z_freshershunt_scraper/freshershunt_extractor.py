import re

URL_REGEX = r'https?://[^\s]+'

BLOCKED_PATTERNS = [
    "youtube.com",
    "youtu.be",
    "t.me",
    "telegram.me",
    "instagram.com",
    "openinapp.co",
    "/WhatsApp",
    "whatsapp",
]
BLOCKED_EXACT_PATHS = [
    "/pro",
    "/free-resume-ats-checker/"
]

def extract_freshershunt_links(text):

    if not text:
        return []

    urls = re.findall(URL_REGEX, text)

    result = []

    for url in urls:

        lower = url.lower()

        if any(
            pattern.lower() in lower
            for pattern in BLOCKED_PATTERNS
        ):
            continue

        if any(
            lower.endswith(path.lower())
            for path in BLOCKED_EXACT_PATHS
        ):
            continue

        if "freshershunt.in" in lower:
            result.append(url)

    return list(dict.fromkeys(result))