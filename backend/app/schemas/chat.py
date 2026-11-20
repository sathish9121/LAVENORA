from typing import List, Optional, Literal
from pydantic import BaseModel, Field

class ChatMessage(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str

class ChatStreamRequest(BaseModel):
    messages: List[ChatMessage]
    provider: Optional[str] = "gemini"
    model: Optional[str] = "gemini-2.0-flash"
    temperature: Optional[float] = 0.7
    max_tokens: Optional[int] = 2048
    system_prompt: Optional[str] = None
    language: Optional[str] = "auto"  # auto, telugu, english

class HealthResponse(BaseModel):
    status: str
    app: str
    version: str
    environment: str
