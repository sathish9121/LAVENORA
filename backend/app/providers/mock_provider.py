import asyncio
from typing import AsyncGenerator, List, Optional
from app.providers.base import BaseLLMProvider
from app.schemas.chat import ChatMessage

class MockProvider(BaseLLMProvider):
    """
    Mock LLM provider used when no API keys are configured.
    Enables local development, UI testing, and offline workflows.
    """
    async def stream_chat(
        self,
        messages: List[ChatMessage],
        model: Optional[str] = None,
        temperature: float = 0.7,
        system_prompt: Optional[str] = None
    ) -> AsyncGenerator[str, None]:
        last_message = messages[-1].content if messages else "Hello"
        
        # Check if the user is asking in Telugu or asking for Telugu
        is_telugu = any(k in last_message.lower() for k in ["telugu", "తెలుగు", "నమస్కారం", "బాగున్నారా"])
        
        if is_telugu:
            mock_reply = (
                "నమస్కారం! నేను **LAVENORA** — మీ వ్యక్తిగత AI సృజనాత్మక సహాయకుడిని (Personal AI Creative Agent).\n\n"
                "మీరు కోరిన విధంగా నేను కథలు రాయగలను, 3D కార్టూన్లు, సినిమాటిక్ వీడియోలు, మరియు పాత్రలను (Characters) డిజైన్ చేయగలను.\n\n"
                "*(గమనిక: ప్రస్తుతం డెవలప్‌మెంట్ మోడ్‌లో ఉన్నాను. మీ Gemini లేదా OpenAI API Key ని `.env` లో జోడిస్తే పూర్తి లైవ్ AI అందుబాటులోకి వస్తుంది!)*"
            )
        else:
            mock_reply = (
                "Greetings. I am **LAVENORA** — your personal AI Creative Agent & Intelligence Platform.\n\n"
                "**IMAGINE • CREATE • BEYOND**\n\n"
                f"I received your request: *\"{last_message}\"*\n\n"
                "I am capable of:\n"
                "- 🎬 **Screenplay & Story Creation**: Cinematic storytelling with Telugu and English dialogues.\n"
                "- 🎨 **Visual & Character Consistency**: Character anchors and storyboard keyframes.\n"
                "- 🎥 **Video Production**: Automated scene generation, camera direction, and FFmpeg assembly.\n"
                "- 🎙️ **Voice & Audio Mixing**: Expressive narration and multilingual sound effects.\n\n"
                "> [!NOTE]\n"
                "> Running in **LAVENORA Local Simulation Mode**. Once you configure your `GEMINI_API_KEY` in `backend/.env`, real-time production inference is activated immediately!"
            )
        
        words = mock_reply.split(" ")
        for i, word in enumerate(words):
            yield word + (" " if i < len(words) - 1 else "")
            await asyncio.sleep(0.005)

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
