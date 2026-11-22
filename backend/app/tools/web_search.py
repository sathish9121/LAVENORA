from typing import Dict, Any, Optional
from app.tools.base import BaseTool
from app.core.safety import PermissionLevel
from app.services.search import perform_live_web_search, format_search_context

class WebSearchTool(BaseTool):
    name = "web_search"
    description = (
        "Searches the live internet for recent news, real-time facts, current events, "
        "and real-world information using DuckDuckGo. Returns titles, snippets, and source URLs."
    )
    permission_level = PermissionLevel.EXTERNAL_READ
    timeout_seconds = 12.0
    parameters_schema = {
        "type": "object",
        "properties": {
            "query": {"type": "string", "description": "The search keywords or query."},
            "max_results": {"type": "integer", "description": "Number of results to retrieve (default 4)."}
        },
        "required": ["query"]
    }
    output_schema = {
        "type": "object",
        "properties": {
            "query": {"type": "string"},
            "results": {"type": "array"},
            "formatted_context": {"type": "string"}
        }
    }

    async def run(self, arguments: Dict[str, Any], context: Optional[Dict[str, Any]] = None) -> Any:
        query = arguments.get("query", "").strip()
        if not query:
            return {"error": "Search query cannot be empty."}

        max_results = min(int(arguments.get("max_results", 4)), 8)
        raw_results = perform_live_web_search(query, max_results=max_results)
        results = []
        for r in raw_results:
            link = r.get("href") or r.get("url") or r.get("link") or ""
            results.append({
                "title": r.get("title", ""),
                "href": link,
                "url": link,
                "link": link,
                "body": r.get("body", "") or r.get("snippet", "")
            })
        formatted = format_search_context(results)

        return {
            "query": query,
            "results_count": len(results),
            "results": results,
            "formatted_context": formatted
        }
