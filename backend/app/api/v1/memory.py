from typing import List, Optional
from fastapi import APIRouter, Request, HTTPException, Body
from pydantic import BaseModel
from app.memory.long_term import long_term_memory_engine

router = APIRouter(prefix="/memory", tags=["Long-Term Memory"])

class SaveMemoryRequest(BaseModel):
    key: str
    value: str
    category: Optional[str] = "fact"

def get_request_user_id(req: Request) -> str:
    auth_header = req.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        try:
            from app.core.auth import decode_token_claims
            claims = decode_token_claims(auth_header.split(" ")[1])
            return claims.get("sub", "default_user")
        except Exception:
            pass
    return "default_user"

@router.get("")
async def list_memories(req: Request, category: Optional[str] = None):
    """Lists all memories stored for the current user."""
    user_id = get_request_user_id(req)
    memories = await long_term_memory_engine.get_all_memories(user_id, category=category)
    return {"user_id": user_id, "count": len(memories), "memories": memories}

@router.post("")
async def create_memory(req: Request, body: SaveMemoryRequest):
    """Creates or updates a memory item for the current user."""
    user_id = get_request_user_id(req)
    entry = await long_term_memory_engine.save_memory(
        user_id=user_id,
        key=body.key,
        value=body.value,
        category=body.category or "fact"
    )
    return {"status": "saved", "memory": entry}

@router.delete("/{memory_id}")
async def delete_memory_item(memory_id: str, req: Request):
    """Deletes a memory item for the current user."""
    user_id = get_request_user_id(req)
    success = await long_term_memory_engine.delete_memory(user_id, memory_id)
    return {"status": "deleted" if success else "failed", "memory_id": memory_id}
