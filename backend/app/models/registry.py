from typing import Dict, Any, List

MODEL_CATALOG: Dict[str, Dict[str, Any]] = {
    # Google Gemini Models
    "gemini-3.8-flash": {
        "provider": "gemini",
        "displayName": "Gemini 3.8 Flash",
        "description": "Ultra-fast multimodal model with real-time speed and bilingual Telugu/English support.",
        "capabilities": ["fast", "chat", "search", "creative"],
        "max_context": 1048576,
        "default": True
    },
    "gemini-2.5-pro": {
        "provider": "gemini",
        "displayName": "Gemini 2.5 Pro",
        "description": "Advanced reasoning model for complex screenplays, multi-scene directors, and deep logic.",
        "capabilities": ["reasoning", "creative", "code", "long_context"],
        "max_context": 2097152,
        "default": False
    },
    # OpenAI Models
    "gpt-4o-mini": {
        "provider": "openai",
        "displayName": "GPT-4o Mini",
        "description": "Fast and intelligent lightweight model for daily queries and assistant tasks.",
        "capabilities": ["fast", "chat", "code"],
        "max_context": 128000,
        "default": True
    },
    "gpt-4o": {
        "provider": "openai",
        "displayName": "GPT-4o Flagship",
        "description": "High-intelligence flagship multimodal model across text, audio, and visual tasks.",
        "capabilities": ["reasoning", "code", "creative"],
        "max_context": 128000,
        "default": False
    }
}

def get_models_by_provider(provider: str) -> List[Dict[str, Any]]:
    return [
        {"model_id": k, **v}
        for k, v in MODEL_CATALOG.items()
        if v["provider"] == provider.lower()
    ]
