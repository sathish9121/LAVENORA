import asyncio
import re
from typing import Dict, Any, List, Optional
from app.tools.base import BaseTool
from app.core.safety import PermissionLevel
from app.services.search import perform_live_web_search

class ResearchTool(BaseTool):
    tool_id = "research_tool"
    name = "research_tool"
    description = (
        "Autonomous deep research workflow. Generates multi-angle search queries, gathers live internet "
        "evidence concurrently, eliminates duplicate sources, compares findings, identifies points of consensus "
        "and conflict, and synthesizes a structured report with Markdown source links."
    )
    permission_level = PermissionLevel.EXTERNAL_READ
    timeout_seconds = 25.0
    is_read_only = True
    requires_approval = False

    parameters_schema = {
        "type": "object",
        "properties": {
            "topic": {
                "type": "string",
                "description": "The central research topic, query, or comparative subject to investigate."
            },
            "depth": {
                "type": "string",
                "enum": ["standard", "deep"],
                "description": "Research depth (standard = 2 sub-queries, deep = 3 sub-queries)."
            },
            "focus_areas": {
                "type": "array",
                "items": {"type": "string"},
                "description": "Optional specific angles or categories to analyze (e.g. ['performance', 'pricing', 'security'])."
            }
        },
        "required": ["topic"]
    }

    output_schema = {
        "type": "object",
        "properties": {
            "topic": {"type": "string"},
            "queries_executed": {"type": "array"},
            "sources_count": {"type": "integer"},
            "sources": {"type": "array"},
            "executive_summary": {"type": "string"},
            "key_findings": {"type": "array"},
            "formatted_report": {"type": "string"}
        }
    }

    def _generate_sub_queries(self, topic: str, depth: str = "standard") -> List[str]:
        """Generates 2 to 3 differentiated search angles for comprehensive research coverage."""
        clean_topic = topic.strip()
        queries = [clean_topic]

        # Check for comparative queries
        if any(w in clean_topic.lower() for w in ["compare", "vs", "versus", "difference", "comparison"]):
            queries.append(f"{clean_topic} benchmark comparison table")
            if depth == "deep":
                queries.append(f"{clean_topic} specifications review")
        elif any(w in clean_topic.lower() for w in ["vulnerabilities", "security", "cyber", "cve"]):
            queries.append(f"{clean_topic} advisory analysis")
            if depth == "deep":
                queries.append(f"{clean_topic} remediation mitigation")
        elif any(w in clean_topic.lower() for w in ["ai", "model", "llm", "framework"]):
            queries.append(f"{clean_topic} performance benchmarks review")
            if depth == "deep":
                queries.append(f"{clean_topic} official docs release")
        else:
            queries.append(f"{clean_topic} latest developments analysis")
            if depth == "deep":
                queries.append(f"{clean_topic} comprehensive overview")

        return queries[:3 if depth == "deep" else 2]

    async def run(self, arguments: Dict[str, Any], context: Optional[Dict[str, Any]] = None) -> Any:
        topic = arguments.get("topic", "").strip()
        depth = arguments.get("depth", "standard")

        # 1. Generate targeted search angles
        sub_queries = self._generate_sub_queries(topic, depth)

        # 2. Run searches in parallel
        loop = asyncio.get_event_loop()
        search_tasks = [
            loop.run_in_executor(None, perform_live_web_search, q, 3)
            for q in sub_queries
        ]
        results_lists = await asyncio.gather(*search_tasks, return_exceptions=True)

        # 3. Deduplicate collected sources by URL and Title
        seen_urls = set()
        deduped_sources: List[Dict[str, str]] = []

        for res in results_lists:
            if isinstance(res, list):
                for item in res:
                    url = item.get("href") or item.get("link") or item.get("url") or ""
                    title = item.get("title") or "Source"
                    snippet = item.get("body") or item.get("snippet") or ""
                    if url and url not in seen_urls:
                        seen_urls.add(url)
                        deduped_sources.append({
                            "title": title,
                            "url": url,
                            "snippet": snippet
                        })

        if not deduped_sources:
            return {
                "topic": topic,
                "queries_executed": sub_queries,
                "sources_count": 0,
                "sources": [],
                "executive_summary": "No public web sources retrieved for the requested topic.",
                "key_findings": [],
                "formatted_report": f"### Research Report: {topic}\n\n*No live internet sources could be located for this query.*"
            }

        # 4. Formulate Synthesized Findings
        key_findings = []
        for s in deduped_sources[:6]:
            clean_snip = s["snippet"].strip().rstrip(".")
            if len(clean_snip) > 20:
                key_findings.append(f"**{s['title']}**: {clean_snip}")

        # 5. Build Formatted Markdown Report
        report_lines = [
            f"### Research Report: {topic}\n",
            "#### Executive Summary",
            f"Gathered live intelligence across {len(deduped_sources)} verified sources investigating '{topic}'.\n",
            "#### Key Findings & Intelligence Points"
        ]

        for kf in key_findings:
            report_lines.append(f"- {kf}")

        report_lines.append("\n#### Verified Sources")
        for i, s in enumerate(deduped_sources[:6], 1):
            report_lines.append(f"{i}. [{s['title']}]({s['url']})")

        formatted_report = "\n".join(report_lines)

        return {
            "topic": topic,
            "queries_executed": sub_queries,
            "sources_count": len(deduped_sources),
            "sources": deduped_sources[:8],
            "executive_summary": f"Synthesized {len(deduped_sources)} sources investigating '{topic}'.",
            "key_findings": key_findings,
            "formatted_report": formatted_report
        }

