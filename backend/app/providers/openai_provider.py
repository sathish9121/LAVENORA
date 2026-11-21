import json
import httpx
from typing import AsyncGenerator, List, Optional
from app.providers.base import BaseLLMProvider
from app.schemas.chat import ChatMessage
from app.core.config import settings
from app.services.search import should_trigger_web_search, perform_live_web_search, format_search_context

class OpenAIProvider(BaseLLMProvider):
    """
    OpenAI-compatible LLM Provider with streaming support and Live Web Search.
    Default Model: gpt-4o-mini / gpt-4o.
    """
    BASE_URL = "https://api.openai.com/v1/chat/completions"

    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or settings.OPENAI_API_KEY

    async def stream_chat(
        self,
        messages: List[ChatMessage],
        model: Optional[str] = None,
        temperature: float = 0.7,
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        if not self.api_key:
            yield "⚠️ Configuration Notice: OPENAI_API_KEY is not configured in backend environment."
            return

        target_model = model or "gpt-4o-mini"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        # Check if live web search is needed (only if NOT already grounded by Orchestrator)
        search_context = ""
        has_existing_grounding = any("[LIVE REAL-TIME WEB SEARCH RESULTS]" in m.content for m in messages)
        if not has_existing_grounding:
            last_user_msg = next((m.content for m in reversed(messages) if m.role == "user"), "")
            if last_user_msg and should_trigger_web_search(last_user_msg):
                results = perform_live_web_search(last_user_msg, max_results=4)
                if results:
                    search_context = format_search_context(results)

        formatted_messages = []
        base_system = system_prompt or (
            "You are LAVENORA, an intelligent, helpful, and natural conversational AI assistant. "
            "Respond directly and conversationally to the user's question without promotional intros or taglines. "
            "You support English and Telugu fluently. "
            "When live web search results are provided, answer factually and cite sources with markdown links [Title](URL)."
        )
        formatted_messages.append({"role": "system", "content": base_system})

        for i, m in enumerate(messages):
            content = m.content
            # Append search context to last user message if not already grounded
            if i == len(messages) - 1 and m.role == "user" and search_context:
                content = f"{search_context}\nUser Question: {content}"

            # Check for attachments
            if m.attachments:
                doc_texts = []
                image_parts = []
                for att in m.attachments:
                    if att.extracted_text:
                        doc_texts.append(att.extracted_text)
                    if att.base64 and att.mime_type.startswith("image/"):
                        image_parts.append({
                            "type": "image_url",
                            "image_url": {"url": f"data:{att.mime_type};base64,{att.base64}"}
                        })
                    elif att.frames:
                        for fr in att.frames[:2]:
                            image_parts.append({
                                "type": "image_url",
                                "image_url": {"url": f"data:image/jpeg;base64,{fr}"}
                            })

                if doc_texts:
                    content = "\n\n".join(doc_texts) + f"\n\n{content}"

                if image_parts:
                    content_parts = [{"type": "text", "text": content or "Please analyze the attached image(s)."}]
                    content_parts.extend(image_parts)
                    formatted_messages.append({"role": m.role, "content": content_parts})
                    continue

            formatted_messages.append({"role": m.role, "content": content})

        payload = {
            "model": target_model,
            "messages": formatted_messages,
            "temperature": temperature,
            "stream": True
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                async with client.stream("POST", self.BASE_URL, headers=headers, json=payload) as response:
                    if response.status_code != 200:
                        err = await response.aread()
                        yield f"Error from OpenAI API ({response.status_code}): {err.decode('utf-8')}"
                        return

                    async for line in response.aiter_lines():
                        if line.startswith("data: "):
                            data_str = line[6:].strip()
                            if data_str == "[DONE]":
                                break
                            try:
                                chunk = json.loads(data_str)
                                delta = chunk["choices"][0].get("delta", {})
                                content = delta.get("content")
                                if content:
                                    yield content
                            except Exception:
                                continue
            except Exception as e:
                yield f"⚠️ OpenAI Connection Error: {str(e)}"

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
