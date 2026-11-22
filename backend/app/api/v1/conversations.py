import uuid
import logging
from pathlib import Path
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query, Request
from sqlalchemy import select, delete, or_, desc
from app.db.session import AsyncSessionLocal
from app.db.models import Conversation, Message, Attachment
from app.schemas.chat import (
    ConversationSummary,
    ConversationDetail,
    ConversationUpdate,
    ChatMessage,
    AttachmentMetadata
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/conversations", tags=["Conversations"])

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

@router.get("", response_model=List[ConversationSummary])
async def list_conversations(req: Request, limit: int = Query(50, ge=1, le=100)):
    """
    Lists recent conversations for the authenticated user, ordered by most recent activity.
    """
    user_id = extract_user_id(req)
    try:
        async with AsyncSessionLocal() as session:
            stmt = (
                select(Conversation)
                .where(or_(Conversation.user_id == user_id, Conversation.user_id == "default_user", Conversation.user_id.is_(None)))
                .order_by(desc(Conversation.updated_at))
                .limit(limit)
            )
            result = await session.execute(stmt)
            conversations = result.scalars().all()

            summaries = []
            for c in conversations:
                # Exclude temporary optimistic IDs
                if c.id.startswith("pending-"):
                    continue
                summaries.append(
                    ConversationSummary(
                        id=c.id,
                        title=c.title,
                        created_at=c.created_at.isoformat() if c.created_at else datetime.utcnow().isoformat(),
                        updated_at=c.updated_at.isoformat() if c.updated_at else datetime.utcnow().isoformat(),
                    )
                )
            return summaries
    except Exception as e:
        logger.error(f"[Conversations API] Failed to list conversations: {e}", exc_info=True)
        return []

@router.post("", response_model=ConversationSummary)
async def create_conversation(req: Request, title: Optional[str] = Query(None)):
    """
    Creates a new conversation session with a unique UUID.
    """
    user_id = extract_user_id(req)
    conv_id = str(uuid.uuid4())
    conv_title = title.strip() if title and title.strip() else "New Chat"

    try:
        async with AsyncSessionLocal() as session:
            conv = Conversation(
                id=conv_id,
                user_id=user_id,
                title=conv_title,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow()
            )
            session.add(conv)
            await session.commit()
            await session.refresh(conv)

            return ConversationSummary(
                id=conv.id,
                title=conv.title,
                created_at=conv.created_at.isoformat(),
                updated_at=conv.updated_at.isoformat()
            )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create conversation: {str(e)}")

@router.get("/search", response_model=List[ConversationSummary])
async def search_conversations(req: Request, q: str = Query(..., min_length=1)):
    """
    Searches conversation history by title or message contents.
    """
    user_id = extract_user_id(req)
    query = f"%{q.strip().lower()}%"

    try:
        async with AsyncSessionLocal() as session:
            stmt = (
                select(Conversation)
                .outerjoin(Message, Message.conversation_id == Conversation.id)
                .where(
                    or_(Conversation.user_id == user_id, Conversation.user_id == "default_user", Conversation.user_id.is_(None)),
                    or_(
                        Conversation.title.ilike(query),
                        Message.content.ilike(query)
                    )
                )
                .distinct()
                .order_by(desc(Conversation.updated_at))
                .limit(30)
            )
            result = await session.execute(stmt)
            conversations = result.scalars().all()

            return [
                ConversationSummary(
                    id=c.id,
                    title=c.title,
                    created_at=c.created_at.isoformat() if c.created_at else datetime.utcnow().isoformat(),
                    updated_at=c.updated_at.isoformat() if c.updated_at else datetime.utcnow().isoformat()
                )
                for c in conversations
            ]
    except Exception:
        return []

@router.get("/{conversation_id}", response_model=ConversationDetail)
async def get_conversation(conversation_id: str, req: Request):
    """
    Retrieves full conversation messages and attachments.
    """
    # Gracefully handle transient optimistic IDs from the UI
    if conversation_id.startswith("pending-"):
        return ConversationDetail(
            id=conversation_id,
            title="New Chat",
            created_at=datetime.utcnow().isoformat(),
            updated_at=datetime.utcnow().isoformat(),
            messages=[]
        )

    user_id = extract_user_id(req)
    try:
        async with AsyncSessionLocal() as session:
            stmt = select(Conversation).where(Conversation.id == conversation_id)
            result = await session.execute(stmt)
            conv = result.scalars().first()

            if not conv:
                raise HTTPException(status_code=404, detail="Conversation not found.")

            # Load messages
            msg_stmt = (
                select(Message)
                .where(Message.conversation_id == conversation_id)
                .order_by(Message.created_at.asc())
            )
            msg_res = await session.execute(msg_stmt)
            db_messages = msg_res.scalars().all()

            # Load attachments
            att_stmt = select(Attachment).where(Attachment.conversation_id == conversation_id)
            att_res = await session.execute(att_stmt)
            db_attachments = att_res.scalars().all()

            # Group attachments by message_id
            att_map = {}
            for a in db_attachments:
                m_id = a.message_id or "unassigned"
                if m_id not in att_map:
                    att_map[m_id] = []
                att_map[m_id].append(
                    AttachmentMetadata(
                        id=a.id,
                        file_name=a.file_name,
                        file_type=a.file_type,
                        mime_type=a.mime_type,
                        url=f"/api/v1/attachments/{Path(a.storage_path).name}",
                        file_size=a.file_size
                    )
                )

            formatted_messages = []
            for m in db_messages:
                m_atts = att_map.get(m.id, [])
                formatted_messages.append(
                    ChatMessage(
                        id=m.id,
                        role=m.role,
                        content=m.content,
                        model=m.model,
                        attachments=m_atts if m_atts else None,
                        created_at=m.created_at.isoformat() if m.created_at else None
                    )
                )

            return ConversationDetail(
                id=conv.id,
                title=conv.title,
                created_at=conv.created_at.isoformat() if conv.created_at else datetime.utcnow().isoformat(),
                updated_at=conv.updated_at.isoformat() if conv.updated_at else datetime.utcnow().isoformat(),
                messages=formatted_messages
            )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[Conversations API] Failed to fetch conversation {conversation_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to fetch conversation: {str(e)}")

@router.patch("/{conversation_id}", response_model=ConversationSummary)
async def rename_conversation(conversation_id: str, update: ConversationUpdate, req: Request):
    """
    Renames a conversation title.
    """
    user_id = extract_user_id(req)
    try:
        async with AsyncSessionLocal() as session:
            stmt = select(Conversation).where(Conversation.id == conversation_id)
            res = await session.execute(stmt)
            conv = res.scalars().first()

            if not conv:
                raise HTTPException(status_code=404, detail="Conversation not found.")

            conv.title = update.title.strip() or "Untitled Chat"
            conv.updated_at = datetime.utcnow()
            await session.commit()
            await session.refresh(conv)

            return ConversationSummary(
                id=conv.id,
                title=conv.title,
                created_at=conv.created_at.isoformat(),
                updated_at=conv.updated_at.isoformat()
            )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to rename conversation: {str(e)}")

@router.delete("/{conversation_id}")
async def delete_conversation(conversation_id: str, req: Request):
    """
    Deletes a conversation and its messages/attachments.
    """
    user_id = extract_user_id(req)
    try:
        async with AsyncSessionLocal() as session:
            stmt = select(Conversation).where(Conversation.id == conversation_id)
            res = await session.execute(stmt)
            conv = res.scalars().first()

            if not conv:
                raise HTTPException(status_code=404, detail="Conversation not found.")

            await session.delete(conv)
            await session.commit()
            return {"status": "success", "message": f"Conversation {conversation_id} deleted."}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete conversation: {str(e)}")
