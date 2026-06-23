from .fresheroffcampus import extract_apply_links as foc_extract
from .freshershunt import extract_apply_links as fh_extract

def resolve_apply_links(article_url):
    """
    Central resolver that delegates extraction logic based on the article URL domain.
    Returns:
    {
        "success": bool,
        "apply_links": list[str],
        "error": str (optional)
    }
    """
    url_lower = article_url.lower()

    if "fresheroffcampus.com" in url_lower or "fresheroffcampus" in url_lower:
        return foc_extract(article_url)
    elif "freshershunt.in" in url_lower or "freshershunt" in url_lower:
        return fh_extract(article_url)

    # Fallback if domain is not recognized, treat it as a direct apply link
    return {
        "success": True,
        "apply_links": [article_url]
    }
