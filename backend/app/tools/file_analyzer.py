import json
import csv
import io
import os
import re
from pathlib import Path
from typing import Dict, Any, Optional, List
from app.tools.base import BaseTool
from app.core.safety import PermissionLevel

class FileAnalyzerTool(BaseTool):
    tool_id = "file_analyzer"
    name = "file_analyzer"
    description = (
        "Parses, inspects, and extracts insights from uploaded documents and data files (PDF, CSV, JSON, TXT, Code). "
        "Supports full text extraction, tabular statistical summaries, schema discovery, and in-file keyword searching."
    )
    permission_level = PermissionLevel.SAFE
    timeout_seconds = 12.0
    is_read_only = True
    requires_approval = False

    parameters_schema = {
        "type": "object",
        "properties": {
            "content": {"type": "string", "description": "Text content of the file or data to analyze."},
            "file_path": {"type": "string", "description": "Local path to uploaded file (PDF, CSV, JSON, TXT)."},
            "file_name": {"type": "string", "description": "Original file name."},
            "file_type": {"type": "string", "description": "Format/extension: pdf, csv, json, txt, py, etc."},
            "action": {
                "type": "string",
                "enum": ["analyze", "summarize", "search", "schema_inspect"],
                "description": "Specific analytical action to perform."
            },
            "query": {"type": "string", "description": "Keyword or pattern to search within the file when action='search'."}
        }
    }

    output_schema = {
        "type": "object",
        "properties": {
            "format": {"type": "string"},
            "summary": {"type": "string"},
            "metrics": {"type": "object"},
            "search_matches": {"type": "array"}
        }
    }

    def _extract_pdf_text(self, file_path: str) -> str:
        """Extracts text content from a PDF file using pypdf."""
        try:
            import pypdf
            reader = pypdf.PdfReader(file_path)
            extracted = []
            for i, page in enumerate(reader.pages[:25]):  # limit to first 25 pages for speed & safety
                txt = page.extract_text()
                if txt:
                    extracted.append(f"[Page {i+1}]\n{txt.strip()}")
            return "\n\n".join(extracted)
        except Exception as e:
            return f"PDF Extraction Note: {str(e)}"

    async def run(self, arguments: Dict[str, Any], context: Optional[Dict[str, Any]] = None) -> Any:
        content = arguments.get("content", "")
        file_path = arguments.get("file_path", "")
        file_name = arguments.get("file_name", "unnamed_document")
        file_type = (arguments.get("file_type") or file_name.split(".")[-1]).lower()
        action = arguments.get("action", "analyze")
        search_query = arguments.get("query", "").strip()

        # If file_path provided and exists, read content
        if file_path and os.path.exists(file_path):
            if file_path.lower().endswith(".pdf") or file_type == "pdf":
                file_type = "pdf"
                content = self._extract_pdf_text(file_path)
            else:
                try:
                    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                        content = f.read()
                except Exception as ex:
                    return {"error": f"Failed to read file at '{file_path}': {str(ex)}"}

        if not content and not file_path:
            return {"error": "No file content or valid file_path provided for analysis."}

        total_lines = len(content.splitlines())
        total_chars = len(content)
        total_words = len(content.split())

        # -------------------------------------------------------------
        # Action: Search within file content
        # -------------------------------------------------------------
        if action == "search" and search_query:
            matches: List[Dict[str, Any]] = []
            pattern = re.compile(re.escape(search_query), re.IGNORECASE)
            for idx, line in enumerate(content.splitlines(), start=1):
                if pattern.search(line):
                    matches.append({"line_number": idx, "line": line.strip()})
                    if len(matches) >= 20:  # limit to top 20 matches
                        break
            return {
                "format": f"{file_type.upper()} Document Search",
                "summary": f"Found {len(matches)} matching occurrences for query '{search_query}'.",
                "metrics": {"total_lines": total_lines, "match_count": len(matches)},
                "search_matches": matches
            }

        # -------------------------------------------------------------
        # PDF Document Analysis
        # -------------------------------------------------------------
        if file_type == "pdf":
            page_headers = re.findall(r"\[Page \d+\]", content)
            pages_count = len(page_headers) if page_headers else 1
            snippet = content[:500].replace("\n", " ").strip()
            return {
                "format": "PDF Document",
                "summary": f"PDF document with approximately {pages_count} pages, {total_words} words, and {total_chars} characters.",
                "metrics": {
                    "estimated_pages": pages_count,
                    "word_count": total_words,
                    "character_count": total_chars,
                    "preview": snippet + ("..." if len(content) > 500 else "")
                }
            }

        # -------------------------------------------------------------
        # JSON Analysis
        # -------------------------------------------------------------
        if file_type == "json" or content.strip().startswith(("{", "[")):
            try:
                parsed = json.loads(content)
                if isinstance(parsed, list):
                    item_count = len(parsed)
                    sample_keys = list(parsed[0].keys()) if item_count > 0 and isinstance(parsed[0], dict) else []
                    return {
                        "format": "JSON Array",
                        "summary": f"JSON array dataset containing {item_count} items.",
                        "metrics": {
                            "record_count": item_count,
                            "sample_keys": sample_keys[:10],
                            "size_bytes": total_chars
                        }
                    }
                elif isinstance(parsed, dict):
                    keys = list(parsed.keys())
                    return {
                        "format": "JSON Object",
                        "summary": f"JSON structured dictionary with {len(keys)} root attributes: {', '.join(keys[:8])}",
                        "metrics": {
                            "keys_count": len(keys),
                            "root_keys": keys[:15],
                            "size_bytes": total_chars
                        }
                    }
            except Exception:
                pass

        # -------------------------------------------------------------
        # CSV Tabular Analysis
        # -------------------------------------------------------------
        if file_type == "csv" or ("," in content.splitlines()[0] if content else False):
            try:
                reader = csv.reader(io.StringIO(content))
                rows = list(reader)
                if rows:
                    headers = rows[0]
                    data_rows = len(rows) - 1
                    return {
                        "format": "CSV Tabular Dataset",
                        "summary": f"CSV data sheet with {data_rows} rows and {len(headers)} columns.",
                        "metrics": {
                            "columns": headers[:15],
                            "column_count": len(headers),
                            "row_count": data_rows,
                            "sample_row": rows[1] if len(rows) > 1 else []
                        }
                    }
            except Exception:
                pass

        # -------------------------------------------------------------
        # Text & Code Document Analysis
        # -------------------------------------------------------------
        return {
            "format": f"Source / Text File ({file_type})",
            "summary": f"Document '{file_name}' consisting of {total_lines} lines and {total_words} words.",
            "metrics": {
                "line_count": total_lines,
                "word_count": total_words,
                "character_count": total_chars,
                "preview": content[:300].strip()
            }
        }
