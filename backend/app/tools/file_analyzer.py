import json
import csv
import io
from typing import Dict, Any, Optional
from app.tools.base import BaseTool
from app.core.safety import PermissionLevel

class FileAnalyzerTool(BaseTool):
    name = "file_analyzer"
    description = (
        "Inspects, parses, and summarizes uploaded files or data content (CSV, JSON, Markdown, TXT, Code). "
        "Returns schema structure, row counts, statistical summaries, and text insights."
    )
    permission_level = PermissionLevel.SAFE
    timeout_seconds = 10.0
    parameters_schema = {
        "type": "object",
        "properties": {
            "file_name": {"type": "string", "description": "The name or path of the file."},
            "content": {"type": "string", "description": "The text content of the file."},
            "file_type": {"type": "string", "description": "Optional file extension or format (csv, json, txt, py)."}
        },
        "required": ["content"]
    }
    output_schema = {
        "type": "object",
        "properties": {
            "format": {"type": "string"},
            "summary": {"type": "string"},
            "metrics": {"type": "object"}
        }
    }

    async def run(self, arguments: Dict[str, Any], context: Optional[Dict[str, Any]] = None) -> Any:
        content = arguments.get("content", "")
        file_name = arguments.get("file_name", "unnamed_document")
        file_type = (arguments.get("file_type") or file_name.split(".")[-1]).lower()

        total_lines = len(content.splitlines())
        total_chars = len(content)

        # JSON Analysis
        if file_type == "json" or content.strip().startswith(("{", "[")):
            try:
                parsed = json.loads(content)
                if isinstance(parsed, list):
                    item_count = len(parsed)
                    sample_keys = list(parsed[0].keys()) if item_count > 0 and isinstance(parsed[0], dict) else []
                    return {
                        "format": "JSON Array",
                        "summary": f"JSON list containing {item_count} records.",
                        "metrics": {"record_count": item_count, "sample_keys": sample_keys, "size_bytes": total_chars}
                    }
                elif isinstance(parsed, dict):
                    keys = list(parsed.keys())
                    return {
                        "format": "JSON Object",
                        "summary": f"JSON object with {len(keys)} root keys: {', '.join(keys[:10])}",
                        "metrics": {"keys_count": len(keys), "root_keys": keys[:15], "size_bytes": total_chars}
                    }
            except Exception as e:
                pass

        # CSV Analysis
        if file_type == "csv" or "," in content.splitlines()[0]:
            try:
                reader = csv.reader(io.StringIO(content))
                rows = list(reader)
                if rows:
                    headers = rows[0]
                    data_rows = len(rows) - 1
                    return {
                        "format": "CSV Tabular Data",
                        "summary": f"CSV dataset with {data_rows} rows and {len(headers)} columns.",
                        "metrics": {
                            "columns": headers,
                            "column_count": len(headers),
                            "row_count": data_rows,
                            "sample_first_row": rows[1] if len(rows) > 1 else []
                        }
                    }
            except Exception:
                pass

        # Text / Code Analysis
        return {
            "format": f"Text / Source Document ({file_type})",
            "summary": f"Text file '{file_name}' with {total_lines} lines and {total_chars} characters.",
            "metrics": {
                "line_count": total_lines,
                "character_count": total_chars,
                "word_count": len(content.split())
            }
        }
