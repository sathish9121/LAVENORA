import asyncio
from typing import Dict, Any, List, Optional
from app.tools.base import BaseTool, ToolExecutionResult
from app.tools.web_search import WebSearchTool
from app.tools.web_reader import WebReaderTool
from app.tools.calculator import CalculatorTool
from app.tools.file_analyzer import FileAnalyzerTool
from app.tools.code_assistant import CodeAssistantTool
from app.tools.memory_tool import MemoryTool
from app.tools.research_tool import ResearchTool
from app.tools.image_generator import ImageGeneratorTool
from app.tools.sensitive_action import SensitiveActionTool
from app.core.safety import requires_user_confirmation, PermissionLevel

class ToolRegistry:
    """
    Central modular registry for discovering, inspecting, validating, and safely executing LAVENORA tools.
    Supports single execution, parallel execution of independent read-only tools, and safety gating.
    """
    def __init__(self):
        self._tools: Dict[str, BaseTool] = {}
        # Foundational Core Tools
        self.register(WebSearchTool())
        self.register(WebReaderTool())
        self.register(CalculatorTool())
        self.register(FileAnalyzerTool())
        self.register(CodeAssistantTool())
        self.register(MemoryTool())
        self.register(ResearchTool())
        self.register(ImageGeneratorTool())
        self.register(SensitiveActionTool())

    def register(self, tool: BaseTool):
        """Registers a tool using both its name and tool_id as keys."""
        self._tools[tool.name] = tool
        if tool.tool_id and tool.tool_id != tool.name:
            self._tools[tool.tool_id] = tool

    def unregister(self, tool_name_or_id: str):
        """Removes a tool from the platform."""
        self._tools.pop(tool_name_or_id, None)

    def get_tool(self, tool_name_or_id: str) -> Optional[BaseTool]:
        """Retrieves a registered tool by its name or ID."""
        return self._tools.get(tool_name_or_id)

    def list_tools(self) -> List[Dict[str, Any]]:
        """Returns metadata for all registered tools."""
        # Use set of tool instances to avoid duplicates when both name and tool_id are stored
        unique_tools = {id(t): t for t in self._tools.values()}.values()
        return [
            {
                "tool_id": t.get_id(),
                "name": t.name,
                "description": t.description,
                "permission_level": t.permission_level.value,
                "timeout_seconds": t.timeout_seconds,
                "is_read_only": t.is_read_only,
                "requires_approval": t.requires_approval,
                "parameters_schema": t.parameters_schema,
                "output_schema": t.output_schema
            }
            for t in unique_tools
        ]

    def get_tools_for_llm(self) -> List[Dict[str, Any]]:
        """Formats tools as standard OpenAI / Gemini tool function definitions."""
        unique_tools = {id(t): t for t in self._tools.values()}.values()
        return [
            {
                "type": "function",
                "function": {
                    "name": t.name,
                    "description": t.description,
                    "parameters": t.parameters_schema
                }
            }
            for t in unique_tools
        ]

    async def execute_tool(
        self,
        tool_name_or_id: str,
        arguments: Dict[str, Any],
        context: Optional[Dict[str, Any]] = None
    ) -> ToolExecutionResult:
        """Dispatches a single tool execution with safety checks, schema validation, and timeout management."""
        tool = self.get_tool(tool_name_or_id)
        if not tool:
            return ToolExecutionResult(
                success=False,
                output=None,
                error=f"Tool '{tool_name_or_id}' is not registered in the platform."
            )

        return await tool.execute(arguments, context)

    async def execute_parallel(
        self,
        tool_calls: List[Dict[str, Any]],
        context: Optional[Dict[str, Any]] = None
    ) -> List[ToolExecutionResult]:
        """
        Executes multiple independent tools concurrently using asyncio.gather.
        Guarantees that sensitive/consequential tools are verified before dispatch.
        """
        tasks = []
        for call in tool_calls:
            tool_name = call.get("tool_name") or call.get("tool")
            args = call.get("arguments") or call.get("args") or {}
            tasks.append(self.execute_tool(tool_name, args, context))

        if not tasks:
            return []

        results = await asyncio.gather(*tasks, return_exceptions=True)
        final_results = []
        for r in results:
            if isinstance(r, ToolExecutionResult):
                final_results.append(r)
            elif isinstance(r, Exception):
                final_results.append(ToolExecutionResult(
                    success=False,
                    output=None,
                    error=f"Parallel tool execution exception: {str(r)}"
                ))
            else:
                final_results.append(ToolExecutionResult(
                    success=False,
                    output=None,
                    error="Unknown parallel execution response."
                ))
        return final_results

tool_registry = ToolRegistry()
