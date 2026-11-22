from typing import Dict, Any, List
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from app.tools.registry import tool_registry

router = APIRouter(prefix="/tools", tags=["Tool Registry"])

class ToolExecuteRequest(BaseModel):
    tool_name: str
    arguments: Dict[str, Any]
    user_confirmed: bool = False

class ParallelToolExecuteRequest(BaseModel):
    tool_calls: List[Dict[str, Any]]
    user_confirmed: bool = False

@router.get("")
async def list_available_tools():
    """Returns metadata, descriptions, and JSON schemas for all registered tools."""
    return {
        "count": len(tool_registry.list_tools()),
        "tools": tool_registry.list_tools()
    }

@router.post("/execute")
async def execute_tool_directly(req: Request, body: ToolExecuteRequest):
    """Direct execution endpoint for registered tools with context and safety gating."""
    context = {"user_id": "direct_caller", "user_confirmed": body.user_confirmed}
    result = await tool_registry.execute_tool(body.tool_name, body.arguments, context)
    return result.to_dict()

@router.post("/execute-parallel")
async def execute_tools_parallel(req: Request, body: ParallelToolExecuteRequest):
    """Executes multiple independent tools concurrently in parallel."""
    context = {"user_id": "direct_caller", "user_confirmed": body.user_confirmed}
    results = await tool_registry.execute_parallel(body.tool_calls, context)
    return {
        "count": len(results),
        "results": [r.to_dict() for r in results]
    }
