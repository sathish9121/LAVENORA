import re
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from app.schemas.chat import ChatMessage
from app.services.search import should_trigger_web_search

class TaskIntent(BaseModel):
    intent_type: str                   # conversational, explanation, coding, current_information, creative_writing, file_analysis, memory_op, complex_task
    task_type: str                     # Normalized category
    complexity: str                    # low, medium, high
    requires_tool: bool
    recommended_tool: Optional[str] = None
    tool_arguments: Dict[str, Any] = {}
    is_complex_plan: bool = False
    confidence: float = 0.95
    detected_language: str = "auto"    # "telugu", "english", "auto"
    reasoning: str = ""

# Common greetings and simple conversation phrases (both English and Telugu)
CONVERSATIONAL_PHRASES = {
    "hi", "hello", "hey", "hola", "greetings", "good morning", "good afternoon", "good evening",
    "how are you", "how are you doing", "what's up", "who are you", "what can you do",
    "who made you", "what is your name", "tell me a joke", "thank you", "thanks", "bye", "goodbye",
    "నమస్కారం", "నమస్తే", "హలో", "హాయ్", "ఎలా ఉన్నావు", "నువ్వు ఎవరు", "నీ పేరు ఏమిటి",
    "ధన్యవాదాలు", "థాంక్స్", "సహాయం చెయ్యి"
}

def detect_language(text: str) -> str:
    """Detects whether the prompt contains Telugu script."""
    # Telugu unicode block: \u0C00 - \u0C7F
    if re.search(r"[\u0C00-\u0C7F]", text):
        return "telugu"
    return "english"

def classify_intent(prompt: str, history: Optional[List[ChatMessage]] = None) -> TaskIntent:
    """
    Intelligent Request Understanding Engine.
    Analyzes user message to determine intent, complexity, task type, and whether tools are necessary.
    Guarantees simple conversational messages are handled quickly without unnecessary tool calls.
    """
    p = prompt.strip()
    p_lower = p.lower()
    clean_p = re.sub(r"[^\w\s]", "", p_lower).strip()
    lang = detect_language(prompt)

    # 1. Simple Conversation Check (Fast Path - DO NOT overcomplicate)
    if clean_p in CONVERSATIONAL_PHRASES or len(clean_p.split()) <= 3 and any(clean_p.startswith(cp) for cp in ["hi ", "hello ", "hey ", "నమస్కారం ", "హలో "]):
        return TaskIntent(
            intent_type="conversational",
            task_type="conversational",
            complexity="low",
            requires_tool=False,
            recommended_tool=None,
            tool_arguments={},
            is_complex_plan=False,
            confidence=0.98,
            detected_language=lang,
            reasoning="Simple conversational greeting or pleasantry. Direct model dispatch."
        )

    # 2. Check for URL reading intent
    url_match = re.search(r"https?://[^\s]+", prompt)
    if url_match:
        return TaskIntent(
            intent_type="url_reading",
            task_type="web_retrieval",
            complexity="medium",
            requires_tool=True,
            recommended_tool="web_reader",
            tool_arguments={"url": url_match.group(0)},
            is_complex_plan=False,
            confidence=0.95,
            detected_language=lang,
            reasoning=f"Detected external URL ({url_match.group(0)}). Invoking webpage reader."
        )

    # 3. Check for Explicit Personal Memory Operations (Remember, Forget, Recall)
    forget_triggers = [
        "forget that", "forget my", "forget this", "delete memory", "remove memory",
        "forget about", "మర్చిపో", "తీసివేయి"
    ]
    if any(ft in p_lower for ft in forget_triggers):
        target_topic = prompt
        for ft in forget_triggers:
            if ft in p_lower:
                idx = p_lower.find(ft)
                target_topic = prompt[idx + len(ft):].strip().strip(":.-")
                break
        if not target_topic:
            target_topic = "recent context"

        return TaskIntent(
            intent_type="memory_op",
            task_type="memory_deletion",
            complexity="low",
            requires_tool=True,
            recommended_tool="memory_manager",
            tool_arguments={"action": "forget", "content": target_topic},
            is_complex_plan=False,
            confidence=0.98,
            detected_language=lang,
            reasoning=f"User instructed to forget topic '{target_topic}' from personal memory."
        )

    memory_triggers = [
        "remember that", "remember this", "remember my", "save to memory", "my name is", "my alias is",
        "my favorite", "i prefer", "గుర్తుంచుకో", "నా పేరు", "నా ప్రాజెక్ట్", "గుర్తుపెట్టుకో",
        "what is my name", "what do you remember about me", "do you remember my"
    ]
    if any(mt in p_lower for mt in memory_triggers):
        if "what is my name" in p_lower or "what do you remember" in p_lower or "do you remember" in p_lower or "నా గురించి నీకు ఏమి తెలుసు" in prompt:
            return TaskIntent(
                intent_type="memory_op",
                task_type="memory_retrieval",
                complexity="low",
                requires_tool=True,
                recommended_tool="memory_manager",
                tool_arguments={"action": "recall", "content": prompt},
                is_complex_plan=False,
                confidence=0.95,
                detected_language=lang,
                reasoning="User querying personal profile / long-term memory."
            )

        # Explicit remember
        clean_content = prompt
        category = "preference"
        key = "user_preference"

        for prefix in ["remember that", "remember this", "remember:", "remember", "save to memory:"]:
            if prefix in p_lower:
                idx = p_lower.find(prefix)
                clean_content = prompt[idx + len(prefix):].strip().strip(":.-")
                break

        if "my name is" in p_lower or "my alias is" in p_lower:
            key = "creator_name"
            m = re.search(r"(?:my name is|my alias is)\s+([^\.\,\n]+)", prompt, re.IGNORECASE)
            extracted_name = m.group(1).strip() if m else (prompt.split()[-1] if prompt.split() else "User")
            clean_content = f"User's name is {extracted_name}"
            category = "persona"
        elif "నా పేరు" in prompt:
            key = "creator_name"
            m = re.search(r"నా పేరు\s+([^\.\,\n]+)", prompt)
            extracted_name = m.group(1).strip() if m else prompt
            clean_content = f"User's name is {extracted_name}"
            category = "persona"
        elif "project is" in p_lower or "building a" in p_lower or "developing" in p_lower:
            key = "ongoing_project"
            category = "project"
        elif "prefer" in p_lower or "language is" in p_lower:
            key = "preferred_style"
            category = "preference"

        return TaskIntent(
            intent_type="memory_op",
            task_type="memory_storage",
            complexity="low",
            requires_tool=True,
            recommended_tool="memory_manager",
            tool_arguments={
                "action": "remember",
                "content": clean_content or prompt,
                "category": category,
                "key": key,
                "importance": 0.95
            },
            is_complex_plan=False,
            confidence=0.97,
            detected_language=lang,
            reasoning=f"User instructed to remember '{clean_content}' in personal memory."
        )

    # 4. Check for File / Structured Data Analysis
    data_indicators = ["analyze this data", "parse this json", "analyze this csv", "summarize this data", "csv:", "json:"]
    has_json_or_csv_structure = (
        (p.startswith("{") and p.endswith("}")) or
        (p.startswith("[") and p.endswith("]")) or
        ("id,name," in p_lower or "col1,col2" in p_lower)
    )
    if any(di in p_lower for di in data_indicators) or (has_json_or_csv_structure and len(p) > 40):
        return TaskIntent(
            intent_type="file_analysis",
            task_type="data_analysis",
            complexity="medium",
            requires_tool=True,
            recommended_tool="file_analyzer",
            tool_arguments={"content": prompt, "file_name": "user_input_data"},
            is_complex_plan=False,
            confidence=0.92,
            detected_language=lang,
            reasoning="Structured data payload detected for file/data analysis."
        )

    # 5. Check for Real-Time / Live Web Search Queries
    if should_trigger_web_search(prompt):
        return TaskIntent(
            intent_type="current_information",
            task_type="live_search",
            complexity="medium",
            requires_tool=True,
            recommended_tool="web_search",
            tool_arguments={"query": prompt, "max_results": 4},
            is_complex_plan=False,
            confidence=0.95,
            detected_language=lang,
            reasoning="Query requires real-time factual grounding or current events from live web."
        )

    # 6. Check for Complex Multi-Step Production Pipeline Intent
    has_complex_subject = any(s in p_lower for s in [
        "3d cartoon", "full movie", "pipeline", "4-scene", "multi-scene", "production pipeline",
        "storyboard and video", "end-to-end", "పూర్తి సినిమా", "3d కార్టూన్", "సినిమా ప్రాజెక్ట్"
    ])
    has_creative_action = any(a in p_lower for a in [
        "produce", "create", "make", "generate", "build", "దర్శకత్వం", "రాయి", "చెయ్యి"
    ])
    if has_complex_subject and has_creative_action and len(p) > 20:
        return TaskIntent(
            intent_type="complex_task",
            task_type="creative_pipeline",
            complexity="high",
            requires_tool=True,
            recommended_tool="image_generator",
            tool_arguments={"subject": prompt, "visual_style": "Pixar 3D Cinematic Animation"},
            is_complex_plan=True,
            confidence=0.92,
            detected_language=lang,
            reasoning="Multi-stage creative project requiring structured task execution plan."
        )

    # 7. Check for Coding Tasks
    # Distinguish between code validation (has code block ```) and code generation request
    code_block_match = re.search(r"```(?:\w+)?\n([\s\S]+?)```", prompt)
    if code_block_match:
        return TaskIntent(
            intent_type="coding",
            task_type="code_validation",
            complexity="medium",
            requires_tool=True,
            recommended_tool="code_assistant",
            tool_arguments={"code": code_block_match.group(1), "language": "python", "action": "validate_syntax"},
            is_complex_plan=False,
            confidence=0.94,
            detected_language=lang,
            reasoning="Extracted embedded code block for AST inspection and syntax verification."
        )

    coding_keywords = ["write a python", "write a function", "write code", "fix this error", "debug this", "typescript function", "create a react component", "sql query for"]
    if any(ck in p_lower for ck in coding_keywords):
        return TaskIntent(
            intent_type="coding",
            task_type="code_generation",
            complexity="medium",
            requires_tool=False,
            recommended_tool=None,
            tool_arguments={},
            is_complex_plan=False,
            confidence=0.93,
            detected_language=lang,
            reasoning="Code synthesis request. Dispatched directly to LLM code intelligence."
        )

    # 8. Check for Creative Writing Intent
    creative_keywords = [
        "write a story", "tell a story", "screenplay", "write a dialogue", "write a poem",
        "కథ రాయి", "ఒక మంచి కథ", "సంభాషణలు", "కథను వివరించు", "cinematic scene", "script for"
    ]
    if any(ck in p_lower for ck in creative_keywords):
        return TaskIntent(
            intent_type="creative_writing",
            task_type="creative_writing",
            complexity="medium",
            requires_tool=False,
            recommended_tool=None,
            tool_arguments={},
            is_complex_plan=False,
            confidence=0.92,
            detected_language=lang,
            reasoning="Creative narrative / scriptwriting task. Handled by creative intelligence."
        )

    # 9. Check for Conceptual Explanation Intent
    explanation_keywords = ["explain", "how does", "what is the concept of", "why does", "difference between", "వివరించు", "ఎలా పనిచేస్తుంది", "తేడా ఏమిటి"]
    if any(ek in p_lower for ek in explanation_keywords):
        return TaskIntent(
            intent_type="explanation",
            task_type="conceptual_explanation",
            complexity="medium",
            requires_tool=False,
            recommended_tool=None,
            tool_arguments={},
            is_complex_plan=False,
            confidence=0.90,
            detected_language=lang,
            reasoning="Conceptual explanation inquiry. Handled via informative generation."
        )

    # 10. Default Conversational Fallback
    return TaskIntent(
        intent_type="conversational",
        task_type="general_chat",
        complexity="low",
        requires_tool=False,
        recommended_tool=None,
        tool_arguments={},
        is_complex_plan=False,
        confidence=0.85,
        detected_language=lang,
        reasoning="General conversation query. No external tools needed."
    )
