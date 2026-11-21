from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field

class AttachmentMetadata(BaseModel):
    id: Optional[str] = None
    file_name: str
    file_type: str  # 'image', 'document', 'video'
    mime_type: str
    storage_path: Optional[str] = None
    url: Optional[str] = None
    file_size: Optional[int] = 0
    base64: Optional[str] = None  # Base64 string for direct LLM multimodal processing
    extracted_text: Optional[str] = None  # Extracted text from PDF, DOCX, CSV, XLSX, TXT
    frames: Optional[List[str]] = None  # Sampled video frames as base64 images

class ChatMessage(BaseModel):
    id: Optional[str] = None
    role: Literal["user", "assistant", "system"]
    content: str
    model: Optional[str] = None
    attachments: Optional[List[AttachmentMetadata]] = None
    created_at: Optional[str] = None

class ChatStreamRequest(BaseModel):
    conversation_id: Optional[str] = None
    messages: List[ChatMessage]
    provider: Optional[str] = "gemini"
    model: Optional[str] = "gemini-flash-lite-latest"
    temperature: Optional[float] = 0.7
    max_tokens: Optional[int] = 2048
    system_prompt: Optional[str] = None
    language: Optional[str] = "auto"  # auto, telugu, english
    attachments: Optional[List[AttachmentMetadata]] = None

class ConversationSummary(BaseModel):
    id: str
    title: str
    created_at: str
    updated_at: str
    last_message: Optional[str] = None

class ConversationDetail(BaseModel):
    id: str
    title: str
    created_at: str
    updated_at: str
    messages: List[ChatMessage] = []

class ConversationUpdate(BaseModel):
    title: str

class HealthResponse(BaseModel):
    status: str
    app: str
    version: str
    environment: str
