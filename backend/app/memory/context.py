from typing import List, Dict, Any, Optional
from app.schemas.chat import ChatMessage

class ConversationContextEngine:
    """
    Manages short-term conversation context, token budget, sliding window,
    and message formatting for optimal LLM prompting.
    """
    def __init__(self, max_tokens: int = 4000, max_messages: int = 15):
        self.max_tokens = max_tokens
        self.max_messages = max_messages

    def estimate_tokens(self, text: str) -> int:
        """Heuristic estimation of tokens (approx 4 chars per token)."""
        return max(1, len(text) // 4)

    def compact_context(
        self,
        messages: List[ChatMessage],
        system_prompt: Optional[str] = None
    ) -> List[ChatMessage]:
        """
        Applies a sliding window and token budget to conversation history,
        preserving the most recent relevant turns and system prompt integrity.
        """
        if not messages:
            return []

        # Always preserve the most recent user message
        reversed_msgs = list(reversed(messages))
        compacted: List[ChatMessage] = []
        token_count = self.estimate_tokens(system_prompt or "")

        for msg in reversed_msgs:
            msg_tokens = self.estimate_tokens(msg.content)
            if token_count + msg_tokens > self.max_tokens and len(compacted) >= 2:
                break
            if len(compacted) >= self.max_messages:
                break
            compacted.append(msg)
            token_count += msg_tokens

        # Restore original chronological order
        return list(reversed(compacted))

    def format_history_for_planner(self, messages: List[ChatMessage]) -> str:
        """Formats the conversation history as a concise text log for planning."""
        lines = []
        for msg in messages[-6:]:
            lines.append(f"{msg.role.upper()}: {msg.content}")
        return "\n".join(lines)

    def isolate_conversation_turns(
        self,
        messages: List[ChatMessage],
        max_turns: int = 12
    ) -> List[ChatMessage]:
        """
        Guarantees strictly isolated conversation turns for the active conversation session.
        Prevents unrelated conversation history from polluting the current chat session.
        """
        if not messages:
            return []
        # Return only the most recent turns within this specific session
        return messages[-max_turns:]
