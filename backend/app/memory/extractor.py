import re
import asyncio
from typing import List, Dict, Any, Optional
from app.memory.long_term import long_term_memory_engine
from app.core.logging import log_orchestration_event

# Regex patterns for sensitive credentials that must NEVER be stored as memory
SENSITIVE_PATTERNS = [
    r"sk-[A-Za-z0-9_-]{20,}",              # OpenAI keys
    r"AQ\.[A-Za-z0-9_-]{20,}",              # Gemini keys
    r"Bearer\s+[A-Za-z0-9_\-\.]{20,}",      # Bearer tokens
    r"ghp_[A-Za-z0-9]{20,}",                # GitHub tokens
    r"password\s*[:=]\s*\S+",               # Passwords
    r"secret\s*[:=]\s*\S+",                 # Secrets
    r"api[_-]?key\s*[:=]\s*\S+",            # Generic API keys
    r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b.*(?:password|pin|key)", # Email with password
]

# Greetings and transient queries to skip
TRIVIAL_QUERIES = {
    "hi", "hello", "hey", "how are you", "what's up", "who are you", "thanks", "thank you",
    "bye", "goodbye", "good morning", "good evening", "tell me a joke", "how are you doing",
    "how are you doing today", "hi how are you", "hi how are you doing", "hi how are you doing today",
    "thanks a lot", "thank you so much",
    "నమస్కారం", "నమస్తే", "హలో", "హాయ్", "ఎలా ఉన్నావు", "థాంక్స్", "నమస్కారం బాగున్నారా", "బాగున్నారా"
}

CASUAL_PATTERNS = [
    r"^(?:hi|hello|hey|howdy|hola|good\s+(?:morning|afternoon|evening|day))(?:\s+(?:there|friend|bro|ai|lavenora|how\s+are\s+you.*|what\'?s\s+up.*|doing.*))?$",
    r"^(?:how\s+are\s+you|how\s+is\s+it\s+going|how\s+are\s+you\s+doing|what\'?s\s+up|how\s+do\s+you\s+do)(?:\s+(?:today|now|doing))?$",
    r"^(?:thanks|thank\s+you|thx|ty|bye|goodbye|see\s+you|talk\s+to\s+you\s+later)(?:\s+.*)?$",
    r"^(?:ok|okay|cool|great|awesome|got\s+it|nice|understood|fine)[\s!.]*$",
    r"^(?:నమస్కారం|నమస్తే|హలో|హాయ్|ఎలా\s+ఉన్నారు|బాగున్నారా|ఎలా\s+ఉన్నావు)[\s?!.]*$"
]

class MemoryExtractor:
    """
    Intelligent Automatic Memory Extraction Engine.
    Analyzes conversation messages post-turn to identify meaningful, long-term personal facts,
    learning goals, ongoing projects, technologies, and response preferences.
    Runs asynchronously to ensure zero latency impact on AI streaming.
    """

    def contains_sensitive_info(self, text: str) -> bool:
        """Verifies text does not contain API keys, credentials, or sensitive secrets."""
        for pattern in SENSITIVE_PATTERNS:
            if re.search(pattern, text, re.IGNORECASE):
                return True
        return False

    def is_worth_memorizing(self, text: str) -> bool:
        """Determines if a message is potentially useful for future conversations."""
        clean = text.strip().lower()
        if len(clean) < 8:
            return False

        # Punctuation-stripped normalized text
        normalized = re.sub(r"[^\w\s\u0C00-\u0C7F]", " ", clean)
        normalized = " ".join(normalized.split())

        if normalized in TRIVIAL_QUERIES or clean in TRIVIAL_QUERIES:
            return False

        for pat in CASUAL_PATTERNS:
            if re.match(pat, normalized, re.IGNORECASE) or re.match(pat, clean, re.IGNORECASE):
                return False

        # Exclude pure mathematical expressions or trivia queries
        if clean.startswith("what is 2+") or clean.startswith("calculate ") or clean.startswith("convert "):
            return False

        return True

    def extract_candidate_memories(self, user_msg: str, assistant_msg: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Extracts structured memory candidates from user input.
        Returns a list of dicts: [{"memory_content": str, "memory_category": str, "importance": float}]
        """
        if self.contains_sensitive_info(user_msg):
            return []

        if not self.is_worth_memorizing(user_msg):
            return []

        candidates = []
        u = user_msg.strip()
        u_lower = u.lower()

        # 1. Project & Development Work
        # e.g., "I'm currently building a cybersecurity project using Python."
        proj_match = re.search(
            r"(?:i am|i'm|currently|working on|building|developing|creating)\s+(?:a|an)?\s*([a-zA-Z0-9\s\-]+?\s+(?:project|application|app|system|tool|platform|model|game))(?:\s+using|\s+with|\s+in)?\s*([a-zA-Z0-9\s,\.]+)?",
            u,
            re.IGNORECASE
        )
        if proj_match:
            project_name = proj_match.group(1).strip()
            tech_stack = (proj_match.group(2) or "").strip().rstrip(".")
            if len(project_name) > 3:
                content = f"User is developing a {project_name}"
                if tech_stack and len(tech_stack) < 40 and not any(k in tech_stack.lower() for k in ["the", "and", "a"]):
                    content += f" using {tech_stack}"
                candidates.append({
                    "memory_content": content,
                    "memory_category": "project",
                    "importance": 0.85,
                    "key": "ongoing_project"
                })

        # 2. Preferred Language & Explanation Style
        # e.g., "I prefer explanations in simple Telugu."
        pref_match = re.search(
            r"(?:i prefer|please explain in|explain in|give me explanations in|i like explanations in)\s+([a-zA-Z0-9\s]+)",
            u,
            re.IGNORECASE
        )
        if pref_match:
            pref = pref_match.group(1).strip().rstrip(".")
            if len(pref) > 3 and len(pref) < 50:
                candidates.append({
                    "memory_content": f"User prefers explanations in {pref}",
                    "memory_category": "preference",
                    "importance": 0.90,
                    "key": "preferred_explanation_style"
                })

        # Telugu script preference
        if "తెలుగులో వివరించు" in u or "సులభమైన తెలుగులో" in u:
            candidates.append({
                "memory_content": "User prefers explanations in natural, clear Telugu (తెలుగు script)",
                "memory_category": "preference",
                "importance": 0.90,
                "key": "preferred_language_telugu"
            })

        # 3. Technologies & Stack
        # e.g., "I'm using Python and FastAPI for my backend."
        tech_match = re.search(
            r"(?:my stack is|i use|i am using|i code in|i work with)\s+([a-zA-Z0-9\s,\.\+#]+?)(?:\s+for|\s+in|\.|$)",
            u,
            re.IGNORECASE
        )
        if tech_match and not proj_match:
            tech = tech_match.group(1).strip().rstrip(".")
            if len(tech) > 2 and len(tech) < 50 and not any(w in tech.lower() for w in ["the", "this", "it", "something"]):
                candidates.append({
                    "memory_content": f"User works with {tech}",
                    "memory_category": "technology",
                    "importance": 0.80,
                    "key": "technology_stack"
                })

        # 4. Learning Goals & Objectives
        # e.g., "I want to learn machine learning" or "I am studying cybersecurity"
        goal_match = re.search(
            r"(?:i am learning|i'm studying|i want to learn|i want to master|my goal is to learn)\s+([a-zA-Z0-9\s\-]+?)(?:\.|$)",
            u,
            re.IGNORECASE
        )
        if goal_match:
            goal = goal_match.group(1).strip().rstrip(".")
            if len(goal) > 3 and len(goal) < 60:
                candidates.append({
                    "memory_content": f"User is learning {goal}",
                    "memory_category": "goal",
                    "importance": 0.80,
                    "key": "learning_goal"
                })

        # 5. Creator Alias / Name
        # e.g., "My name is Vikram" or "Call me Arjun"
        name_match = re.search(
            r"(?:my name is|call me|i am called)\s+([A-Z][a-zA-Z0-9]+)",
            u
        )
        if name_match:
            name = name_match.group(1).strip()
            if len(name) > 1 and len(name) < 30:
                candidates.append({
                    "memory_content": f"User's name is {name}",
                    "memory_category": "persona",
                    "importance": 0.95,
                    "key": "creator_name"
                })

        return candidates

    async def extract_and_save_async(
        self,
        user_message: str,
        assistant_message: Optional[str] = None,
        user_id: Optional[str] = "default_user"
    ) -> None:
        """
        Background task: extracts candidate memories and saves them to long-term memory.
        Operates without blocking the user response stream.
        """
        clean_user_id = user_id or "default_user"

        try:
            candidates = self.extract_candidate_memories(user_message, assistant_message)
            for c in candidates:
                saved = await long_term_memory_engine.save_memory(
                    user_id=clean_user_id,
                    memory_content=c["memory_content"],
                    memory_category=c["memory_category"],
                    importance=c["importance"],
                    key=c.get("key")
                )
                log_orchestration_event("memory_auto_extracted", {
                    "user_id": clean_user_id,
                    "key": saved.get("key"),
                    "category": saved.get("memory_category"),
                    "content": saved.get("memory_content")
                })
        except Exception as e:
            # Safe non-fatal logging
            print(f"[MemoryExtractor] Background extraction notice: {e}")

memory_extractor = MemoryExtractor()
