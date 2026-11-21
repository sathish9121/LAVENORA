from typing import Dict, Any, List

MODEL_CATALOG: Dict[str, Dict[str, Any]] = {
    # Google Gemini Models (Verified Active Endpoints)
    "gemini-flash-lite-latest": {
        "provider": "gemini",
        "displayName": "Gemini Flash-Lite (Verified Fast)",
        "description": "Ultra-fast verified Gemini endpoint with real-time speed and bilingual Telugu/English support.",
        "capabilities": ["fast", "chat", "search", "creative"],
        "max_context": 1048576,
        "default": True
    },
    "gemini-3.5-flash-lite": {
        "provider": "gemini",
        "displayName": "Gemini 3.5 Flash-Lite",
        "description": "Highly responsive creative model for rapid dialogue and studio scene generation.",
        "capabilities": ["fast", "chat", "creative"],
        "max_context": 1048576,
        "default": False
    },
    "gemini-3.8-flash": {
        "provider": "gemini",
        "displayName": "Gemini 3.8 Flash",
        "description": "Next-generation multimodal model with deep creative directorship.",
        "capabilities": ["fast", "chat", "search", "creative"],
        "max_context": 1048576,
        "default": False
    },
    "gemini-3.1-flash-lite-preview": {
        "provider": "gemini",
        "displayName": "Gemini 3.1 Flash-Lite Preview",
        "description": "Preview model with optimized token economy for extended screenplays.",
        "capabilities": ["fast", "chat", "code"],
        "max_context": 1048576,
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
