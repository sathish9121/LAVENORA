from typing import Optional, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime

class UserPreferences(BaseModel):
    preferred_language: str = "auto"  # auto, telugu, english
    default_visual_style: str = "3d_cartoon"  # 3d_cartoon, cinematic_realism, anime, fantasy
    auto_generate_subtitles: bool = True
    theme: str = "dark_gold"

class UserProfile(BaseModel):
    user_id: str
    email: str
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    provider: str = "email"
    created_at: Optional[datetime] = None
    preferences: UserPreferences = Field(default_factory=UserPreferences)

class UpdatePreferencesRequest(BaseModel):
    preferred_language: Optional[str] = None
    default_visual_style: Optional[str] = None
    auto_generate_subtitles: Optional[bool] = None
