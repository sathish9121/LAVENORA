from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.db.session import init_db
from app.api.v1.health import router as health_router
from app.api.v1.chat import router as chat_router
from app.api.v1.user import router as user_router
from app.api.v1.orchestrator import router as orchestrator_router
from app.api.v1.memory import router as memory_router
from app.api.v1.memories import router as memories_router
from app.api.v1.tools import router as tools_router
from app.api.v1.tasks import router as tasks_router
from app.api.v1.conversations import router as conversations_router
from app.api.v1.attachments import router as attachments_router
from app.api.v1.models import router as models_router
from app.api.v1.voice import router as voice_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize Database Tables
    try:
        await init_db()
    except Exception as e:
        print(f"Database initialization notice: {e}")
    yield
    # Shutdown logic if any

app = FastAPI(
    title="LAVENORA AI Core Platform Gateway",
    description="Modular AI Assistant & Creative Intelligence Platform Gateway",
    version="2.0.0",
    lifespan=lifespan
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Modular Platform Routers
app.include_router(health_router, prefix="/api/v1")
app.include_router(orchestrator_router, prefix="/api/v1")
app.include_router(chat_router, prefix="/api/v1")
app.include_router(memory_router, prefix="/api/v1")
app.include_router(memories_router, prefix="/api/v1")
app.include_router(tools_router, prefix="/api/v1")
app.include_router(tasks_router, prefix="/api/v1")
app.include_router(conversations_router, prefix="/api/v1")
app.include_router(attachments_router, prefix="/api/v1")
app.include_router(models_router, prefix="/api/v1")
app.include_router(voice_router, prefix="/api/v1")
app.include_router(user_router, prefix="/api/v1")

@app.get("/")
async def root():
    return {
        "brand": "LAVENORA",
        "tagline": "IMAGINE • CREATE • BEYOND",
        "documentation": "/docs",
        "health": "/api/v1/health",
        "architecture": "Modular AI Assistant Platform v2.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)
