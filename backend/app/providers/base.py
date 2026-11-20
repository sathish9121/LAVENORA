from abc import ABC, abstractmethod
from typing import AsyncGenerator, List, Optional
from app.schemas.chat import ChatMessage

class BaseLLMProvider(ABC):
    @abstractmethod
    async def stream_chat(
        self,
        messages: List[ChatMessage],
        model: Optional[str] = None,
        temperature: float = 0.7,
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        """Stream conversational tokens from the model."""
        pass

    @abstractmethod
    async def generate_text(
        self,
        messages: List[ChatMessage],
        model: Optional[str] = None,
        temperature: float = 0.7,
        system_prompt: Optional[str] = None
    ) -> str:
        """Generate complete text response."""
        pass
