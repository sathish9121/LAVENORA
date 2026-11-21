import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Index, BigInteger
from sqlalchemy.orm import relationship
from app.db.session import Base

def generate_uuid():
    return str(uuid.uuid4())

class Conversation(Base):
    """
    Stores persistent user conversations.
    Maps directly to Supabase `conversations` table.
    """
    __tablename__ = "conversations"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(128), nullable=True, index=True)
    title = Column(String(255), nullable=False, default="New Chat")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan", order_by="Message.created_at")
    attachments = relationship("Attachment", back_populates="conversation", cascade="all, delete-orphan")

    __table_args__ = (
        Index("idx_conversations_user_updated", "user_id", "updated_at"),
    )

class Message(Base):
    """
    Individual chat messages in a conversation.
    Maps directly to Supabase `messages` table.
    """
    __tablename__ = "messages"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    conversation_id = Column(String(36), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(128), nullable=True, index=True)
    role = Column(String(32), nullable=False)  # 'user', 'assistant', 'system'
    content = Column(Text, nullable=False)
    model = Column(String(64), nullable=True, default="gemini-flash-lite-latest")
    created_at = Column(DateTime, default=datetime.utcnow)

    conversation = relationship("Conversation", back_populates="messages")
    attachments = relationship("Attachment", back_populates="message")

class Attachment(Base):
    """
    Metadata for uploaded files, images, and videos.
    Maps directly to Supabase `attachments` table.
    """
    __tablename__ = "attachments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    conversation_id = Column(String(36), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    message_id = Column(String(36), ForeignKey("messages.id", ondelete="CASCADE"), nullable=True, index=True)
    user_id = Column(String(128), nullable=True, index=True)
    file_name = Column(String(255), nullable=False)
    file_type = Column(String(64), nullable=False)  # 'image', 'document', 'video'
    mime_type = Column(String(128), nullable=False)
    storage_path = Column(Text, nullable=False)
    file_size = Column(BigInteger, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    conversation = relationship("Conversation", back_populates="attachments")
    message = relationship("Message", back_populates="attachments")

class UserMemory(Base):
    """
    Stores long-term user memories, facts, preferences, and project anchors.
    """
    __tablename__ = "user_memories"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(128), nullable=False, index=True)
    key = Column(String(128), nullable=False, index=True)
    value = Column(Text, nullable=False)
    category = Column(String(64), nullable=False, default="fact")  # fact, preference, project, persona
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("idx_user_memory_user_key", "user_id", "key"),
    )

class TaskPlanRecord(Base):
    """
    Persistent record of multi-step task plans and execution checkpoints.
    """
    __tablename__ = "task_plans"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(128), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    status = Column(String(32), nullable=False, default="pending")  # pending, in_progress, completed, failed
    steps = Column(Text, nullable=False)  # JSON serialized list of steps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# Backward-compatibility aliases
ConversationSession = Conversation
ConversationMessage = Message
