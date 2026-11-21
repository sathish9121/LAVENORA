import time
from typing import Tuple, Optional, List, Dict, Any, Set
from pydantic import BaseModel
from app.core.config import settings
from app.providers.base import BaseLLMProvider
from app.providers.gemini_provider import GeminiProvider
from app.providers.openai_provider import OpenAIProvider
from app.models.registry import (
    ModelDefinition,
    MODEL_REGISTRY,
    MODEL_MAP,
    get_registered_model,
    get_available_models,
    is_provider_available
)
from app.orchestrator.classification import ClassificationResult
from app.core.telemetry import performance_telemetry

class RoutingDecision(BaseModel):
    mode: str                          # "auto" | "manual"
    provider: str                      # "gemini" | "openai"
    model_id: str                      # Actual verified model ID
    display_name: str
    category: str
    complexity: str
    reason: str
    fallback_candidates: List[str] = []

class ModelRouter:
    """
    Intelligent Model Router for LAVENORA (Phase 3).
    Selects optimal AI models based on:
    - Intent category & task complexity
    - Required capabilities (vision, documents, coding, reasoning, fast chat)
    - Active API credentials & health
    - Manual vs Auto mode distinction (strictly preserves explicit user choices)
    """

    def __init__(self):
        # Cached provider instances for low-latency streaming
        self._providers: Dict[str, BaseLLMProvider] = {}

    def get_provider(self, provider_name: str) -> BaseLLMProvider:
        p = provider_name.lower().strip()
        if p not in self._providers:
            if p == "gemini":
                self._providers["gemini"] = GeminiProvider()
            elif p == "openai":
                self._providers["openai"] = OpenAIProvider()
            else:
                raise ValueError(f"Unsupported provider: '{provider_name}'")
        return self._providers[p]

    def route_request(
        self,
        classification: ClassificationResult,
        user_provider: Optional[str] = None,
        user_model: Optional[str] = None
    ) -> RoutingDecision:
        t0 = time.time()
        p_req = (user_provider or "").lower().strip()
        m_req = (user_model or "").strip()

        # -------------------------------------------------------------
        # 1. MANUAL MODE: Explicit user selection in the UI
        # -------------------------------------------------------------
        is_manual = bool(
            m_req and m_req != "auto" and p_req != "auto" and f"{p_req}:{m_req}" != "auto:auto"
        )

        if is_manual:
            target_provider = p_req if p_req in ["gemini", "openai"] else settings.DEFAULT_LLM_PROVIDER
            target_model = m_req

            # Verify registered info if available
            reg = get_registered_model(target_model)
            disp_name = reg.display_name if reg else target_model

            # Gather capability-compatible fallbacks in case manual model fails
            fallbacks = [
                m.model_id for m in get_available_models()
                if m.model_id != target_model
            ][:2]

            decision = RoutingDecision(
                mode="manual",
                provider=target_provider,
                model_id=target_model,
                display_name=disp_name,
                category=classification.category,
                complexity=classification.complexity,
                reason=f"Manual user selection: {disp_name}",
                fallback_candidates=fallbacks
            )
            selection_ms = (time.time() - t0) * 1000
            performance_telemetry.record_metrics(
                mode="manual",
                category=classification.category,
                complexity=classification.complexity,
                provider=target_provider,
                model_id=target_model,
                classification_ms=0.5,
                model_selection_ms=selection_ms,
                provider_latency_ms=0,
                total_latency_ms=selection_ms
            )
            return decision

        # -------------------------------------------------------------
        # 2. AUTO MODE: Centralized Intelligence Routing
        # -------------------------------------------------------------
        avail_models = get_available_models()
        if not avail_models:
            # Fallback if no providers configured
            raise ValueError(
                "No configured AI providers available. Please configure GEMINI_API_KEY or OPENAI_API_KEY in backend environment."
            )

        cat = classification.category
        comp = classification.complexity
        req_caps = set(classification.required_capabilities)

        selected_model: Optional[ModelDefinition] = None
        routing_reason: str = ""

        # A. Vision / Image Analysis
        if cat in ["image_analysis", "multimodal"] or "images" in req_caps:
            # Prefer fast multimodal Gemini or flagship OpenAI
            vision_candidates = [m for m in avail_models if m.supports_images]
            if vision_candidates:
                # If Gemini available, prefer gemini-2.5-flash or gemini-flash-lite-latest for high speed
                selected_model = next((m for m in vision_candidates if m.model_id == "gemini-2.5-flash"), vision_candidates[0])
                routing_reason = "Multimodal vision model selected for image and media inspection"

        # B. Document Analysis & Long Context
        elif cat in ["document_analysis", "long_context"] or "long_context" in req_caps:
            long_candidates = [m for m in avail_models if m.context_window >= 1000000]
            if long_candidates:
                selected_model = next((m for m in long_candidates if m.model_id == "gemini-2.5-pro"), long_candidates[0])
                routing_reason = "Long-context model selected with 1M+ token capacity for document analysis"

        # C. Deep Reasoning & System Architecture (HIGH complexity)
        elif cat in ["reasoning", "research"] or comp == "HIGH":
            reasoning_candidates = [m for m in avail_models if "reasoning" in m.capabilities]
            if reasoning_candidates:
                # Prefer gemini-2.5-pro (active key) or gpt-4o
                selected_model = next((m for m in reasoning_candidates if m.model_id == "gemini-2.5-pro"), reasoning_candidates[0])
                routing_reason = "High-intelligence reasoning model selected for complex analysis"

        # D. Coding & Debugging (MEDIUM / HIGH complexity)
        elif cat in ["coding", "debugging"]:
            coding_candidates = [m for m in avail_models if "coding" in m.capabilities]
            if coding_candidates:
                if comp == "HIGH":
                    selected_model = next((m for m in coding_candidates if m.model_id == "gemini-2.5-pro"), coding_candidates[0])
                    routing_reason = "Deep coding reasoning model selected for debugging and system architecture"
                else:
                    selected_model = next((m for m in coding_candidates if m.model_id == "gemini-2.5-flash"), coding_candidates[0])
                    routing_reason = "Fast code-capable model selected for implementation"

        # E. Live Web Search Grounding
        elif cat == "web_search" or "web_search" in req_caps:
            search_candidates = [m for m in avail_models if "web_search" in m.capabilities]
            if search_candidates:
                selected_model = next((m for m in search_candidates if m.model_id == "gemini-2.5-flash"), search_candidates[0])
                routing_reason = "Fast tool-grounded model selected with live web search"

        # F. Creative Writing & Screenplay
        elif cat == "creative_writing":
            creative_candidates = [m for m in avail_models if "creative" in m.capabilities]
            if creative_candidates:
                selected_model = next((m for m in creative_candidates if m.model_id == "gemini-3.5-flash-lite"), creative_candidates[0])
                routing_reason = "Creative writing model selected for dialogue and narrative"

        # G. Fast Conversational & Simple Questions (LOW complexity) - Default
        if not selected_model:
            fast_candidates = [m for m in avail_models if m.speed_category == "fast"]
            if fast_candidates:
                selected_model = next((m for m in fast_candidates if m.model_id == "gemini-flash-lite-latest"), fast_candidates[0])
                routing_reason = "Ultra-fast conversational model selected for rapid response"
            else:
                selected_model = avail_models[0]
                routing_reason = f"Optimal available model selected: {selected_model.display_name}"

        # Generate fallback candidates (excluding selected)
        fallbacks = [
            m.model_id for m in avail_models
            if m.model_id != selected_model.model_id
        ][:2]

        selection_ms = (time.time() - t0) * 1000
        performance_telemetry.record_metrics(
            mode="auto",
            category=cat,
            complexity=comp,
            provider=selected_model.provider,
            model_id=selected_model.model_id,
            classification_ms=0.5,
            model_selection_ms=selection_ms,
            provider_latency_ms=0,
            total_latency_ms=selection_ms
        )

        return RoutingDecision(
            mode="auto",
            provider=selected_model.provider,
            model_id=selected_model.model_id,
            display_name=selected_model.display_name,
            category=cat,
            complexity=comp,
            reason=routing_reason,
            fallback_candidates=fallbacks
        )

    # -------------------------------------------------------------
    # Backward Compatibility Method
    # -------------------------------------------------------------
    def resolve_provider_and_model(
        self,
        task_type: str = "conversational",
        user_provider: Optional[str] = None,
        user_model: Optional[str] = None
    ) -> Tuple[BaseLLMProvider, str]:
        """Backward compatible helper returning (provider, model_name)."""
        from app.orchestrator.classification import ClassificationResult
        mock_class = ClassificationResult(
            category=task_type,
            complexity="LOW",
            required_capabilities=["fast", "chat"]
        )
        decision = self.route_request(mock_class, user_provider, user_model)
        provider_inst = self.get_provider(decision.provider)
        return provider_inst, decision.model_id

model_router = ModelRouter()
