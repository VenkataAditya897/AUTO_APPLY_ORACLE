import re

URL_REGEX = re.compile(
    r"https?://[^\s<>\"]+",
    re.IGNORECASE
)

def extract_links(message):
    text = getattr(message, 'text', '') or ""

    links = [
        url.rstrip(".,)")
        for url in URL_REGEX.findall(text)
    ]

    return list(dict.fromkeys(links))
