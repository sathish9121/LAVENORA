import re
import httpx
from typing import Dict, Any, Optional
from app.tools.base import BaseTool
from app.core.safety import PermissionLevel

class WebReaderTool(BaseTool):
    name = "web_reader"
    description = (
        "Fetches and extracts clean, readable text from a specified webpage URL. "
        "Useful for reading articles, documentation, or detailed research sources."
    )
    permission_level = PermissionLevel.EXTERNAL_READ
    timeout_seconds = 15.0
    parameters_schema = {
        "type": "object",
        "properties": {
            "url": {"type": "string", "description": "The HTTP or HTTPS URL of the webpage to read."}
        },
        "required": ["url"]
    }
    output_schema = {
        "type": "object",
        "properties": {
            "url": {"type": "string"},
            "title": {"type": "string"},
            "content": {"type": "string"},
            "length": {"type": "integer"}
        }
    }

    async def run(self, arguments: Dict[str, Any], context: Optional[Dict[str, Any]] = None) -> Any:
        url = arguments.get("url", "").strip()
        if not url.startswith("http://") and not url.startswith("https://"):
            return {"error": "Invalid URL. Must begin with http:// or https://"}

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
        }

        async with httpx.AsyncClient(timeout=12.0, follow_redirects=True, headers=headers) as client:
            resp = await client.get(url)
            if resp.status_code != 200:
                return {"error": f"Failed to fetch webpage. HTTP status {resp.status_code}"}

            html = resp.text

            # Extract title
            title_match = re.search(r"<title[^>]*>(.*?)</title>", html, re.IGNORECASE | re.DOTALL)
            title = title_match.group(1).strip() if title_match else "Webpage"

            # Strip scripts, styles, and SVG
            cleaned = re.sub(r"<(script|style|svg|noscript)[^>]*>.*?</\1>", " ", html, flags=re.IGNORECASE | re.DOTALL)
            # Replace paragraph tags with newlines
            cleaned = re.sub(r"<(p|br|div|h[1-6]|li)[^>]*>", "\n", cleaned, flags=re.IGNORECASE)
            # Remove remaining HTML tags
            cleaned = re.sub(r"<[^>]+>", " ", cleaned)
            # Normalize whitespace
            cleaned = re.sub(r"\n\s*\n+", "\n\n", cleaned)
            cleaned = re.sub(r"[ \t]+", " ", cleaned).strip()

            # Truncate content to readable limits (approx 3000 chars)
            max_len = 3500
            truncated = cleaned[:max_len] + ("..." if len(cleaned) > max_len else "")

            return {
                "url": url,
                "title": title,
                "content": truncated,
                "length": len(cleaned)
            }
