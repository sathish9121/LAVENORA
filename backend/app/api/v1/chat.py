import json
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from app.schemas.chat import ChatStreamRequest
from app.providers import get_llm_provider

router = APIRouter(prefix="/chat", tags=["Chat"])

@router.post("/stream")
async def stream_chat(request: ChatStreamRequest):
    # Set bilingual system prompt if Telugu is requested or detected
    system_prompt = request.system_prompt
    if request.language == "telugu":
        system_prompt = (
            "You are LAVENORA — an elite Personal AI Creative Agent. Tagline: IMAGINE • CREATE • BEYOND. "
            "Please respond primarily in clear, natural, and expressive Telugu (తెలుగు), while keeping technical "
            "terms or English names understandable. Be encouraging, creative, and polite."
        )

    async def event_generator():
        try:
            provider = get_llm_provider(request.provider)
            async for chunk in provider.stream_chat(
                messages=request.messages,
                model=request.model,
                temperature=request.temperature or 0.7,
                system_prompt=system_prompt
            ):
                payload = json.dumps({"token": chunk})
                yield f"data: {payload}\n\n"
            
            yield f"data: {json.dumps({'done': True})}\n\n"
        except Exception as e:
            err_msg = f"⚠️ Provider Error: {str(e)}"
            yield f"data: {json.dumps({'token': err_msg})}\n\n"
            yield f"data: {json.dumps({'done': True})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )
