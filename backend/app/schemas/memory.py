from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field

class UserMemoryItem(BaseModel):
    id: str
    user_id: str
    memory_content: str
    memory_category: str = "preference"  # preference, project, technology, goal, style, persona, fact
    importance: float = 0.7
    key: Optional[str] = None
    created_at: str
    updated_at: str

class MemoryCreateRequest(BaseModel):
    memory_content: str = Field(..., min_length=2, description="The knowledge or preference to remember.")
    memory_category: Optional[str] = Field("preference", description="Category: preference, project, technology, goal, style, persona, fact")
    importance: Optional[float] = Field(0.7, ge=0.0, le=1.0, description="Relevance weight from 0.0 to 1.0")
    key: Optional[str] = Field(None, description="Optional short topic key or summary slug")

class MemoryUpdateRequest(BaseModel):
    memory_content: Optional[str] = None
    memory_category: Optional[str] = None
    importance: Optional[float] = None
    key: Optional[str] = None

class MemorySearchRequest(BaseModel):
    query: str
    limit: Optional[int] = 5

class MemoryOperationResponse(BaseModel):
    success: bool
    action: str  # "saved", "recalled", "forgotten", "listed"
    message: str
    memory: Optional[UserMemoryItem] = None
    memories: Optional[List[UserMemoryItem]] = None
    count: Optional[int] = 0
