import asyncio
import uuid
from typing import List, Dict, Any, Optional, AsyncGenerator, Set
from pydantic import BaseModel
from app.tools.registry import tool_registry
from app.core.safety import requires_user_confirmation, PermissionLevel

class TaskStep(BaseModel):
    step_id: int
    title: str
    description: str
    tool_name: Optional[str] = None
    tool_args: Dict[str, Any] = {}
    depends_on: List[int] = []         # Step IDs that must complete before this step runs
    status: str = "pending"            # pending, running, completed, failed, skipped, awaiting_approval
    output: Optional[Any] = None
    error: Optional[str] = None
    requires_approval: bool = False
    retry_count: int = 0
    max_retries: int = 2

class TaskPlan(BaseModel):
    plan_id: str
    objective: str
    steps: List[TaskStep]
    status: str = "pending"            # pending, in_progress, completed, failed
    execution_summary: str = ""

class TaskExecutionEngine:
    """
    Autonomous task planner and multi-tool execution engine for LAVENORA.
    Decomposes complex objectives into dependency graphs, executes independent steps
    concurrently in parallel, processes dependent steps sequentially, and tracks execution state.
    """

    def is_complex_objective(self, prompt: str) -> bool:
        """Determines if a prompt warrants multi-step task planning."""
        p = prompt.strip().lower()
        # Fast exit for greetings, simple questions, and basic chit-chat
        if len(p.split()) <= 4:
            return False
        if any(p.startswith(g) for g in ["hi", "hello", "hey", "what is", "who is", "define", "how are you"]):
            return False

        # Multi-step triggers
        triggers = [
            "compare", "table", "research and", "step by step plan", "multi-step",
            "first search", "then calculate", "investigate and prepare", "deep research"
        ]
        return any(t in p for t in triggers)

    def decompose_objective(self, user_prompt: str) -> TaskPlan:
        """
        Decomposes complex user requests into structured, executable steps with dependency relations.
        """
        plan_id = f"plan-{uuid.uuid4().hex[:8]}"
        p = user_prompt.lower()
        steps: List[TaskStep] = []

        # -------------------------------------------------------------
        # Scenario 1: Comparative Multi-Model / Multi-Topic Research
        # e.g., "Compare the latest three AI models and prepare a table"
        # -------------------------------------------------------------
        if any(w in p for w in ["compare", "vs", "versus"]) and any(w in p for w in ["model", "ai", "table", "framework", "technology"]):
            steps.append(TaskStep(
                step_id=1,
                title="Multi-Angle Intelligence Gathering",
                description=f"Conduct comprehensive research across primary sources investigating '{user_prompt[:50]}...'",
                tool_name="research_tool",
                tool_args={"topic": user_prompt, "depth": "deep"},
                depends_on=[]
            ))
            steps.append(TaskStep(
                step_id=2,
                title="Specification Extraction & Data Normalization",
                description="Extract benchmark metrics, architecture specifications, and parameters from collected evidence.",
                tool_name="file_analyzer",
                tool_args={"action": "analyze", "content": "Extracting comparative matrix attributes"},
                depends_on=[1]
            ))
            steps.append(TaskStep(
                step_id=3,
                title="Structured Comparison Matrix & Report Generation",
                description="Synthesize verified findings into a formatted Markdown comparison table with citations.",
                tool_name=None,
                depends_on=[2]
            ))

        # -------------------------------------------------------------
        # Scenario 2: Calculation with Context or Percentage Comparison
        # e.g., "Calculate the percentage increase from 450 to 600"
        # -------------------------------------------------------------
        elif any(w in p for w in ["calculate", "math", "percentage", "increase from", "decrease from"]):
            steps.append(TaskStep(
                step_id=1,
                title="Exact Mathematical Computation",
                description="Perform verified mathematical evaluation using secure backend calculator.",
                tool_name="calculator",
                tool_args={"expression": user_prompt},
                depends_on=[]
            ))
            steps.append(TaskStep(
                step_id=2,
                title="Result Verification & Explanatory Formulation",
                description="Verify computed values and articulate exact step-by-step arithmetic deduction.",
                tool_name=None,
                depends_on=[1]
            ))

        # -------------------------------------------------------------
        # Scenario 3: Deep Research / Cybersecurity / Real-Time Investigation
        # e.g., "Find the latest cybersecurity news and explain it simply"
        # -------------------------------------------------------------
        elif any(w in p for w in ["research", "investigate", "latest", "news", "vulnerabilities", "security"]):
            steps.append(TaskStep(
                step_id=1,
                title="Live Real-Time Web Intelligence Query",
                description="Query live internet for verified primary source reports and security advisories.",
                tool_name="web_search",
                tool_args={"query": user_prompt, "max_results": 4},
                depends_on=[]
            ))
            steps.append(TaskStep(
                step_id=2,
                title="Source Verification & Factual Synthesis",
                description="Cross-check reported incidents, eliminate duplicates, and extract verifiable sources.",
                tool_name=None,
                depends_on=[1]
            ))
            steps.append(TaskStep(
                step_id=3,
                title="Executive Briefing & Language Adaptation",
                description="Produce clear briefing explaining findings simply in user's preferred language.",
                tool_name=None,
                depends_on=[2]
            ))

        # -------------------------------------------------------------
        # Scenario 4: General Multi-Step Objective
        # -------------------------------------------------------------
        else:
            steps.append(TaskStep(
                step_id=1,
                title="Requirement Decomposition & Context Anchor",
                description="Analyze user prompt requirements and recall verified personal preferences.",
                tool_name="memory_manager",
                tool_args={"action": "recall", "content": user_prompt[:40]},
                depends_on=[]
            ))
            steps.append(TaskStep(
                step_id=2,
                title="Synthesis & Final Solution Generation",
                description="Synthesize context and generate complete response fulfilling the objective.",
                tool_name=None,
                depends_on=[1]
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
        Executes the plan respecting dependencies, running independent ready steps
        in parallel where possible, and sequential dependent steps.
        Yields real-time step events for UI activity tracking.
        """
        plan.status = "in_progress"
        yield {"type": "plan_start", "plan_id": plan.plan_id, "objective": plan.objective, "total_steps": len(plan.steps)}

        completed_steps: Set[int] = set()
        step_outputs: Dict[int, Any] = {}

        while len(completed_steps) < len(plan.steps):
            # Find all steps whose dependencies have satisfied and haven't run yet
            ready_steps = [
                s for s in plan.steps
                if s.step_id not in completed_steps
                and s.status == "pending"
                and all(dep in completed_steps for dep in s.depends_on)
            ]

            if not ready_steps:
                # No ready steps remaining (either cyclic dependency or all steps handled)
                break

            # Separate into tool steps and non-tool steps
            tool_steps = [s for s in ready_steps if s.tool_name]
            non_tool_steps = [s for s in ready_steps if not s.tool_name]

            # Mark non-tool steps completed immediately
            for s in non_tool_steps:
                s.status = "completed"
                completed_steps.add(s.step_id)
                yield {
                    "type": "step_completed",
                    "plan_id": plan.plan_id,
                    "step_id": s.step_id,
                    "title": s.title,
                    "status": "completed",
                    "output": "Synthesized context"
                }

            # Execute tool steps (in parallel if multiple independent ready tool steps exist)
            if tool_steps:
                for s in tool_steps:
                    s.status = "running"
                    yield {
                        "type": "step_start",
                        "plan_id": plan.plan_id,
                        "step_id": s.step_id,
                        "title": s.title,
                        "tool": s.tool_name
                    }

                # Helper to execute a single step with retry support
                async def execute_single_step(step: TaskStep) -> None:
                    tool = tool_registry.get_tool(step.tool_name)
                    if not tool:
                        step.status = "failed"
                        step.error = f"Tool '{step.tool_name}' is not registered."
                        return

                    # Inject outputs from dependencies if relevant
                    step_ctx = dict(context or {})
                    if step.depends_on:
                        step_ctx["dependency_outputs"] = {dep: step_outputs.get(dep) for dep in step.depends_on}

                    # Retry loop for recoverable failures
                    while step.retry_count <= step.max_retries:
                        tool_res = await tool.execute(step.tool_args, step_ctx)
                        if tool_res.success:
                            step.status = "completed"
                            step.output = tool_res.output
                            step_outputs[step.step_id] = tool_res.output
                            return
                        else:
                            step.retry_count += 1
                            step.error = tool_res.error
                            if tool_res.metadata.get("approval_required"):
                                step.status = "awaiting_approval"
                                return

                    step.status = "failed"

                # Run tool steps concurrently
                await asyncio.gather(*[execute_single_step(s) for s in tool_steps])

                for s in tool_steps:
                    completed_steps.add(s.step_id)
                    yield {
                        "type": "step_completed",
                        "plan_id": plan.plan_id,
                        "step_id": s.step_id,
                        "title": s.title,
                        "status": s.status,
                        "output": s.output,
                        "error": s.error
                    }

        all_success = all(s.status == "completed" for s in plan.steps)
        plan.status = "completed" if all_success else "partial"
        yield {
            "type": "plan_completed",
            "plan_id": plan.plan_id,
            "status": plan.status,
            "steps": [s.model_dump() if hasattr(s, "model_dump") else s.dict() for s in plan.steps]
        }

task_execution_engine = TaskExecutionEngine()
