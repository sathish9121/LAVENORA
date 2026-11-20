import os
import sys

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, backend_dir)

from app.core.config import settings
from app.providers import get_llm_provider
from app.providers.mock_provider import MockProvider

def test_config():
    assert settings.APP_NAME == "LAVENORA"
    assert settings.PORT == 8000
    print("Test 1: App Config validated.")

def test_provider_factory():
    provider = get_llm_provider("mock")
    assert isinstance(provider, MockProvider)
    print("Test 2: Provider factory validated.")

if __name__ == "__main__":
    test_config()
    test_provider_factory()
    print("All backend unit tests passed successfully!")
