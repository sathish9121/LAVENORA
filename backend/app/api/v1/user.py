from fastapi import APIRouter, Depends
from app.core.auth import get_current_user
from app.schemas.user import UserProfile, UpdatePreferencesRequest, UserPreferences

router = APIRouter(prefix="/user", tags=["User"])

# In-memory preference storage for user isolation (transitioning to DB in Phase 2)
USER_PREFERENCES_STORE = {}

@router.get("/me", response_model=UserProfile)
async def get_profile(current_user: UserProfile = Depends(get_current_user)):
    """Returns the authenticated user's isolated profile and preferences."""
    if current_user.user_id in USER_PREFERENCES_STORE:
        current_user.preferences = USER_PREFERENCES_STORE[current_user.user_id]
    return current_user

@router.patch("/preferences", response_model=UserPreferences)
async def update_preferences(
    req: UpdatePreferencesRequest,
    current_user: UserProfile = Depends(get_current_user)
):
    """Updates preferences for the authenticated user."""
    prefs = USER_PREFERENCES_STORE.get(current_user.user_id, UserPreferences())
    
    if req.preferred_language is not None:
        prefs.preferred_language = req.preferred_language
    if req.default_visual_style is not None:
        prefs.default_visual_style = req.default_visual_style
    if req.auto_generate_subtitles is not None:
        prefs.auto_generate_subtitles = req.auto_generate_subtitles

    USER_PREFERENCES_STORE[current_user.user_id] = prefs
    return prefs
