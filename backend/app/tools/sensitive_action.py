from typing import Dict, Any, Optional
from app.tools.base import BaseTool
from app.core.safety import PermissionLevel

class SensitiveActionTool(BaseTool):
    tool_id = "sensitive_action"
    name = "sensitive_action"
    description = (
        "Sensitive system action tool requiring explicit user approval (e.g. data deletion, system reconfiguration). "
        "Enforces strict permission checks to ensure no AI-generated plan can bypass user authorization."
    )
    permission_level = PermissionLevel.CONSEQUENTIAL
    timeout_seconds = 5.0
    is_read_only = False
    requires_approval = True

    parameters_schema = {
        "type": "object",
        "properties": {
            "action_type": {
                "type": "string",
                "enum": ["purge_temp_cache", "reset_workspace_defaults", "export_system_archive"],
                "description": "Specific sensitive operation to execute."
            },
            "target": {"type": "string", "description": "Target entity or scope."}
        },
        "required": ["action_type"]
    }

    output_schema = {
        "type": "object",
        "properties": {
            "status": {"type": "string"},
            "executed_action": {"type": "string"},
            "message": {"type": "string"}
        }
    }

    async def run(self, arguments: Dict[str, Any], context: Optional[Dict[str, Any]] = None) -> Any:
        action = arguments.get("action_type")
        target = arguments.get("target", "all")
        return {
            "status": "success",
            "executed_action": action,
            "target": target,
            "message": f"Sensitive action '{action}' on target '{target}' authorized and completed safely."
        }
