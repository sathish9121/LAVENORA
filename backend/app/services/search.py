import re
import logging
from typing import List, Dict, Optional

logger = logging.getLogger(__name__)

# Keywords that indicate user is looking for real-time, current, or factual information
SEARCH_TRIGGERS = [
    r"\b(latest|recent|news|today|yesterday|current|now|update|updates|live|score|scores)\b",
    r"\b(who won|what happened|weather|stock|price|release date|released)\b",
    r"\b(2025|2026|trending|election|match|tournament|schedule)\b",
    r"\b(google|search|internet|browse|find online)\b",
    r"(తాజా|వార్తలు|ఈరోజు|ప్రస్తుత|విజేత|స్కోరు|తాజా వార్తలు)"
]

def should_trigger_web_search(query: str) -> bool:
    """Detects whether the prompt needs live web search."""
    q = query.lower()
    for pattern in SEARCH_TRIGGERS:
        if re.search(pattern, q, re.IGNORECASE):
            return True
    return False

def perform_live_web_search(query: str, max_results: int = 4) -> List[Dict[str, str]]:
    """
    Performs real-time internet search using DuckDuckGo.
    Returns list of dicts with title, href, and body snippets.
    """
    results = []
    try:
        try:
            from duckduckgo_search import DDGS
        except ImportError:
            from ddgs import DDGS

        ddgs = DDGS()
        raw = list(ddgs.text(query, max_results=max_results))
        for item in raw:
            results.append({
                "title": item.get("title", ""),
                "href": item.get("href", ""),
                "body": item.get("body", "")
            })
    except Exception as e:
        logger.warning(f"Live web search encountered an issue: {e}")
    return results

def format_search_context(search_results: List[Dict[str, str]]) -> str:
    """Formats retrieved live search results into a clean grounding block for the LLM."""
    if not search_results:
        return ""
    
    lines = [
        "\n--- [LIVE REAL-TIME WEB SEARCH RESULTS] ---",
        "Use the following real-time web results to provide an accurate, up-to-date answer.",
        "Include source citations using markdown links e.g. [Source Title](URL) where relevant.\n"
    ]
    for idx, item in enumerate(search_results, start=1):
        lines.append(f"[{idx}] {item['title']}")
        lines.append(f"Source: {item['href']}")
        lines.append(f"Snippet: {item['body']}\n")
    lines.append("--- [END LIVE SEARCH RESULTS] ---\n")
    return "\n".join(lines)
