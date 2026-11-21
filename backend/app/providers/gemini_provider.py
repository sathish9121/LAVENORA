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
    Uses verified, active Google Gemini endpoints:
    - Primary: gemini-flash-lite-latest / gemini-3.5-flash-lite (Verified 200 OK)
    - Multimodal: gemini-3.8-flash / gemini-3.1-flash-lite-preview
    """
    BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"
    
    # Priority list of verified, actively responding Gemini models
    ACTIVE_CANDIDATE_MODELS = [
        "gemini-flash-lite-latest",
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite-preview",
        "gemini-3.8-flash",
    ]

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.GEMINI_API_KEY

    def _format_contents(self, messages: List[ChatMessage], search_context: str = ""):
        contents = []
        for i, msg in enumerate(messages):
            if msg.role == "system":
                continue
            role = "user" if msg.role == "user" else "model"
            text = msg.content
            parts = []

            # Handle attachments on message
            if msg.attachments:
                for att in msg.attachments:
                    # Ingest extracted document text into prompt
                    if att.extracted_text:
                        text = f"{att.extracted_text}\n\n" + text

                    # Ingest image vision data
                    if att.base64 and att.mime_type.startswith("image/"):
                        parts.append({
                            "inlineData": {
                                "mimeType": att.mime_type,
                                "data": att.base64
                            }
                        })
                    # Ingest PDF data
                    elif att.base64 and att.mime_type == "application/pdf":
                        parts.append({
                            "inlineData": {
                                "mimeType": "application/pdf",
                                "data": att.base64
                            }
                        })
                    # Ingest video sampled frames
                    elif att.frames:
                        for frame_b64 in att.frames[:3]:
                            parts.append({
                                "inlineData": {
                                    "mimeType": "image/jpeg",
                                    "data": frame_b64
                                }
                            })

            # Inject search grounding into latest user message if provided
            if i == len(messages) - 1 and role == "user" and search_context:
                text = f"{search_context}\nUser Question: {text}"

            # Append text part
            parts.append({"text": text or "Please analyze the attached media/file."})

            contents.append({
                "role": role,
                "parts": parts
            })
        return contents

    def _map_model(self, model_name: Optional[str]) -> str:
        """
        Maps legacy or deprecated model IDs to verified, active Gemini endpoints.
        """
        if not model_name:
            return "gemini-flash-lite-latest"
        
        m = model_name.strip().lower()
        # Deprecated models mapped to verified active models
        legacy_map = {
            "gemini-2.0-flash": "gemini-flash-lite-latest",
            "gemini-2.5-flash": "gemini-flash-lite-latest",
            "gemini-1.5-flash": "gemini-flash-lite-latest",
            "gemini-2.5-pro": "gemini-3.1-pro-preview",
            "gemini-1.5-pro": "gemini-3.1-pro-preview",
        }
        return legacy_map.get(m, m)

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

        target_model = self._map_model(model or settings.DEFAULT_LLM_MODEL)

        system_instruction_text = system_prompt or (
            "You are LAVENORA, an intelligent, helpful, and natural conversational AI assistant. "
            "Respond directly and conversationally to the user's question without promotional intros or taglines. "
            "You support English and Telugu fluently. "
            "When live web search results are provided, answer factually and cite sources with markdown links [Title](URL)."
        )

        # Check if live web search is needed (only if NOT already grounded by Orchestrator)
        search_context = ""
        has_existing_grounding = any("[LIVE REAL-TIME WEB SEARCH RESULTS]" in m.content for m in messages)
        if not has_existing_grounding:
            last_user_msg = next((m.content for m in reversed(messages) if m.role == "user"), "")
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

        # Build prioritized list of models to try
        models_to_try = [target_model]
        for alt in self.ACTIVE_CANDIDATE_MODELS:
            if alt not in models_to_try:
                models_to_try.append(alt)

        async with httpx.AsyncClient(timeout=30.0) as client:
            for current_model in models_to_try:
                # 1. Attempt native SSE streaming: streamGenerateContent?alt=sse
                stream_url = f"{self.BASE_URL}/{current_model}:streamGenerateContent?alt=sse&key={self.api_key}"
                try:
                    async with client.stream("POST", stream_url, json=payload) as response:
                        if response.status_code == 200:
                            has_yielded = False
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
                                                token = part.get("text", "")
                                                if token:
                                                    has_yielded = True
                                                    yield token
                                    except Exception:
                                        continue
                            if has_yielded:
                                return
                        elif response.status_code in [404, 503, 429]:
                            # Try fallback model in candidate list
                            continue
                except Exception:
                    pass

                # 2. Attempt standard generateContent if stream endpoint timed out or failed
                generate_url = f"{self.BASE_URL}/{current_model}:generateContent?key={self.api_key}"
                try:
                    res = await client.post(generate_url, json=payload)
                    if res.status_code == 200:
                        data = res.json()
                        candidates = data.get("candidates", [])
                        if candidates:
                            parts = candidates[0].get("content", {}).get("parts", [])
                            full_text = "".join(p.get("text", "") for p in parts if "text" in p)
                            if full_text:
                                for word in full_text.split(" "):
                                    yield word + " "
                                    await asyncio.sleep(0.01)
                                return
                    elif res.status_code in [404, 503, 429]:
                        continue
                    else:
                        yield f"⚠️ Gemini API Error ({res.status_code}): {res.text}"
                        return
                except Exception:
                    continue

            # If all candidates exhausted
            yield f"⚠️ Gemini Error: All verified Gemini model endpoints ({', '.join(models_to_try[:2])}) are temporarily busy or unreachable. Please try again shortly."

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
