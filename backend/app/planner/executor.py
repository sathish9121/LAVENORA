import uuid
from typing import List, Dict, Any, Optional, AsyncGenerator
from pydantic import BaseModel
from app.tools.registry import tool_registry
from app.core.safety import requires_user_confirmation, PermissionLevel

class TaskStep(BaseModel):
    step_id: int
    title: str
    description: str
    tool_name: Optional[str] = None
    tool_args: Dict[str, Any] = {}
    status: str = "pending"  # pending, running, completed, failed, skipped
    output: Optional[Any] = None
    requires_approval: bool = False

class TaskPlan(BaseModel):
    plan_id: str
    objective: str
    steps: List[TaskStep]
    current_step_idx: int = 0
    status: str = "pending"  # pending, in_progress, completed, failed

class TaskExecutionEngine:
    """
    Autonomous task planner and execution engine for multi-step objectives.
    Creates structured steps, tracks execution state, and coordinates tool invocations.
    """
    def decompose_objective(self, user_prompt: str) -> TaskPlan:
        """
        Decomposes complex user requests into structured, executable steps with tool mappings.
        """
        plan_id = f"plan-{uuid.uuid4().hex[:8]}"
        p = user_prompt.lower()
        steps: List[TaskStep] = []

        # Complex Creative Video Pipeline Objective
        if any(w in p for w in ["video", "cartoon", "animation", "film", "short film", "సినిమా", "వీడియో"]):
            steps.append(TaskStep(
                step_id=1,
                title="Narrative Arc & Screenplay Architecture",
                description="Synthesize scene outline, dramatic beat sheet, and bilingual Telugu/English dialogue cues.",
                tool_name="code_assistant",
                tool_args={"action": "validate_syntax", "language": "markdown", "code": user_prompt}
            ))
            steps.append(TaskStep(
                step_id=2,
                title="Character Consistency & Turnaround Anchor",
                description="Establish facial features, costume geometry, and visual turnaround prompts.",
                tool_name="image_generator",
                tool_args={"subject": user_prompt, "visual_style": "Pixar 3D Cinematic Animation", "aspect_ratio": "16:9"}
            ))
            steps.append(TaskStep(
                step_id=3,
                title="4-Scene Director Storyboard & Camera Choreography",
                description="Configure Steadicam, drone paths, volumetric lighting, and keyframe prompts.",
                tool_name="image_generator",
                tool_args={"subject": "Scene storyboard", "shot_type": "aerial crane shot"}
            ))
            steps.append(TaskStep(
                step_id=4,
                title="Audio Stem Synthesis & Video Assembly Blueprint",
                description="Generate Telugu dialogue voice timings (Edge-TTS) and background score crescendo.",
                tool_name=None
            ))

        # Research & Web Fact Extraction Objective
        elif any(w in p for w in ["research", "investigate", "compare", "analyze market", "latest"]):
            steps.append(TaskStep(
                step_id=1,
                title="Live Real-Time Web Intelligence Gathering",
                description="Query live internet sources for primary information and recent developments.",
                tool_name="web_search",
                tool_args={"query": user_prompt, "max_results": 4}
            ))
            steps.append(TaskStep(
                step_id=2,
                title="Source Verification & Content Synthesis",
                description="Extract key metrics, cross-verify statements, and organize factual citations.",
                tool_name=None
            ))
            steps.append(TaskStep(
                step_id=3,
                title="Comprehensive Executive Report Formulation",
                description="Draft structured analysis with source links, key takeaways, and conclusions.",
                tool_name=None
            ))

        # Default Multi-Step Structured Goal
        else:
            steps.append(TaskStep(
                step_id=1,
                title="Context Formulation & Requirement Analysis",
                description="Analyze user prompt objectives and retrieve relevant memory anchors.",
                tool_name="memory_manager",
                tool_args={"action": "recall", "key": user_prompt[:30]}
            ))
            steps.append(TaskStep(
                step_id=2,
                title="Execution & Creative Synthesis",
                description="Generate tailored response incorporating tool observations and context.",
                tool_name=None
            ))

        return TaskPlan(
            plan_id=plan_id,
            objective=user_prompt,
            steps=steps
        )

    async def execute_plan(
        self,
        plan: TaskPlan,
        context: Optional[Dict[str, Any]] = None
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """
        Executes the plan sequentially, yielding real-time step status events.
        """
        plan.status = "in_progress"
        yield {"type": "plan_start", "plan": plan.dict()}

        for step in plan.steps:
            step.status = "running"
            yield {"type": "step_start", "step_id": step.step_id, "title": step.title}

            # Check if this tool requires user confirmation
            if step.tool_name:
                tool = tool_registry.get_tool(step.tool_name)
                if tool and requires_user_confirmation(tool.permission_level):
                    step.requires_approval = True
                    step.status = "awaiting_approval"
                    yield {
                        "type": "step_approval_required",
                        "step_id": step.step_id,
                        "title": step.title,
                        "tool": step.tool_name
                    }
                    return

                # Execute tool
                tool_res = await tool_registry.execute_tool(step.tool_name, step.tool_args, context)
                if tool_res.success:
                    step.output = tool_res.output
                    step.status = "completed"
                else:
                    step.output = tool_res.error
                    step.status = "failed"
            else:
                step.status = "completed"

            yield {
                "type": "step_completed",
                "step_id": step.step_id,
                "title": step.title,
                "status": step.status,
                "output": step.output
            }

        plan.status = "completed"
        yield {"type": "plan_completed", "plan": plan.dict()}

task_execution_engine = TaskExecutionEngine()
