from typing import Dict, Any, List, Optional, Set
from pydantic import BaseModel
from app.core.config import settings

class ModelDefinition(BaseModel):
    model_id: str
    provider: str                      # "gemini" | "openai"
    display_name: str
    description: str
    capabilities: List[str]            # "chat", "fast", "coding", "debugging", "reasoning", "multimodal", "images", "files", "web_search", "tools", "streaming", "long_context", "creative"
    speed_category: str                # "fast" | "medium" | "slow"
    context_window: int                # max token capacity
    supports_images: bool = False
    supports_files: bool = False
    supports_tools: bool = True
    supports_streaming: bool = True
    priority: int = 1                  # 1 = top routing priority
    cost_tier: str = "low"             # "low" | "medium" | "high"

# Verified, active model registry across Google Gemini and OpenAI
MODEL_REGISTRY: List[ModelDefinition] = [
    # -------------------------------------------------------------
    # Google Gemini Models (Verified Active APIs)
    # -------------------------------------------------------------
    ModelDefinition(
        model_id="gemini-flash-lite-latest",
        provider="gemini",
        display_name="Gemini Flash-Lite",
        description="Ultra-fast verified Gemini endpoint for instantaneous conversation and rapid answers.",
        capabilities=["chat", "fast", "multimodal", "images", "files", "tools", "streaming", "creative"],
        speed_category="fast",
        context_window=1048576,
        supports_images=True,
        supports_files=True,
        supports_tools=True,
        supports_streaming=True,
        priority=1,
        cost_tier="low"
    ),
    ModelDefinition(
        model_id="gemini-2.5-flash",
        provider="gemini",
        display_name="Gemini 2.5 Flash",
        description="High-speed model optimized for general knowledge, web search grounding, and everyday coding.",
        capabilities=["chat", "fast", "coding", "web_search", "multimodal", "images", "files", "tools", "streaming"],
        speed_category="fast",
        context_window=1048576,
        supports_images=True,
        supports_files=True,
        supports_tools=True,
        supports_streaming=True,
        priority=2,
        cost_tier="low"
    ),
    ModelDefinition(
        model_id="gemini-2.5-pro",
        provider="gemini",
        display_name="Gemini 2.5 Pro",
        description="High-intelligence reasoning and coding model for deep analysis, system architecture, and complex debugging.",
        capabilities=["chat", "coding", "debugging", "reasoning", "research", "multimodal", "images", "files", "long_context", "tools", "streaming"],
        speed_category="medium",
        context_window=2097152,
        supports_images=True,
        supports_files=True,
        supports_tools=True,
        supports_streaming=True,
        priority=1,
        cost_tier="medium"
    ),
    ModelDefinition(
        model_id="gemini-3.5-flash-lite",
        provider="gemini",
        display_name="Gemini 3.5 Flash-Lite",
        description="Responsive creative model for rapid dialogue, creative writing, and bilingual English/Telugu generation.",
        capabilities=["chat", "fast", "creative", "streaming", "tools"],
        speed_category="fast",
        context_window=1048576,
        supports_images=True,
        supports_files=False,
        supports_tools=True,
        supports_streaming=True,
        priority=3,
        cost_tier="low"
    ),
    ModelDefinition(
        model_id="gemini-pro-latest",
        provider="gemini",
        display_name="Gemini Pro (Latest)",
        description="Comprehensive research and long-context analysis model with multi-million token context.",
        capabilities=["chat", "reasoning", "research", "long_context", "multimodal", "images", "files", "tools", "streaming"],
        speed_category="medium",
        context_window=2097152,
        supports_images=True,
        supports_files=True,
        supports_tools=True,
        supports_streaming=True,
        priority=2,
        cost_tier="medium"
    ),

    # -------------------------------------------------------------
    # OpenAI Models
    # -------------------------------------------------------------
    ModelDefinition(
        model_id="gpt-4o-mini",
        provider="openai",
        display_name="GPT-4o Mini",
        description="Fast and versatile lightweight model for daily queries, coding snippets, and concise tasks.",
        capabilities=["chat", "fast", "coding", "web_search", "multimodal", "images", "tools", "streaming"],
        speed_category="fast",
        context_window=128000,
        supports_images=True,
        supports_files=False,
        supports_tools=True,
        supports_streaming=True,
        priority=1,
        cost_tier="low"
    ),
    ModelDefinition(
        model_id="gpt-4o",
        provider="openai",
        display_name="GPT-4o Flagship",
        description="High-intelligence flagship multimodal model for complex programming, multi-step reasoning, and visual synthesis.",
        capabilities=["chat", "coding", "debugging", "reasoning", "research", "multimodal", "images", "files", "tools", "streaming", "creative"],
        speed_category="medium",
        context_window=128000,
        supports_images=True,
        supports_files=True,
        supports_tools=True,
        supports_streaming=True,
        priority=1,
        cost_tier="high"
    )
]

# Quick model lookup by ID
MODEL_MAP: Dict[str, ModelDefinition] = {m.model_id: m for m in MODEL_REGISTRY}

# Backwards compatibility dictionary for older modules
MODEL_CATALOG: Dict[str, Dict[str, Any]] = {
    m.model_id: {
        "provider": m.provider,
        "displayName": m.display_name,
        "description": m.description,
        "capabilities": m.capabilities,
        "max_context": m.context_window,
        "default": m.priority == 1 and m.speed_category == "fast"
    }
    for m in MODEL_REGISTRY
}

def is_provider_available(provider: str) -> bool:
    """Checks whether the backend has a configured API key for the requested provider."""
    p = provider.lower().strip()
    if p == "gemini":
        return bool(settings.GEMINI_API_KEY and len(settings.GEMINI_API_KEY) > 5)
    elif p == "openai":
        return bool(settings.OPENAI_API_KEY and len(settings.OPENAI_API_KEY) > 5)
    return False

def get_registered_model(model_id: str) -> Optional[ModelDefinition]:
    """Retrieves a model definition by its exact ID or alias."""
    if not model_id:
        return None
    m = model_id.strip()
    if m in MODEL_MAP:
        return MODEL_MAP[m]
    # Check lowercased
    for mid, mdef in MODEL_MAP.items():
        if mid.lower() == m.lower():
            return mdef
    return None

def get_available_models(capability: Optional[str] = None) -> List[ModelDefinition]:
    """Returns all models from available providers, optionally filtered by required capability."""
    available = []
    for m in MODEL_REGISTRY:
        if is_provider_available(m.provider):
            if capability is None or capability in m.capabilities:
                available.append(m)
    return available

def get_models_by_provider(provider: str) -> List[Dict[str, Any]]:
    """Returns list of models for a specific provider."""
    return [
        {"model_id": m.model_id, **m.dict()}
        for m in MODEL_REGISTRY
        if m.provider == provider.lower()
    ]
