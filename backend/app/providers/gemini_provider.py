import json
import httpx
from typing import AsyncGenerator, List, Optional
from app.providers.base import BaseLLMProvider
from app.schemas.chat import ChatMessage
from app.core.config import settings

class GeminiProvider(BaseLLMProvider):
    """
    Google Gemini API Provider with streaming SSE support.
    Supports Gemini 2.0 Flash, Gemini 1.5 Pro, and multilingual storytelling (Telugu & English).
    """
    BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.GEMINI_API_KEY

    def _format_contents(self, messages: List[ChatMessage]):
        contents = []
        for msg in messages:
            if msg.role == "system":
                continue  # Handled via system_instruction
            role = "user" if msg.role == "user" else "model"
            contents.append({
                "role": role,
                "parts": [{"text": msg.content}]
            })
        return contents

    async def stream_chat(
        self,
        messages: List[ChatMessage],
        model: Optional[str] = None,
        temperature: float = 0.7,
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        target_model = model or settings.DEFAULT_LLM_MODEL
        url = f"{self.BASE_URL}/{target_model}:streamGenerateContent?alt=sse&key={self.api_key}"
        
        system_instruction_text = system_prompt or (
            "You are LAVENORA — an elite Personal AI Agent & Creative Intelligence Platform. "
            "Tagline: IMAGINE • CREATE • BEYOND. "
            "You excel at natural conversation, screenplays, story creation, 3D cartoons, cinematic video design, "
            "and character consistency. You speak naturally in both English and Telugu when requested."
        )

        payload = {
            "contents": self._format_contents(messages),
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": 4096,
            },
            "systemInstruction": {
                "parts": [{"text": system_instruction_text}]
            }
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            async with client.stream("POST", url, json=payload) as response:
                if response.status_code != 200:
                    err_body = await response.aread()
                    yield f"Error from Gemini API ({response.status_code}): {err_body.decode('utf-8')}"
                    return

                async for line in response.aiter_lines():
                    if line.startswith("data: "):
                        data_str = line[6:].strip()
                        if not data_str:
                            continue
                        try:
                            chunk = json.loads(data_str)
                            candidates = chunk.get("candidates", [])
                            if candidates:
                                parts = candidates[0].get("content", {}).get("parts", [])
                                for part in parts:
                                    text = part.get("text", "")
                                    if text:
                                        yield text
                        except Exception:
                            continue

    async def generate_text(
        self,
        messages: List[ChatMessage],
        model: Optional[str] = None,
        temperature: float = 0.7,
        system_prompt: Optional[str] = None
    ) -> str:
        chunks = []
        async for chunk in self.stream_chat(messages, model, temperature, system_prompt):
            chunks.append(chunk)
        return "".join(chunks)
