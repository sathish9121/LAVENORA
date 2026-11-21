import json
from typing import Any, Dict, List, Optional
from app.orchestrator.intent import TaskIntent

class ResponseEngine:
    """
    Standardized SSE (Server-Sent Events) formatting engine for LAVENORA.
    Ensures consistent event structure between backend orchestrator and frontend UI.
    """

    @staticmethod
    def sse_event(event_type: str, payload: Dict[str, Any]) -> str:
        data = {"type": event_type, **payload}
        return f"data: {json.dumps(data)}\n\n"

    @classmethod
    def token_chunk(cls, token: str) -> str:
        return cls.sse_event("token", {"token": token})

    @classmethod
    def intent_chunk(cls, intent: TaskIntent) -> str:
        return cls.sse_event("intent", {
            "intent": intent.intent_type,
            "task_type": intent.task_type,
            "complexity": intent.complexity,
            "tool": intent.recommended_tool,
            "language": intent.detected_language,
            "confidence": intent.confidence,
            "reasoning": intent.reasoning
        })

    @classmethod
    def memory_recalled_chunk(cls, count: int, keys: List[str]) -> str:
        return cls.sse_event("memory_recalled", {
            "count": count,
            "keys": keys
        })

    @classmethod
    def tool_start_chunk(cls, tool_name: str, args: Dict[str, Any]) -> str:
        return cls.sse_event("tool_start", {
            "tool": tool_name,
            "args": args
        })

    @classmethod
    def tool_result_chunk(
        cls,
        tool_name: str,
        success: bool,
        output: Optional[Any] = None,
        error: Optional[str] = None
    ) -> str:
        return cls.sse_event("tool_result", {
            "tool": tool_name,
            "success": success,
            "output": output,
            "error": error
        })

    @classmethod
    def plan_chunk(cls, plan_id: str, steps: List[Dict[str, Any]], objective: str) -> str:
        return cls.sse_event("plan_created", {
            "plan_id": plan_id,
            "steps": steps,
            "objective": objective
        })

    @classmethod
    def step_completed_chunk(cls, plan_id: str, step_id: int, status: str, result: Optional[Any] = None) -> str:
        return cls.sse_event("step_completed", {
            "plan_id": plan_id,
            "step_id": step_id,
            "status": status,
            "result": result
        })

    @classmethod
    def routing_chunk(
        cls,
        mode: str,
        provider: str,
        model: str,
        display_name: str,
        category: str,
        complexity: str,
        reason: str
    ) -> str:
        return cls.sse_event("routing", {
            "mode": mode,
            "provider": provider,
            "model": model,
            "display_name": display_name,
            "category": category,
            "complexity": complexity,
            "reason": reason
        })

    @classmethod
    def fallback_chunk(cls, original_model: str, fallback_model: str, reason: str) -> str:
        return cls.sse_event("fallback", {
            "original_model": original_model,
            "fallback_model": fallback_model,
            "reason": reason
        })

    @classmethod
    def error_chunk(cls, error_message: str) -> str:
        return cls.sse_event("error", {"error": error_message})

    @classmethod
    def done_chunk(cls, model: Optional[str] = None, metadata: Optional[Dict[str, Any]] = None) -> str:
        payload = {"done": True}
        if model:
            payload["model"] = model
        if metadata:
            payload.update(metadata)
        return cls.sse_event("done", payload)

response_engine = ResponseEngine()
