import asyncio
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from app.core.safety import PermissionLevel, requires_user_confirmation
from app.core.logging import log_tool_execution, ExecutionTimer
from app.tools.validator import validate_tool_arguments

class ToolExecutionResult:
    def __init__(
        self,
        success: bool,
        output: Any,
        error: Optional[str] = None,
        duration_ms: float = 0.0,
        metadata: Optional[Dict[str, Any]] = None
    ):
        self.success = success
        self.output = output
        self.error = error
        self.duration_ms = duration_ms
        self.metadata = metadata or {}

    def to_dict(self) -> Dict[str, Any]:
        return {
            "success": self.success,
            "output": self.output,
            "error": self.error,
            "duration_ms": self.duration_ms,
            "metadata": self.metadata
        }

class BaseTool(ABC):
    """
    Abstract base class for all LAVENORA modular tools.
    Enforces standardized execution, argument validation, timeout bounds, schemas, and safety levels.
    """
    tool_id: Optional[str] = None
    name: str
    description: str
    parameters_schema: Dict[str, Any] = {}
    output_schema: Dict[str, Any] = {}
    permission_level: PermissionLevel = PermissionLevel.SAFE
    timeout_seconds: float = 15.0
    is_read_only: bool = True
    requires_approval: bool = False

    def get_id(self) -> str:
        return self.tool_id or self.name

    @abstractmethod
    async def run(self, arguments: Dict[str, Any], context: Optional[Dict[str, Any]] = None) -> Any:
        """Core tool logic implementation."""
        pass

    async def execute(
        self,
        arguments: Dict[str, Any],
        context: Optional[Dict[str, Any]] = None
    ) -> ToolExecutionResult:
        """Executes the tool wrapped in safety, permission checks, argument validation, timeout limits, and telemetry."""
        ctx = context or {}
        with ExecutionTimer(f"TOOL_{self.name}", {"args": list(arguments.keys())}) as timer:
            # 1. Argument validation
            is_valid, validation_error = validate_tool_arguments(self.parameters_schema, arguments)
            if not is_valid:
                duration = timer.duration_ms
                log_tool_execution(self.name, duration, False, ctx.get("user_id"))
                return ToolExecutionResult(
                    success=False,
                    output=None,
                    error=f"Invalid arguments for tool '{self.name}': {validation_error}",
                    duration_ms=duration,
                    metadata={"validation_failed": True}
                )

            # 2. Permission and User Confirmation check
            needs_approval = self.requires_approval or requires_user_confirmation(self.permission_level)
            if needs_approval:
                user_confirmed = ctx.get("user_confirmed", False)
                if not user_confirmed:
                    duration = timer.duration_ms
                    log_tool_execution(self.name, duration, False, ctx.get("user_id"))
                    return ToolExecutionResult(
                        success=False,
                        output=None,
                        error=f"User approval required: Action '{self.name}' is sensitive or irreversible.",
                        duration_ms=duration,
                        metadata={"approval_required": True}
                    )

            # 3. Execution with Timeout guard
            try:
                result = await asyncio.wait_for(
                    self.run(arguments, ctx),
                    timeout=self.timeout_seconds
                )
                duration = timer.duration_ms
                log_tool_execution(self.name, duration, True, ctx.get("user_id"))
                return ToolExecutionResult(
                    success=True,
                    output=result,
                    duration_ms=duration
                )
            except asyncio.TimeoutError:
                duration = timer.duration_ms
                err = f"Tool '{self.name}' timed out after {self.timeout_seconds} seconds."
                log_tool_execution(self.name, duration, False, ctx.get("user_id"))
                return ToolExecutionResult(
                    success=False,
                    output=None,
                    error=err,
                    duration_ms=duration,
                    metadata={"timeout": True}
                )
            except Exception as e:
                duration = timer.duration_ms
                err = f"Tool '{self.name}' execution failed: {str(e)}"
                log_tool_execution(self.name, duration, False, ctx.get("user_id"))
                return ToolExecutionResult(
                    success=False,
                    output=None,
                    error=err,
                    duration_ms=duration
                )
