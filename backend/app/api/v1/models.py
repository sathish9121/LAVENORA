from fastapi import APIRouter
from typing import Dict, Any, List, Optional
from pydantic import BaseModel
from app.models.registry import MODEL_REGISTRY, is_provider_available
from app.models.router import model_router
from app.orchestrator.classification import request_classifier
from app.core.telemetry import performance_telemetry

router = APIRouter(prefix="/models", tags=["Model Router"])

class RouteTestRequest(BaseModel):
    prompt: str
    provider: Optional[str] = None
    model: Optional[str] = None

@router.get("")
async def list_models():
    """Returns all models registered in the LAVENORA Model Registry with capability and availability info."""
    return [
        {
            **m.dict(),
            "is_available": is_provider_available(m.provider)
        }
        for m in MODEL_REGISTRY
    ]

@router.get("/metrics")
async def get_metrics():
    """Returns real-time routing performance metrics, latency benchmarks, and fallback frequencies."""
    return performance_telemetry.get_summary()

@router.post("/classify")
async def test_classification(request: RouteTestRequest):
    """Classifies a user prompt and returns the intent category, complexity, and routing decision."""
    classification = request_classifier.classify(request.prompt)
    routing = model_router.route_request(
        classification=classification,
        user_provider=request.provider,
        user_model=request.model
    )
    return {
        "classification": classification.dict(),
        "routing": routing.dict()
    }
