from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse
from app.schemas.chat import ChatStreamRequest
from app.orchestrator.engine import ai_orchestrator
from app.core.auth import get_current_user
from app.schemas.user import UserProfile

router = APIRouter(prefix="/orchestrator", tags=["AI Orchestrator"])

@router.post("/stream")
async def stream_orchestrator(request: ChatStreamRequest, req: Request):
    """
    Primary real-time SSE streaming gateway for the LAVENORA AI Orchestrator.
    Emits planning events, tool status, memory recalls, and streamed tokens.
    """
    # Extract user identity if auth header is present
    user_id = "default_user"
    auth_header = req.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        try:
            from app.core.auth import decode_token_claims
            claims = decode_token_claims(auth_header.split(" ")[1])
            user_id = claims.get("sub", "default_user")
        except Exception:
            user_id = "default_user"

    return StreamingResponse(
        ai_orchestrator.orchestrate_stream(
            messages=request.messages,
            user_id=user_id,
            conversation_id=request.conversation_id,
            attachments=request.attachments,
            provider=request.provider,
            model=request.model,
            language=request.language,
            temperature=request.temperature or 0.7
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )
