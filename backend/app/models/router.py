from typing import Tuple, Optional
from app.core.config import settings
from app.providers.base import BaseLLMProvider
from app.providers.gemini_provider import GeminiProvider
from app.providers.openai_provider import OpenAIProvider
from app.models.registry import MODEL_CATALOG

class ModelRouter:
    """
    Provider-independent model router that resolves model & provider pairings based on:
    1. Explicit user selection (overrides all)
    2. Task capability requirements (fast conversational vs deep reasoning)
    3. Server-side key availability
    Strictly avoids silent provider fallback when an explicit provider is selected.
    """
    def resolve_provider_and_model(
        self,
        task_type: str = "conversational",
        user_provider: Optional[str] = None,
        user_model: Optional[str] = None
    ) -> Tuple[BaseLLMProvider, str]:
        # 1. Determine target provider
        provider_name = (user_provider or settings.DEFAULT_LLM_PROVIDER).lower()

        # 2. Enforce explicit provider verification
        if provider_name == "gemini":
            if not settings.GEMINI_API_KEY:
                raise ValueError("Selected provider 'Google Gemini' is unavailable because GEMINI_API_KEY is not configured on the backend server.")
            provider = GeminiProvider()
            target_model = user_model or ("gemini-2.5-pro" if task_type in ["planning", "complex_creative"] else settings.DEFAULT_LLM_MODEL)
            return provider, target_model

        elif provider_name == "openai":
            if not settings.OPENAI_API_KEY:
                raise ValueError("Selected provider 'OpenAI' is unavailable because OPENAI_API_KEY is not configured on the backend server.")
            provider = OpenAIProvider()
            target_model = user_model or ("gpt-4o" if task_type in ["planning", "code_analysis"] else "gpt-4o-mini")
            return provider, target_model

        else:
            # Fallback to configured provider if none selected
            if settings.GEMINI_API_KEY:
                return GeminiProvider(), settings.DEFAULT_LLM_MODEL
            if settings.OPENAI_API_KEY:
                return OpenAIProvider(), "gpt-4o-mini"
            raise ValueError(f"No configured LLM provider found on the backend for requested provider: '{provider_name}'.")

model_router = ModelRouter()
