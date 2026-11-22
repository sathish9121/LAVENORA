import re
import logging
from typing import List, Dict, Optional

logger = logging.getLogger(__name__)

# Keywords that indicate user is looking for real-time, current, or factual information
SEARCH_TRIGGERS = [
    r"\b(latest|recent|news|today|yesterday|current|update|updates|live score|live match)\b",
    r"\b(right now|happening now)\b",
    r"\b(who won|what happened|weather|stock price|crypto price|release date)\b",
    r"\b(2025|2026|trending|election results|tournament schedule)\b",
    r"\b(search the web|browse online|look up online|find on google)\b",
    r"(తాజా|వార్తలు|ఈరోజు|ప్రస్తుత|విజేత|స్కోరు|తాజా వార్తలు)"
]

def should_trigger_web_search(query: str) -> bool:
    """Detects whether the prompt needs live web search."""
    q = query.lower().strip()
    clean_q = re.sub(r"[^\w\s]", "", q).strip()

    # 1. Guard against casual conversational greetings and pleasantries
    if clean_q in {
        "how are you today", "how are you doing today", "how is your day today",
        "how are you", "how are you doing", "what are you doing today",
        "hi how are you doing today", "hello how are you doing today",
        "hi", "hello", "hey", "good morning", "good evening", "good afternoon"
    } or re.search(r"^(?:hi|hello|hey)?[,\s]*how\s+are\s+you(?:\s+doing)?(?:\s+today)?\??$", q):
        return False

    # 2. Guard against programming, math, basic definitions, and interview questions
    if re.search(r"^(?:write|code|create|implement)\s+(?:a|an)?\s*(?:python|javascript|java|c\+\+|c#|sql|html|css|code|program|script|function|algorithm)", q):
        return False
    if re.search(r"^(?:calculate|compute|solve|math|evaluate|\d+\s*[\+\-\*\/]\s*\d+)", q):
        return False
    if re.search(r"^(?:what is|explain|define)\s+(?:binary search|recursion|oop|polymorphism|cybersecurity|photosynthesis|gravity|machine learning|bubble sort|quick sort|an api|a rest api)", q):
        return False

    for pattern in SEARCH_TRIGGERS:
        if re.search(pattern, q, re.IGNORECASE):
            return True
    return False

def perform_live_web_search(query: str, max_results: int = 4) -> List[Dict[str, str]]:
    """
    Performs real-time internet search using DuckDuckGo/Bing multi-backend engine.
    Returns list of dicts with title, href, and body snippets.
    """
    results = []
    try:
        try:
            from duckduckgo_search import DDGS
        except ImportError:
            from ddgs import DDGS

        ddgs = DDGS()
        raw = None

        # 1. Try available backends ('bing', 'auto', 'lite')
        for b_name in ["bing", "auto", "lite"]:
            try:
                candidate = list(ddgs.text(query, backend=b_name, max_results=max_results))
                if candidate:
                    raw = candidate
                    break
            except Exception:
                continue

        # 2. Resilient fallback: simplify search phrase if multi-word query was throttled
        if not raw and len(query.split()) > 2:
            stopwords = {"the", "a", "an", "news", "latest", "in", "for", "to", "of", "and", "today", "recent"}
            simplified = " ".join([w for w in query.split() if w.lower() not in stopwords][:3])
            if simplified and simplified != query:
                for b_name in ["bing", "auto"]:
                    try:
                        candidate = list(ddgs.text(simplified, backend=b_name, max_results=max_results))
                        if candidate:
                            raw = candidate
                            break
                    except Exception:
                        continue

        if raw:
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
