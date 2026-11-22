import re
from typing import List, Dict, Any, Optional, Set
from pydantic import BaseModel
from app.schemas.chat import ChatMessage, AttachmentMetadata
from app.services.search import should_trigger_web_search

class ClassificationResult(BaseModel):
    category: str                      # casual_conversation, simple_question, coding, debugging, reasoning, research, web_search, creative_writing, document_analysis, image_analysis, multimodal, long_context
    complexity: str                    # LOW, MEDIUM, HIGH
    required_capabilities: List[str]
    requires_tool: bool = False
    recommended_tool: Optional[str] = None
    tool_arguments: Dict[str, Any] = {}
    is_complex_plan: bool = False
    confidence: float = 0.95
    detected_language: str = "auto"
    reasoning: str = ""

CASUAL_GREETINGS = {
    "hi", "hello", "hey", "hola", "greetings", "good morning", "good afternoon", "good evening",
    "how are you", "how are you doing", "what's up", "whats up", "who are you", "what can you do",
    "who made you", "what is your name", "tell me a joke", "thank you", "thanks", "bye", "goodbye",
    "how are you today", "how are you doing today", "how is it going", "hows it going",
    "hi how are you", "hello how are you", "hi how are you doing", "hello how are you doing",
    "hi how are you doing today", "hello how are you doing today", "hey how are you doing today",
    "నమస్కారం", "నమస్తే", "హలో", "హాయ్", "ఎలా ఉన్నావు", "నువ్వు ఎవరు", "నీ పేరు ఏమిటి",
    "ధన్యవాదాలు", "థాంక్స్", "బాగున్నారా"
}

DEBUG_KEYWORDS = [
    "traceback", "stack trace", "syntaxerror", "typeerror", "valueerror", "indexerror",
    "keyerror", "attributeerror", "exception in thread", "fix this error", "fix this bug",
    "why is my code failing", "resolve this error", "error code:", "errno"
]

CODING_PATTERNS = [
    r"write\s+(?:a\s+)?(?:python|javascript|typescript|c\+\+|rust|go|java|bash|sql|html|css|react|fastapi)\s+(?:script|program|code|function|app|query|component)",
    r"how\s+(?:do\s+i|to)\s+(?:implement|code|write|create|build)\s+.*\s+in\s+(?:python|javascript|typescript|c\+\+|rust|go|java|sql)",
    r"def\s+[a-zA-Z_]\w*\s*\(",
    r"function\s+[a-zA-Z_]\w*\s*\(",
    r"class\s+[A-Z]\w*[\s\(:]",
    r"import\s+(?:react|fastapi|torch|numpy|pandas|sys|os|math|asyncio)",
    r"```[a-zA-Z]*\n"
]

REASONING_PATTERNS = [
    r"explain\s+(?:this\s+)?(?:complex\s+)?system\s+architecture",
    r"compare\s+trade-?offs\s+between",
    r"step\s+by\s+step\s+(?:proof|deduction|reasoning|analysis)",
    r"design\s+a\s+(?:distributed|high-throughput|fault-tolerant|scalable)\s+system",
    r"mathematical\s+proof\s+for",
    r"analyze\s+the\s+algorithmic\s+complexity"
]

CREATIVE_PATTERNS = [
    r"write\s+(?:a\s+)?(?:story|screenplay|scene|dialogue|poem|song|script)",
    r"character\s+(?:bio|description|profile|dialogue)",
    r"cinematic\s+(?:script|direction|treatment)",
    r"creative\s+writing"
]

RESEARCH_PATTERNS = [
    r"(?:in-depth|comprehensive|extensive)\s+(?:research|survey|study|literature\s+review)",
    r"deep\s+dive\s+into",
    r"academic\s+analysis\s+of"
]

def detect_language(text: str) -> str:
    """Detects if prompt uses Telugu script."""
    if re.search(r"[\u0C00-\u0C7F]", text):
        return "telugu"
    return "english"

class RequestClassifier:
    """
    Intelligent, lightweight request intent and complexity classifier.
    Operates in sub-millisecond execution time using rule-based heuristics.
    """

    def classify(
        self,
        prompt: str,
        messages: Optional[List[ChatMessage]] = None,
        attachments: Optional[List[AttachmentMetadata]] = None
    ) -> ClassificationResult:
        p = prompt.strip()
        p_lower = p.lower()
        clean_p = re.sub(r"[^\w\s\u0C00-\u0C7F]", "", p_lower).strip()
        lang = detect_language(p)
        words = p.split()
        word_count = len(words)

        # ---------------------------------------------------------
        # 1. Attachment-Driven Multimodal Analysis
        # ---------------------------------------------------------
        has_video = False
        has_image = False
        has_doc = False

        if attachments:
            for att in attachments:
                if att.frames or att.file_type == "video" or (att.mime_type and att.mime_type.startswith("video/")):
                    has_video = True
                elif att.file_type == "image" or (att.mime_type and att.mime_type.startswith("image/")):
                    has_image = True
                elif att.file_type == "document" or att.extracted_text or (att.mime_type and att.mime_type in ["application/pdf", "text/plain", "text/csv"]):
                    has_doc = True

        if has_video or (has_image and has_doc):
            return ClassificationResult(
                category="multimodal",
                complexity="HIGH",
                required_capabilities=["multimodal", "images", "files"],
                confidence=0.98,
                detected_language=lang,
                reasoning="Multiple media modalities attached (video frames or combined documents + images)."
            )

        if has_image:
            return ClassificationResult(
                category="image_analysis",
                complexity="MEDIUM",
                required_capabilities=["multimodal", "images"],
                confidence=0.98,
                detected_language=lang,
                reasoning="Image attachment detected for visual inspection."
            )

        if has_doc:
            return ClassificationResult(
                category="document_analysis",
                complexity="MEDIUM",
                required_capabilities=["files", "long_context"],
                confidence=0.98,
                detected_language=lang,
                reasoning="Document attached for contextual text extraction and analysis."
            )

        # Also check textual references to attachments
        if re.search(r"analyze\s+this\s+(?:uploaded\s+)?image|what\s+is\s+in\s+this\s+(?:image|picture|photo)", p_lower):
            return ClassificationResult(
                category="image_analysis",
                complexity="MEDIUM",
                required_capabilities=["multimodal", "images"],
                confidence=0.95,
                detected_language=lang,
                reasoning="Textual prompt requests image inspection."
            )

        # ---------------------------------------------------------
        # 2. Long Context Analysis
        # ---------------------------------------------------------
        if word_count > 2500 or len(p) > 12000 or re.search(r"analyze\s+this\s+(?:100-page|long|full|entire)\s+document", p_lower):
            return ClassificationResult(
                category="long_context",
                complexity="HIGH",
                required_capabilities=["long_context", "reasoning"],
                confidence=0.95,
                detected_language=lang,
                reasoning="Extensive context length requires large context window model."
            )

        # ---------------------------------------------------------
        # 3. Fast Path: Casual Conversation (Greetings & Small Talk)
        # ---------------------------------------------------------
        is_casual = (
            clean_p in CASUAL_GREETINGS
            or (word_count <= 4 and any(clean_p.startswith(g) for g in ["hi ", "hello ", "hey ", "నమస్కారం ", "హలో ", "howdy ", "hola "]))
            or bool(re.search(r"^(?:hi|hello|hey|greetings|good\s+(?:morning|afternoon|evening))[,\s\!]*(?:how\s+(?:are\s+you|are\s+you\s+doing|is\s+it\s+going)|whats\s+up|what's\s+up)?(?:\s+today)?\??$", p_lower))
            or bool(re.search(r"^how\s+are\s+you(?:\s+doing)?(?:\s+today)?\??$", p_lower))
            or bool(re.search(r"^how('?s|\s+is)\s+it\s+going(?:\s+today)?\??$", p_lower))
        )
        if is_casual:
            return ClassificationResult(
                category="casual_conversation",
                complexity="LOW",
                required_capabilities=["fast", "chat"],
                confidence=0.99,
                detected_language=lang,
                reasoning="Simple greeting or casual conversational pleasantry."
            )

        # ---------------------------------------------------------
        # 4. Mathematical Calculations, Percentages, and Conversions
        # ---------------------------------------------------------
        is_coding_request = any(re.search(pat, p, re.IGNORECASE) for pat in CODING_PATTERNS) or any(
            k in p_lower for k in ["python program", "python code", "write a function", "write code", "fix python", "react hook", "sql query", "fastapi", "write a script", "write script"]
        )

        math_patterns = [
            r"calculate\s+[\d\.\(\)]+",
            r"calculate\s+(?:the\s+)?(?:sum|difference|product|percentage|quotient|total|math|expression)\b",
            r"calculate\s+(?:[\d\.]+\s*%)",
            r"\bcalculate\b.*?\b[\d\.]+",
            r"percentage\s+(?:increase|decrease|growth|change)\s+from\s+[\d\.]+\s+to\s+[\d\.]+",
            r"\b[\d\.]+\s*%\s+of\s+[\d\.]+",
            r"convert\s+[\d\.]+\s+(?:celsius|fahrenheit|km|miles|kg|lbs|mb|gb|meters|feet)\s+to\s+[a-zA-Z]+",
            r"what\s+is\s+[\d\.]+\s*[\+\-\*\/\^]\s*[\d\.]+",
            r"sqrt\([\d\.]+\)",
            r"\b[\d\.]+\s*(?:\+|\-|\*|\/|\^|\%)\s*[\d\.]+\b"
        ]
        if not is_coding_request and any(re.search(pat, p_lower) for pat in math_patterns):
            return ClassificationResult(
                category="simple_question" if word_count < 8 else "reasoning",
                complexity="LOW",
                required_capabilities=["fast", "tools"],
                requires_tool=True,
                recommended_tool="calculator",
                tool_arguments={"expression": p},
                confidence=0.98,
                detected_language=lang,
                reasoning="Exact mathematical calculation or percentage evaluation requested."
            )

        # ---------------------------------------------------------
        # 5. Explicit Personal Memory Operations (Remember, Forget, Recall)
        # ---------------------------------------------------------
        memory_triggers = [
            "remember that", "remember this", "save to memory", "forget that", "delete memory",
            "what is my name", "what do you remember about me", "do you remember my"
        ]
        if any(mt in p_lower for mt in memory_triggers):
            mem_action = "forget" if any(ft in p_lower for ft in ["forget", "delete"]) else ("recall" if any(rt in p_lower for rt in ["what is my", "what do you remember", "do you remember"]) else "remember")
            return ClassificationResult(
                category="casual_conversation",
                complexity="LOW",
                required_capabilities=["chat", "tools"],
                requires_tool=True,
                recommended_tool="memory_manager",
                tool_arguments={"action": mem_action, "content": p},
                confidence=0.98,
                detected_language=lang,
                reasoning=f"Explicit long-term personal memory directive ({mem_action})."
            )

        # ---------------------------------------------------------
        # 6. Debugging & Error Analysis
        # ---------------------------------------------------------
        if any(dk in p_lower for dk in DEBUG_KEYWORDS) or "```" in p and any(e in p for e in ["Error", "Exception", "failed"]):
            return ClassificationResult(
                category="debugging",
                complexity="HIGH",
                required_capabilities=["coding", "debugging", "reasoning"],
                confidence=0.96,
                detected_language=lang,
                reasoning="Error message or debugging request detected."
            )

        # ---------------------------------------------------------
        # 5. Live Web Search & Current Information
        # ---------------------------------------------------------
        if should_trigger_web_search(p) or any(k in p_lower for k in [
            "latest news", "today's news", "breaking news", "who won", "stock price of",
            "weather in", "vulnerabilities today", "news today"
        ]):
            return ClassificationResult(
                category="web_search",
                complexity="MEDIUM",
                required_capabilities=["web_search", "tools"],
                requires_tool=True,
                recommended_tool="web_search",
                tool_arguments={"query": p, "max_results": 4},
                confidence=0.96,
                detected_language=lang,
                reasoning="Query demands real-time or recent current information from live web search."
            )

        # ---------------------------------------------------------
        # 6. Coding & Development
        # ---------------------------------------------------------
        if any(re.search(pat, p, re.IGNORECASE) for pat in CODING_PATTERNS) or any(
            k in p_lower for k in ["python program", "python code", "write a function", "write code", "fix python", "react hook", "sql query", "fastapi"]
        ):
            c_level = "HIGH" if any(w in p_lower for w in ["algorithm", "optimize", "architecture", "microservice", "async"]) else "MEDIUM"
            return ClassificationResult(
                category="coding",
                complexity=c_level,
                required_capabilities=["coding"],
                confidence=0.95,
                detected_language=lang,
                reasoning="Software engineering, algorithm, or programming request."
            )

        # ---------------------------------------------------------
        # 7. Deep Reasoning & System Architecture
        # ---------------------------------------------------------
        if any(re.search(pat, p, re.IGNORECASE) for pat in REASONING_PATTERNS) or any(
            k in p_lower for k in ["explain this system architecture", "system design", "trade-offs between", "deductive reasoning"]
        ):
            return ClassificationResult(
                category="reasoning",
                complexity="HIGH",
                required_capabilities=["reasoning"],
                confidence=0.95,
                detected_language=lang,
                reasoning="Complex architectural, logical, or deductive reasoning task."
            )

        # ---------------------------------------------------------
        # 8. In-Depth Research & Comparative Investigations
        # ---------------------------------------------------------
        if any(re.search(pat, p, re.IGNORECASE) for pat in RESEARCH_PATTERNS) or (
            any(w in p_lower for w in ["compare", "comparison"]) and any(w in p_lower for w in ["model", "models", "table", "framework", "specifications", "tools", "features"])
        ):
            return ClassificationResult(
                category="research",
                complexity="HIGH",
                required_capabilities=["research", "reasoning"],
                requires_tool=True,
                recommended_tool="research_tool",
                tool_arguments={"topic": p, "depth": "deep"},
                is_complex_plan=True,
                confidence=0.96,
                detected_language=lang,
                reasoning="Comprehensive multi-angle research and comparative analysis requested."
            )

        # ---------------------------------------------------------
        # 9. Creative Writing & Screenplay
        # ---------------------------------------------------------
        if any(re.search(pat, p, re.IGNORECASE) for pat in CREATIVE_PATTERNS) or any(
            k in p_lower for k in ["write a story", "screenplay", "poem", "cinematic script", "dialogue between"]
        ):
            return ClassificationResult(
                category="creative_writing",
                complexity="MEDIUM",
                required_capabilities=["creative", "chat"],
                confidence=0.94,
                detected_language=lang,
                reasoning="Narrative, cinematic, or creative text synthesis."
            )

        # ---------------------------------------------------------
        # 10. Simple Question (Definition, Fact, Concept)
        # ---------------------------------------------------------
        if word_count <= 15 and (
            p_lower.startswith(("what is", "what are", "who is", "who was", "where is", "when did", "define", "explain"))
            or re.search(r"what\s+is\s+[a-zA-Z0-9\s]+\??$", p_lower)
        ):
            return ClassificationResult(
                category="simple_question",
                complexity="LOW",
                required_capabilities=["fast", "chat"],
                confidence=0.95,
                detected_language=lang,
                reasoning="Concise definitional or general factual knowledge question."
            )

        # ---------------------------------------------------------
        # Default Fallback: Conversational Standard
        # ---------------------------------------------------------
        return ClassificationResult(
            category="casual_conversation" if word_count < 10 else "simple_question",
            complexity="LOW" if word_count < 15 else "MEDIUM",
            required_capabilities=["fast", "chat"],
            confidence=0.85,
            detected_language=lang,
            reasoning="General conversational inquiry."
        )

request_classifier = RequestClassifier()
