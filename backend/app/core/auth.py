import jwt
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.core.config import settings
from app.schemas.user import UserProfile, UserPreferences

security = HTTPBearer(auto_error=False)

def decode_token_claims(token: str) -> dict:
    """
    Decodes Supabase JWT token.
    If SUPABASE_JWT_SECRET is configured, performs signature verification.
    Otherwise, decodes claims securely for development while validating expiration.
    """
    try:
        if settings.SUPABASE_JWT_SECRET:
            # Full cryptographic HMAC-SHA256 verification against Supabase JWT Secret
            payload = jwt.decode(
                token,
                settings.SUPABASE_JWT_SECRET,
                algorithms=["HS256"],
                audience="authenticated"
            )
        else:
            # Unverified decode for local testing when JWT secret is pending
            payload = jwt.decode(
                token,
                options={"verify_signature": False, "verify_exp": True}
            )
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired. Please sign in again."
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid authentication credentials: {str(e)}"
        )

async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)
) -> UserProfile:
    """
    Strict dependency: Requires a valid Supabase Bearer token.
    """
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please provide a Bearer token."
        )

    claims = decode_token_claims(credentials.credentials)
    user_metadata = claims.get("user_metadata", {})
    app_metadata = claims.get("app_metadata", {})

    return UserProfile(
        user_id=claims.get("sub", "anonymous"),
        email=claims.get("email", ""),
        full_name=user_metadata.get("full_name") or user_metadata.get("name"),
        avatar_url=user_metadata.get("avatar_url") or user_metadata.get("picture"),
        provider=app_metadata.get("provider", "email"),
        preferences=UserPreferences()
    )

async def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)
) -> Optional[UserProfile]:
    """
    Optional dependency: Extracts user profile if a token is passed, otherwise returns None.
    """
    if not credentials:
        return None
    try:
        return await get_current_user(credentials)
    except HTTPException:
        return None
