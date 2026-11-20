import os
import sys
import jwt
import time

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, backend_dir)

from app.core.config import settings
from app.core.auth import decode_token_claims
from app.providers import get_llm_provider
from app.providers.mock_provider import MockProvider
from app.schemas.user import UserProfile, UserPreferences

def test_config():
    assert settings.APP_NAME == "LAVENORA"
    assert settings.PORT == 8000
    print("Test 1: App Config validated.")

def test_provider_factory():
    provider = get_llm_provider("mock")
    assert isinstance(provider, MockProvider)
    print("Test 2: Provider factory validated.")

def test_auth_token_claims():
    # Simulate a Supabase JWT payload
    test_payload = {
        "sub": "user_12345_test",
        "email": "creator@lavenora.ai",
        "exp": int(time.time()) + 3600,
        "aud": "authenticated",
        "user_metadata": {
            "full_name": "Lavenora Creator",
            "avatar_url": "https://lavenora.ai/avatar.png"
        },
        "app_metadata": {
            "provider": "google"
        }
    }
    
    # Generate token
    token = jwt.encode(test_payload, "test_secret_for_unit_tests", algorithm="HS256")
    claims = decode_token_claims(token)
    
    assert claims["sub"] == "user_12345_test"
    assert claims["email"] == "creator@lavenora.ai"
    assert claims["user_metadata"]["full_name"] == "Lavenora Creator"
    assert claims["app_metadata"]["provider"] == "google"
    print("Test 3: Authentication claims decoding and validation passed.")

def test_user_profile_schema():
    profile = UserProfile(
        user_id="user_12345_test",
        email="creator@lavenora.ai",
        full_name="Lavenora Creator",
        provider="google",
        preferences=UserPreferences(preferred_language="telugu")
    )
    assert profile.preferences.preferred_language == "telugu"
    assert profile.provider == "google"
    print("Test 4: User Profile schema and preferences validated.")

if __name__ == "__main__":
    test_config()
    test_provider_factory()
    test_auth_token_claims()
    test_user_profile_schema()
    print("ALL BACKEND AUTH & CORE UNIT TESTS PASSED SUCCESSFULLY!")
