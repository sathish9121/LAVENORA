import json
import httpx
import asyncio
from typing import AsyncGenerator, List, Optional
from app.providers.base import BaseLLMProvider
from app.schemas.chat import ChatMessage
from app.core.config import settings
from app.services.search import should_trigger_web_search, perform_live_web_search, format_search_context

class GeminiProvider(BaseLLMProvider):
    """
    Google Gemini API Provider with streaming SSE and Live Web Search.
    Default Model: gemini-3.8-flash (bilingual Telugu/English).
    """
    BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.GEMINI_API_KEY

    def _format_contents(self, messages: List[ChatMessage], search_context: str = ""):
        contents = []
        for i, msg in enumerate(messages):
            if msg.role == "system":
                continue
            role = "user" if msg.role == "user" else "model"
            text = msg.content

            # Inject search grounding into the latest user message
            if i == len(messages) - 1 and role == "user" and search_context:
                text = f"{search_context}\nUser Question: {text}"

            contents.append({
                "role": role,
                "parts": [{"text": text}]
            })
        return contents

    async def stream_chat(
        self,
        messages: List[ChatMessage],
        model: Optional[str] = None,
        temperature: float = 0.7,
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        if not self.api_key:
            yield "⚠️ Gemini Error: GEMINI_API_KEY is not configured on the backend server."
            return

        target_model = model or settings.DEFAULT_LLM_MODEL
        system_instruction_text = system_prompt or (
            "You are LAVENORA — an elite Personal AI Agent & Creative Intelligence Platform. "
            "Tagline: IMAGINE • CREATE • BEYOND. "
            "You excel at natural conversation, real-time factual knowledge, screenplays, 3D cartoons, "
            "and character consistency. You speak naturally in both English and Telugu (తెలుగు) when requested. "
            "When live web search results are provided, cite sources with markdown links [Title](URL)."
        )

        # Check if live web search is needed
        last_user_msg = next((m.content for m in reversed(messages) if m.role == "user"), "")
        search_context = ""
        if last_user_msg and should_trigger_web_search(last_user_msg):
            results = perform_live_web_search(last_user_msg, max_results=4)
            if results:
                search_context = format_search_context(results)

        payload = {
            "contents": self._format_contents(messages, search_context),
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": 4096,
            },
            "systemInstruction": {
                "parts": [{"text": system_instruction_text}]
            }
        }

        # First try generateContent for reliable generation
        generate_url = f"{self.BASE_URL}/{target_model}:generateContent?key={self.api_key}"

        async with httpx.AsyncClient(timeout=45.0) as client:
            try:
                response = await client.post(generate_url, json=payload)
                if response.status_code == 200:
                    data = response.json()
                    candidates = data.get("candidates", [])
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts", [])
                        full_text = "".join(p.get("text", "") for p in parts)
                        
                        # Stream text as words/chunks for smooth real-time SSE effect
                        words = full_text.split(" ")
                        for idx, word in enumerate(words):
                            token = word + (" " if idx < len(words) - 1 else "")
                            yield token
                            await asyncio.sleep(0.015)
                        return
                    else:
                        yield "Received empty response from Gemini."
                        return
                elif response.status_code == 429:
                    yield "⚠️ Gemini Error (429): Rate limit exceeded. Please wait a moment before trying again."
                    return
                else:
                    err_text = response.text
                    yield f"⚠️ Gemini Error ({response.status_code}): {err_text}"
                    return
            except httpx.TimeoutException:
                yield "⚠️ Gemini Request Timeout: The model took too long to respond. Please try again."
                return
            except Exception as e:
                yield f"⚠️ Gemini Connection Error: {str(e)}"
                return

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
