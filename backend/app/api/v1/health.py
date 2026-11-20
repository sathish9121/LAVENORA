from fastapi import APIRouter
from app.core.config import settings

router = APIRouter(prefix="/health", tags=["Health"])

@router.get("")
async def get_health():
    return {
        "status": "online",
        "app": settings.APP_NAME,
        "tagline": "IMAGINE • CREATE • BEYOND",
        "version": "1.0.0",
        "environment": settings.APP_ENV,
        "providers": {
            "gemini": bool(settings.GEMINI_API_KEY),
            "openai": bool(settings.OPENAI_API_KEY),
            "mock_fallback": True
        }
    }
