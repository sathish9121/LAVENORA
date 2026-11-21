from typing import List, Optional, Tuple, Set, Dict, Any
from app.models.registry import ModelDefinition, get_registered_model, get_available_models, is_provider_available
from app.core.telemetry import performance_telemetry

class FallbackErrorType:
    RATE_LIMIT = "rate_limit"          # 429, quota exceeded, insufficient funds
    MODEL_NOT_FOUND = "not_found"      # 404, model deprecated/unavailable
    TIMEOUT = "timeout"                # 408, 504, request timed out
    AUTH_ERROR = "auth_error"          # 401, 403, invalid api key
    SERVER_ERROR = "server_error"      # 500, 502, 503
    UNKNOWN = "unknown"

class FallbackManager:
    """
    Intelligent Model Fallback & Resilience Manager for LAVENORA.
    Detects API failures, classifies failure types, identifies capability-compatible
    candidate models, and prevents infinite retries.
    """
    MAX_FALLBACK_ATTEMPTS = 2

    def classify_error(self, error: Exception) -> str:
        """Classifies an exception into a recognized FallbackErrorType."""
        msg = str(error).lower()
        if any(w in msg for w in ["429", "quota", "credit", "rate limit", "resource exhausted", "insufficient"]):
            return FallbackErrorType.RATE_LIMIT
        elif any(w in msg for w in ["404", "not found", "is not supported", "unknown model", "unavailable"]):
            return FallbackErrorType.MODEL_NOT_FOUND
        elif any(w in msg for w in ["timeout", "timed out", "deadline", "timedout"]):
            return FallbackErrorType.TIMEOUT
        elif any(w in msg for w in ["401", "403", "unauthorized", "api_key", "permission denied", "forbidden"]):
            return FallbackErrorType.AUTH_ERROR
        elif any(w in msg for w in ["500", "502", "503", "internal server", "bad gateway", "service unavailable"]):
            return FallbackErrorType.SERVER_ERROR
        return FallbackErrorType.UNKNOWN

    def select_fallback_model(
        self,
        failed_model_id: str,
        attempted_models: Set[str],
        required_capabilities: List[str],
        category: str = "casual_conversation",
        complexity: str = "LOW"
    ) -> Optional[ModelDefinition]:
        """
        Chooses the next best fallback model that:
        1. Has NOT already been attempted in this request.
        2. Its provider is actively configured.
        3. Supports all strictly required capabilities (e.g. images, files).
        4. Matches or closely aligns with the intent complexity.
        """
        if len(attempted_models) > self.MAX_FALLBACK_ATTEMPTS:
            return None

        # Filter available models
        candidates: List[ModelDefinition] = []
        for m in get_available_models():
            if m.model_id in attempted_models:
                continue

            # Strict capability check: images or files
            if "images" in required_capabilities and not m.supports_images:
                continue
            if "files" in required_capabilities and not m.supports_files:
                continue

            candidates.append(m)

        if not candidates:
            return None

        # Prefer model with matching capabilities & lowest priority number (highest rank)
        def score_candidate(candidate: ModelDefinition) -> int:
            score = 0
            # Matches category
            if category in ["casual_conversation", "simple_question"] and candidate.speed_category == "fast":
                score += 50
            if category in ["coding", "debugging"] and "coding" in candidate.capabilities:
                score += 50
            if category in ["reasoning", "research"] and "reasoning" in candidate.capabilities:
                score += 50
            if complexity == "HIGH" and candidate.speed_category == "medium":
                score += 30
            # Prefer different provider if current provider experienced rate limit / error
            failed_model = get_registered_model(failed_model_id)
            if failed_model and candidate.provider != failed_model.provider:
                score += 20
            # Tiebreak by priority
            score -= candidate.priority * 5
            return score

        candidates.sort(key=score_candidate, reverse=True)
        return candidates[0]

fallback_manager = FallbackManager()
