import time
from typing import Dict, Any, List, Optional
from datetime import datetime

class PerformanceTelemetry:
    """
    Lightweight, in-memory performance monitoring system for LAVENORA Model Routing.
    Tracks classification latency, selection latency, provider response latency,
    total turnaround time, fallback triggers, and provider error codes.
    Strictly safeguards privacy: NO prompt text, memory details, or API keys are recorded.
    """
    def __init__(self, max_history: int = 200):
        self.max_history = max_history
        self._records: List[Dict[str, Any]] = []
        self._fallback_count: int = 0
        self._provider_error_count: Dict[str, int] = {}

    def record_metrics(
        self,
        mode: str,
        category: str,
        complexity: str,
        provider: str,
        model_id: str,
        classification_ms: float,
        model_selection_ms: float,
        provider_latency_ms: float,
        total_latency_ms: float,
        fallback_occurred: bool = False,
        error_code: Optional[str] = None
    ):
        if fallback_occurred:
            self._fallback_count += 1

        if error_code:
            self._provider_error_count[error_code] = self._provider_error_count.get(error_code, 0) + 1

        entry = {
            "timestamp": datetime.utcnow().isoformat(),
            "mode": mode,
            "category": category,
            "complexity": complexity,
            "provider": provider,
            "model_id": model_id,
            "classification_ms": round(classification_ms, 2),
            "model_selection_ms": round(model_selection_ms, 2),
            "provider_latency_ms": round(provider_latency_ms, 2),
            "total_latency_ms": round(total_latency_ms, 2),
            "fallback_occurred": fallback_occurred,
            "error_code": error_code
        }
        self._records.append(entry)
        if len(self._records) > self.max_history:
            self._records.pop(0)

    def get_summary(self) -> Dict[str, Any]:
        total_reqs = len(self._records)
        if total_reqs == 0:
            return {
                "total_requests": 0,
                "avg_classification_ms": 0.0,
                "avg_model_selection_ms": 0.0,
                "avg_provider_latency_ms": 0.0,
                "avg_total_latency_ms": 0.0,
                "fallback_count": self._fallback_count,
                "provider_errors": self._provider_error_count
            }

        avg_class = sum(r["classification_ms"] for r in self._records) / total_reqs
        avg_select = sum(r["model_selection_ms"] for r in self._records) / total_reqs
        avg_prov = sum(r["provider_latency_ms"] for r in self._records) / total_reqs
        avg_total = sum(r["total_latency_ms"] for r in self._records) / total_reqs

        return {
            "total_requests": total_reqs,
            "avg_classification_ms": round(avg_class, 2),
            "avg_model_selection_ms": round(avg_select, 2),
            "avg_provider_latency_ms": round(avg_prov, 2),
            "avg_total_latency_ms": round(avg_total, 2),
            "fallback_count": self._fallback_count,
            "provider_errors": self._provider_error_count,
            "recent_records": self._records[-10:]
        }

performance_telemetry = PerformanceTelemetry()
