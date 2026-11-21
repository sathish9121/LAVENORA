import asyncio
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from app.core.safety import PermissionLevel
from app.core.logging import log_tool_execution, ExecutionTimer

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
    Enforces standardized execution, timeout bounds, schemas, and safety levels.
    """
    name: str
    description: str
    parameters_schema: Dict[str, Any]
    output_schema: Dict[str, Any]
    permission_level: PermissionLevel = PermissionLevel.SAFE
    timeout_seconds: float = 15.0

    @abstractmethod
    async def run(self, arguments: Dict[str, Any], context: Optional[Dict[str, Any]] = None) -> Any:
        """Core tool logic implementation."""
        pass

    async def execute(
        self,
        arguments: Dict[str, Any],
        context: Optional[Dict[str, Any]] = None
    ) -> ToolExecutionResult:
        """Executes the tool wrapped in safety, timeout limits, and telemetry."""
        with ExecutionTimer(f"TOOL_{self.name}", {"args": list(arguments.keys())}) as timer:
            try:
                # Enforce execution timeout limit
                result = await asyncio.wait_for(
                    self.run(arguments, context),
                    timeout=self.timeout_seconds
                )
                duration = timer.duration_ms
                log_tool_execution(self.name, duration, True, context.get("user_id") if context else None)
                return ToolExecutionResult(
                    success=True,
                    output=result,
                    duration_ms=duration
                )
            except asyncio.TimeoutError:
                duration = timer.duration_ms
                err = f"Tool '{self.name}' timed out after {self.timeout_seconds} seconds."
                log_tool_execution(self.name, duration, False, context.get("user_id") if context else None)
                return ToolExecutionResult(
                    success=False,
                    output=None,
                    error=err,
                    duration_ms=duration
                )
            except Exception as e:
                duration = timer.duration_ms
                err = f"Tool '{self.name}' execution failed: {str(e)}"
                log_tool_execution(self.name, duration, False, context.get("user_id") if context else None)
                return ToolExecutionResult(
                    success=False,
                    output=None,
                    error=err,
                    duration_ms=duration
                )
