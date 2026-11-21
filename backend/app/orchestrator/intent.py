import re
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from app.schemas.chat import ChatMessage
from app.services.search import should_trigger_web_search

class TaskIntent(BaseModel):
    intent_type: str                   # conversational, live_search, url_reading, code_assistance, complex_creative, memory_op
    requires_tool: bool
    recommended_tool: Optional[str] = None
    tool_arguments: Dict[str, Any] = {}
    is_complex_plan: bool = False
    confidence: float = 0.9

def classify_intent(prompt: str, history: Optional[List[ChatMessage]] = None) -> TaskIntent:
    p = prompt.strip().lower()

    # 1. Check for URL reading intent
    url_match = re.search(r"https?://[^\s]+", prompt)
    if url_match:
        return TaskIntent(
            intent_type="url_reading",
            requires_tool=True,
            recommended_tool="web_reader",
            tool_arguments={"url": url_match.group(0)},
            is_complex_plan=False
        )

    # 2. Check for explicit memory commands
    if any(p.startswith(w) for w in ["remember that", "remember my", "గుర్తుంచుకో", "నా పేరు", "save to memory"]):
        # Extract key and value
        key = "user_preference"
        val = prompt
        if "my name is" in p:
            key = "creator_name"
            val = prompt.split("my name is", 1)[1].strip()
        elif "నా పేరు" in prompt:
            key = "creator_name"
            val = prompt.split("నా పేరు", 1)[1].strip()
        return TaskIntent(
            intent_type="memory_op",
            requires_tool=True,
            recommended_tool="memory_manager",
            tool_arguments={"action": "remember", "key": key, "value": val, "category": "preference"}
        )

    # 3. Check for Live Web Search (News, current events, recent data)
    if should_trigger_web_search(prompt):
        return TaskIntent(
            intent_type="live_search",
            requires_tool=True,
            recommended_tool="web_search",
            tool_arguments={"query": prompt, "max_results": 4},
            is_complex_plan=False
        )

    # 4. Check for Code Assistance Intent
    code_indicators = ["def ", "function ", "import ", "const ", "class ", "```", "syntax error", "traceback"]
    if any(ind in prompt for ind in code_indicators):
        return TaskIntent(
            intent_type="code_assistance",
            requires_tool=True,
            recommended_tool="code_assistant",
            tool_arguments={"code": prompt, "language": "python", "action": "validate_syntax"}
        )

    # 5. Check for Complex Creative Multi-Step Pipeline Intent
    creative_pipeline_words = [
        "produce a cartoon", "create a 3d cartoon", "produce a 4-scene", "full movie script",
        "storyboard and video", "పూర్తి సినిమా", "3d కార్టూన్ వీడియో"
    ]
    if any(cp in p for cp in creative_pipeline_words) and len(p) > 25:
        return TaskIntent(
            intent_type="complex_creative",
            requires_tool=True,
            recommended_tool="image_generator",
            tool_arguments={"subject": prompt, "visual_style": "Pixar 3D Cinematic Animation"},
            is_complex_plan=True
        )

    # 6. Default: Pure conversational (Do not unnecessarily invoke tools)
    return TaskIntent(
        intent_type="conversational",
        requires_tool=False,
        recommended_tool=None,
        tool_arguments={},
        is_complex_plan=False
    )
