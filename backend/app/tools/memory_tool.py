from typing import Dict, Any, Optional
from app.tools.base import BaseTool
from app.core.safety import PermissionLevel
from app.memory.long_term import long_term_memory_engine

class MemoryTool(BaseTool):
    name = "memory_manager"
    description = (
        "Stores or recalls personal user facts, creative preferences, and project context. "
        "Allows the AI to remember information across sessions or recall specific details."
    )
    permission_level = PermissionLevel.WRITE
    timeout_seconds = 8.0
    parameters_schema = {
        "type": "object",
        "properties": {
            "action": {
                "type": "string",
                "enum": ["remember", "recall", "list"],
                "description": "Operation to perform: 'remember' to save, 'recall' to search, 'list' for all."
            },
            "key": {"type": "string", "description": "Memory identifier or keyword e.g. 'favorite_genre', 'creator_name'."},
            "value": {"type": "string", "description": "The fact or preference to remember."},
            "category": {"type": "string", "enum": ["fact", "preference", "project", "persona"], "description": "Memory category."}
        },
        "required": ["action"]
    }
    output_schema = {
        "type": "object",
        "properties": {
            "status": {"type": "string"},
            "result": {"type": "object"}
        }
    }

    async def run(self, arguments: Dict[str, Any], context: Optional[Dict[str, Any]] = None) -> Any:
        user_id = (context.get("user_id") if context else None) or "default_user"
        action = arguments.get("action", "recall")

        if action == "remember":
            key = arguments.get("key", "").strip()
            value = arguments.get("value", "").strip()
            category = arguments.get("category", "fact")
            if not key or not value:
                return {"error": "Both 'key' and 'value' are required to save a memory."}

            saved = await long_term_memory_engine.save_memory(user_id, key, value, category)
            return {
                "status": "success",
                "message": f"Successfully stored memory: '{key}'",
                "memory": saved
            }

        elif action == "recall":
            query = arguments.get("key") or arguments.get("value") or ""
            recalled = await long_term_memory_engine.search_relevant_memories(user_id, query)
            return {
                "status": "success",
                "recalled_count": len(recalled),
                "memories": recalled
            }

        elif action == "list":
            all_mems = await long_term_memory_engine.get_all_memories(user_id)
            return {
                "status": "success",
                "total_memories": len(all_mems),
                "memories": all_mems
            }

        return {"error": f"Unknown memory action: {action}"}
