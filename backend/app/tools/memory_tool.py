from typing import Dict, Any, Optional
from app.tools.base import BaseTool
from app.core.safety import PermissionLevel
from app.memory.long_term import long_term_memory_engine

class MemoryTool(BaseTool):
    name = "memory_manager"
    description = (
        "Stores, recalls, or removes personal user facts, learning goals, ongoing projects, "
        "and preferences. Allows the AI to remember or forget information across conversations."
    )
    permission_level = PermissionLevel.WRITE
    timeout_seconds = 8.0
    parameters_schema = {
        "type": "object",
        "properties": {
            "action": {
                "type": "string",
                "enum": ["remember", "recall", "forget", "list"],
                "description": "Operation: 'remember' to save, 'recall' to search, 'forget' to remove, 'list' for all."
            },
            "content": {"type": "string", "description": "The fact, preference, or project to remember or forget."},
            "key": {"type": "string", "description": "Short memory identifier or topic."},
            "category": {
                "type": "string",
                "enum": ["preference", "project", "technology", "goal", "style", "persona", "fact"],
                "description": "Memory category."
            },
            "importance": {"type": "number", "description": "Importance weight from 0.1 to 1.0"}
        },
        "required": ["action"]
    }
    output_schema = {
        "type": "object",
        "properties": {
            "status": {"type": "string"},
            "message": {"type": "string"},
            "result": {"type": "object"}
        }
    }

    async def run(self, arguments: Dict[str, Any], context: Optional[Dict[str, Any]] = None) -> Any:
        user_id = (context.get("user_id") if context else None) or "default_user"
        action = arguments.get("action", "recall")

        # 1. Remember / Save Memory
        if action == "remember":
            content = (arguments.get("content") or arguments.get("value") or "").strip()
            key = arguments.get("key", "").strip()
            category = arguments.get("category", "preference")
            importance = float(arguments.get("importance") or 0.8)

            if not content:
                return {
                    "status": "error",
                    "message": "Memory content is required to remember information."
                }

            saved = await long_term_memory_engine.save_memory(
                user_id=user_id,
                memory_content=content,
                memory_category=category,
                importance=importance,
                key=key or None
            )
            return {
                "status": "success",
                "action": "remember",
                "message": f"Successfully saved to your personal memory: '{content}'",
                "memory": saved
            }

        # 2. Forget / Delete Memory
        elif action == "forget":
            topic = (arguments.get("content") or arguments.get("key") or arguments.get("value") or "").strip()
            if not topic:
                return {
                    "status": "error",
                    "message": "Specify what memory or topic to forget."
                }

            deleted_items = await long_term_memory_engine.forget_memories_by_topic(user_id, topic)
            if deleted_items:
                return {
                    "status": "success",
                    "action": "forget",
                    "message": f"Removed from your personal memory: '{deleted_items[0]}'",
                    "deleted_count": len(deleted_items),
                    "deleted_items": deleted_items
                }
            else:
                return {
                    "status": "not_found",
                    "action": "forget",
                    "message": f"No stored memory found matching '{topic}'.",
                    "deleted_count": 0
                }

        # 3. Recall / Search Relevant Memories
        elif action == "recall":
            query = arguments.get("content") or arguments.get("key") or arguments.get("value") or ""
            recalled = await long_term_memory_engine.search_relevant_memories(user_id, query)
            return {
                "status": "success",
                "action": "recall",
                "recalled_count": len(recalled),
                "memories": recalled
            }

        # 4. List All Memories
        elif action == "list":
            all_mems = await long_term_memory_engine.get_all_memories(user_id)
            return {
                "status": "success",
                "action": "list",
                "total_memories": len(all_mems),
                "memories": all_mems
            }

        return {"status": "error", "message": f"Unknown memory action: {action}"}
