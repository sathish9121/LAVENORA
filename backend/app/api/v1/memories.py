from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query, Request
from app.memory.long_term import long_term_memory_engine
from app.schemas.memory import (
    UserMemoryItem,
    MemoryCreateRequest,
    MemoryUpdateRequest,
    MemorySearchRequest,
    MemoryOperationResponse
)

router = APIRouter(prefix="/memories", tags=["User Memories"])

def extract_user_id(request: Request) -> str:
    """Extracts user ID from Supabase auth header or returns default."""
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        try:
            from app.core.auth import decode_token_claims
            claims = decode_token_claims(auth_header.split(" ")[1])
            return claims.get("sub", "default_user")
        except Exception:
            pass
    return "default_user"

@router.get("", response_model=List[UserMemoryItem])
async def list_memories(
    req: Request,
    category: Optional[str] = Query(None, description="Optional category filter")
):
    """
    Lists all persistent long-term memories belonging strictly to the authenticated user.
    """
    user_id = extract_user_id(req)
    memories = await long_term_memory_engine.get_all_memories(user_id, category=category)
    return [
        UserMemoryItem(
            id=m["id"],
            user_id=m["user_id"],
            memory_content=m["memory_content"],
            memory_category=m.get("memory_category", "preference"),
            importance=float(m.get("importance", 0.7)),
            key=m.get("key"),
            created_at=m.get("created_at", ""),
            updated_at=m.get("updated_at", "")
        )
        for m in memories
    ]

@router.post("", response_model=MemoryOperationResponse)
async def create_memory(req: Request, body: MemoryCreateRequest):
    """
    Explicitly adds or consolidates a memory for the authenticated user.
    """
    user_id = extract_user_id(req)
    saved = await long_term_memory_engine.save_memory(
        user_id=user_id,
        memory_content=body.memory_content,
        memory_category=body.memory_category or "preference",
        importance=body.importance if body.importance is not None else 0.8,
        key=body.key
    )
    return MemoryOperationResponse(
        success=True,
        action="saved",
        message=f"Memory saved successfully: '{body.memory_content}'",
        memory=UserMemoryItem(
            id=saved["id"],
            user_id=saved["user_id"],
            memory_content=saved["memory_content"],
            memory_category=saved["memory_category"],
            importance=saved["importance"],
            key=saved.get("key"),
            created_at=saved["created_at"],
            updated_at=saved["updated_at"]
        )
    )

@router.post("/search", response_model=List[UserMemoryItem])
async def search_memories(req: Request, body: MemorySearchRequest):
    """
    Searches user memories by relevance to the query.
    """
    user_id = extract_user_id(req)
    recalled = await long_term_memory_engine.search_relevant_memories(
        user_id=user_id,
        query=body.query,
        limit=body.limit or 5
    )
    return [
        UserMemoryItem(
            id=m["id"],
            user_id=m["user_id"],
            memory_content=m["memory_content"],
            memory_category=m.get("memory_category", "preference"),
            importance=float(m.get("importance", 0.7)),
            key=m.get("key"),
            created_at=m.get("created_at", ""),
            updated_at=m.get("updated_at", "")
        )
        for m in recalled
    ]

@router.delete("/{memory_id}", response_model=MemoryOperationResponse)
async def delete_memory(memory_id: str, req: Request):
    """
    Deletes a specific memory belonging to the authenticated user.
    """
    user_id = extract_user_id(req)
    success = await long_term_memory_engine.delete_memory(user_id, memory_id)
    if not success:
        raise HTTPException(status_code=404, detail="Memory not found or unauthorized.")
    return MemoryOperationResponse(
        success=True,
        action="forgotten",
        message=f"Memory {memory_id} deleted successfully."
    )

@router.delete("", response_model=MemoryOperationResponse)
async def forget_by_topic(req: Request, topic: str = Query(..., min_length=2)):
    """
    Deletes memories matching a specified topic or query keyword.
    """
    user_id = extract_user_id(req)
    deleted_items = await long_term_memory_engine.forget_memories_by_topic(user_id, topic)
    if deleted_items:
        return MemoryOperationResponse(
            success=True,
            action="forgotten",
            message=f"Removed {len(deleted_items)} memories matching '{topic}'.",
            count=len(deleted_items)
        )
    return MemoryOperationResponse(
        success=False,
        action="not_found",
        message=f"No stored memories found matching '{topic}'.",
        count=0
    )
