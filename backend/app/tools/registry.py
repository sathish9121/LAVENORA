from typing import Dict, Any, List, Optional
from app.tools.base import BaseTool, ToolExecutionResult
from app.tools.web_search import WebSearchTool
from app.tools.web_reader import WebReaderTool
from app.tools.file_analyzer import FileAnalyzerTool
from app.tools.code_assistant import CodeAssistantTool
from app.tools.memory_tool import MemoryTool
from app.tools.image_generator import ImageGeneratorTool
from app.core.safety import requires_user_confirmation

class ToolRegistry:
    """
    Central modular registry for discovering, inspecting, and safely executing LAVENORA tools.
    """
    def __init__(self):
        self._tools: Dict[str, BaseTool] = {}
        # Auto-register foundational tools
        self.register(WebSearchTool())
        self.register(WebReaderTool())
        self.register(FileAnalyzerTool())
        self.register(CodeAssistantTool())
        self.register(MemoryTool())
        self.register(ImageGeneratorTool())

    def register(self, tool: BaseTool):
        """Registers a new tool into the platform."""
        self._tools[tool.name] = tool

    def unregister(self, tool_name: str):
        """Removes a tool from the platform."""
        self._tools.pop(tool_name, None)

    def get_tool(self, tool_name: str) -> Optional[BaseTool]:
        """Retrieves a registered tool by its unique name."""
        return self._tools.get(tool_name)

    def list_tools(self) -> List[Dict[str, Any]]:
        """Returns metadata for all registered tools."""
        return [
            {
                "name": t.name,
                "description": t.description,
                "permission_level": t.permission_level.value,
                "timeout_seconds": t.timeout_seconds,
                "parameters_schema": t.parameters_schema,
                "output_schema": t.output_schema
            }
            for t in self._tools.values()
        ]

    def get_tools_for_llm(self) -> List[Dict[str, Any]]:
        """Formats tools as standard OpenAI / Gemini tool function definitions."""
        return [
            {
                "type": "function",
                "function": {
                    "name": t.name,
                    "description": t.description,
                    "parameters": t.parameters_schema
                }
            }
            for t in self._tools.values()
        ]

    async def execute_tool(
        self,
        tool_name: str,
        arguments: Dict[str, Any],
        context: Optional[Dict[str, Any]] = None
    ) -> ToolExecutionResult:
        """Dispatches tool execution with safety checks and timeout management."""
        tool = self.get_tool(tool_name)
        if not tool:
            return ToolExecutionResult(
                success=False,
                output=None,
                error=f"Tool '{tool_name}' is not registered in the platform."
            )

        # Check if action requires user confirmation
        if requires_user_confirmation(tool.permission_level):
            confirmed = context.get("user_confirmed", False) if context else False
            if not confirmed:
                return ToolExecutionResult(
                    success=False,
                    output=None,
                    error=f"Consequential action '{tool_name}' requires explicit user confirmation before execution."
                )

        return await tool.execute(arguments, context)

tool_registry = ToolRegistry()
