from typing import Dict, Any, Optional
from fastapi import APIRouter, Request
from pydantic import BaseModel
from app.planner.executor import task_execution_engine

router = APIRouter(prefix="/tasks", tags=["Task Planning & Execution"])

class CreatePlanRequest(BaseModel):
    objective: str
    user_confirmed: bool = False

@router.post("/plan")
async def create_plan(body: CreatePlanRequest):
    """Decomposes a complex objective into sequential sub-tasks with assigned tools."""
    plan = task_execution_engine.decompose_objective(body.objective)
    return plan.dict()
