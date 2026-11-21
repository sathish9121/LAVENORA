import os
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings
from pydantic import Field

# Backend root directory path
BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
ENV_PATH = BACKEND_DIR / ".env"
DEFAULT_DB_FILE = BACKEND_DIR / "lavenora.db"

class Settings(BaseSettings):
    APP_NAME: str = "LAVENORA"
    APP_ENV: str = "development"
    DEBUG: bool = True
    PORT: int = 8000
    HOST: str = "0.0.0.0"
    
    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    
    # Database (defaults to absolute path for SQLite)
    DATABASE_URL: str = f"sqlite+aiosqlite:///{DEFAULT_DB_FILE.as_posix()}"
    
    # Providers
    DEFAULT_LLM_PROVIDER: str = "gemini"
    DEFAULT_LLM_MODEL: str = "gemini-flash-lite-latest"
    
    # API Keys (Stored server-side only)
    GEMINI_API_KEY: str = Field(default="", env="GEMINI_API_KEY")
    OPENAI_API_KEY: str = Field(default="", env="OPENAI_API_KEY")
    ANTHROPIC_API_KEY: str = Field(default="", env="ANTHROPIC_API_KEY")
    
    # Authentication & Secrets
    SUPABASE_JWT_SECRET: str = Field(default="", env="SUPABASE_JWT_SECRET")

    # Storage
    STORAGE_DIR: str = str(BACKEND_DIR / "storage")

    class Config:
        env_file = str(ENV_PATH) if ENV_PATH.exists() else ".env"
        extra = "ignore"

    def __init__(self, **values):
        super().__init__(**values)
        if self.DATABASE_URL.startswith("sqlite+aiosqlite:///./"):
            rel_part = self.DATABASE_URL[len("sqlite+aiosqlite:///./"):]
            resolved = (BACKEND_DIR / rel_part).as_posix()
            self.DATABASE_URL = f"sqlite+aiosqlite:///{resolved}"

settings = Settings()
