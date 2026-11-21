from app.providers.base import BaseLLMProvider
from app.providers.mock_provider import MockProvider
from app.providers.gemini_provider import GeminiProvider
from app.providers.openai_provider import OpenAIProvider
from app.core.config import settings

def get_llm_provider(provider_name: str = None) -> BaseLLMProvider:
    name = (provider_name or settings.DEFAULT_LLM_PROVIDER).lower()
    
    if name == "gemini":
        if settings.GEMINI_API_KEY:
            return GeminiProvider()
        raise ValueError("Gemini provider selected but GEMINI_API_KEY is not configured on the backend server.")
    elif name == "openai":
        if settings.OPENAI_API_KEY:
            return OpenAIProvider()
        raise ValueError("OpenAI provider selected but OPENAI_API_KEY is not configured on the backend server.")
    elif name == "mock":
        return MockProvider()
        
    # Default fallback to configured provider
    if settings.GEMINI_API_KEY:
        return GeminiProvider()
    if settings.OPENAI_API_KEY:
        return OpenAIProvider()
    return MockProvider()
