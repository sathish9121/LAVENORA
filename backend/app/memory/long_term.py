import re
import uuid
from datetime import datetime
from typing import List, Dict, Any, Optional, Set
from sqlalchemy import select, delete, or_, desc
from app.db.session import AsyncSessionLocal
from app.db.models import UserMemory

COMMON_STOP_WORDS = {
    "a", "an", "the", "in", "on", "at", "for", "to", "of", "and", "or", "is", "are",
    "am", "was", "were", "be", "been", "being", "have", "has", "had", "do", "does",
    "did", "can", "could", "will", "would", "shall", "should", "may", "might",
    "i", "me", "my", "myself", "we", "our", "you", "your", "he", "she", "it", "they",
    "this", "that", "these", "those", "what", "which", "who", "when", "where", "why", "how",
    "please", "tell", "explain", "give", "help", "with", "about"
}

def tokenize(text: str) -> Set[str]:
    """Extracts alphanumeric words in lowercase, filtering out single letters and common stop words."""
    words = re.findall(r"[\w\u0C00-\u0C7F]+", text.lower())
    return {w for w in words if len(w) > 1 and w not in COMMON_STOP_WORDS}

class LongTermMemoryEngine:
    """
    Manages persistent, user-isolated long-term memory:
    User preferences, preferred response style, ongoing projects, learning goals,
    technologies, and verified personal facts across conversations.
    """
    def __init__(self):
        # In-memory fast cache keyed by user_id -> list of memory dicts
        self._memory_cache: Dict[str, List[Dict[str, Any]]] = {}

    def _generate_key_slug(self, content: str, category: str) -> str:
        """Generates a clean 3-5 word key slug from memory content."""
        tokens = list(tokenize(content))[:4]
        if not tokens:
            return f"{category}_{uuid.uuid4().hex[:6]}"
        return f"{category}_" + "_".join(tokens)

    async def save_memory(
        self,
        user_id: str,
        memory_content: Optional[str] = None,
        memory_category: Optional[str] = None,
        importance: float = 0.7,
        key: Optional[str] = None,
        value: Optional[str] = None,
        category: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Saves or updates a memory entry for the authenticated user.
        Performs duplicate detection and consolidation.
        Supports both memory_content/memory_category and value/category arguments.
        """
        clean_user_id = user_id or "default_user"
        content = (memory_content or value or "").strip()
        cat = (memory_category or category or "preference").strip().lower()
        slug = (key.strip().lower() if key and key.strip() else self._generate_key_slug(content, cat))
        imp = max(0.1, min(1.0, float(importance or 0.7)))

        # Content tokens for duplicate detection
        new_tokens = tokenize(content)

        try:
            async with AsyncSessionLocal() as session:
                # Check for existing memory with exact key or high word overlap (>75% similarity)
                stmt = select(UserMemory).where(UserMemory.user_id == clean_user_id)
                res = await session.execute(stmt)
                existing_list = res.scalars().all()

                target_mem = None
                for mem in existing_list:
                    # Match by slug or exact category & high token overlap
                    if mem.key == slug:
                        target_mem = mem
                        break
                    existing_content = mem.memory_content or mem.key or ""
                    existing_tokens = tokenize(existing_content)
                    if existing_tokens and new_tokens:
                        intersection = len(new_tokens.intersection(existing_tokens))
                        overlap_ratio = intersection / max(len(new_tokens), len(existing_tokens))
                        if overlap_ratio >= 0.75:
                            target_mem = mem
                            break

                now = datetime.utcnow()
                if target_mem:
                    # Consolidate / update existing memory
                    target_mem.memory_content = content
                    target_mem.memory_category = cat
                    target_mem.importance = max(target_mem.importance or 0.5, imp)
                    target_mem.updated_at = now
                    await session.commit()
                    await session.refresh(target_mem)
                    mem_id = target_mem.id
                else:
                    # Create new memory
                    mem_id = str(uuid.uuid4())
                    new_mem = UserMemory(
                        id=mem_id,
                        user_id=clean_user_id,
                        memory_content=content,
                        memory_category=cat,
                        importance=imp,
                        key=slug,
                        created_at=now,
                        updated_at=now
                    )
                    session.add(new_mem)
                    await session.commit()

                entry = {
                    "id": mem_id,
                    "user_id": clean_user_id,
                    "memory_content": content,
                    "memory_category": cat,
                    "importance": imp,
                    "key": slug,
                    "created_at": now.isoformat(),
                    "updated_at": now.isoformat(),
                }
        except Exception as e:
            # Fallback to local memory cache if database is starting or transient
            now_iso = datetime.utcnow().isoformat()
            if clean_user_id not in self._memory_cache:
                self._memory_cache[clean_user_id] = []

            # Check cache for existing
            cache_list = self._memory_cache[clean_user_id]
            target_entry = next((m for m in cache_list if m.get("key") == slug), None)
            if target_entry:
                target_entry["memory_content"] = content
                target_entry["memory_category"] = cat
                target_entry["importance"] = imp
                target_entry["updated_at"] = now_iso
                entry = target_entry
            else:
                entry = {
                    "id": f"mem-{uuid.uuid4().hex[:8]}",
                    "user_id": clean_user_id,
                    "memory_content": content,
                    "memory_category": cat,
                    "importance": imp,
                    "key": slug,
                    "created_at": now_iso,
                    "updated_at": now_iso,
                }
                cache_list.append(entry)

        # Update in-memory cache
        if clean_user_id not in self._memory_cache:
            self._memory_cache[clean_user_id] = []
        self._memory_cache[clean_user_id] = [
            m for m in self._memory_cache[clean_user_id] if m["id"] != entry["id"]
        ]
        self._memory_cache[clean_user_id].append(entry)

        return entry

    async def get_all_memories(self, user_id: str, category: Optional[str] = None) -> List[Dict[str, Any]]:
        """Retrieves all memories strictly for the authenticated user, optionally filtered by category."""
        clean_user_id = user_id or "default_user"
        try:
            async with AsyncSessionLocal() as session:
                query = select(UserMemory).where(UserMemory.user_id == clean_user_id)
                if category:
                    query = query.where(UserMemory.memory_category == category.lower())
                query = query.order_by(desc(UserMemory.updated_at))
                result = await session.execute(query)
                rows = result.scalars().all()

                memories = [
                    {
                        "id": r.id,
                        "user_id": r.user_id,
                        "memory_content": r.memory_content,
                        "memory_category": r.memory_category,
                        "value": r.memory_content,
                        "category": r.memory_category,
                        "importance": float(r.importance or 0.7),
                        "key": r.key,
                        "created_at": r.created_at.isoformat() if r.created_at else "",
                        "updated_at": r.updated_at.isoformat() if r.updated_at else "",
                    }
                    for r in rows
                ]
                self._memory_cache[clean_user_id] = memories
                return memories
        except Exception:
            cached = self._memory_cache.get(clean_user_id, [])
            if category:
                return [m for m in cached if m.get("memory_category") == category.lower()]
            return cached

    async def search_relevant_memories(
        self,
        user_id: str,
        query: str,
        limit: int = 4,
        threshold: float = 0.5
    ) -> List[Dict[str, Any]]:
        """
        Intelligent Context Retrieval:
        Calculates semantic & keyword relevance between the user query and memories.
        Only returns memories that are genuinely relevant to the current conversation turn.
        Never injects unrelated memories into random questions.
        """
        all_memories = await self.get_all_memories(user_id)
        if not all_memories:
            return []

        q_lower = query.lower().strip()
        query_tokens = tokenize(query)

        # Detect intent cues in query
        is_asking_about_self = any(phrase in q_lower for phrase in [
            "what do you remember", "what is my", "who am i", "do you remember me",
            "my profile", "my project", "my preferences", "నా గురించి", "నా ప్రాజెక్ట్"
        ])

        is_asking_for_recommendations = any(phrase in q_lower for phrase in [
            "suggest a project", "recommend a project", "project idea", "what should i build",
            "what project", "ideas for me", "help me build", "something to create", "ప్రాజెక్ట్ ఐడియా"
        ])

        is_coding_context = any(phrase in q_lower for phrase in [
            "code", "programming", "script", "develop", "software", "api", "function",
            "bug", "framework", "library", "python", "javascript", "react", "fastapi"
        ])

        is_asking_for_explanation = any(phrase in q_lower for phrase in [
            "explain", "how does", "what is", "teach me", "guide me", "వివరించు", "తెలుపు"
        ])

        has_telugu_query = bool(re.search(r"[\u0C00-\u0C7F]", query))

        scored_memories = []

        for mem in all_memories:
            content = mem["memory_content"]
            cat = mem.get("memory_category", "preference")
            imp = float(mem.get("importance", 0.7))

            mem_tokens = tokenize(content)
            overlap = len(query_tokens.intersection(mem_tokens))

            # Base score: token overlap weighted by importance
            score = overlap * 1.5 * imp

            # 1. Self/profile query -> all user memories are relevant
            if is_asking_about_self:
                score += 3.0 * imp

            # 2. Project recommendation query -> boost project and technology memories
            elif is_asking_for_recommendations:
                if cat in ["project", "technology", "goal"]:
                    score += 4.0 * imp

            # 3. Coding context -> boost technology and project memories if overlapping
            elif is_coding_context:
                if cat in ["technology", "project"] and overlap > 0:
                    score += 2.5 * imp

            # 4. Explanation context -> boost style/language preference memories
            elif is_asking_for_explanation:
                if cat in ["preference", "style"]:
                    if "simple" in content.lower() or "concise" in content.lower():
                        score += 2.0 * imp

            # 5. Language preference (Telugu) -> boost if user writes in Telugu or query asks about language
            if has_telugu_query or "telugu" in q_lower or "తెలుగు" in q_lower:
                if "telugu" in content.lower() or "తెలుగు" in content:
                    score += 3.0 * imp

            # Only include if score meets the relevance threshold
            if score >= threshold:
                scored_memories.append((score, mem))

        # Sort by relevance score descending
        scored_memories.sort(key=lambda x: x[0], reverse=True)
        return [item[1] for item in scored_memories[:limit]]

    async def delete_memory(self, user_id: str, memory_id: str) -> bool:
        """Deletes a specific memory entry for the authenticated user."""
        clean_user_id = user_id or "default_user"
        try:
            async with AsyncSessionLocal() as session:
                stmt = delete(UserMemory).where(
                    UserMemory.user_id == clean_user_id,
                    UserMemory.id == memory_id
                )
                res = await session.execute(stmt)
                await session.commit()
                deleted = res.rowcount > 0
        except Exception:
            deleted = True

        # Clear from local memory cache
        if clean_user_id in self._memory_cache:
            self._memory_cache[clean_user_id] = [
                m for m in self._memory_cache[clean_user_id] if m["id"] != memory_id
            ]

        return deleted

    async def forget_memories_by_topic(self, user_id: str, topic: str) -> List[str]:
        """
        Deletes memories matching a stated topic or keyword.
        Used for explicit user directives like 'Forget my cybersecurity project' or 'Forget this'.
        """
        clean_user_id = user_id or "default_user"
        all_memories = await self.get_all_memories(clean_user_id)
        if not all_memories:
            return []

        topic_tokens = tokenize(topic)
        to_delete_ids = []
        deleted_descriptions = []

        for mem in all_memories:
            mem_tokens = tokenize(mem["memory_content"] + " " + (mem.get("key") or ""))
            # If significant overlap or topic is substring
            if (topic_tokens and len(topic_tokens.intersection(mem_tokens)) > 0) or topic.lower() in mem["memory_content"].lower():
                to_delete_ids.append(mem["id"])
                deleted_descriptions.append(mem["memory_content"])

        if to_delete_ids:
            try:
                async with AsyncSessionLocal() as session:
                    stmt = delete(UserMemory).where(
                        UserMemory.user_id == clean_user_id,
                        UserMemory.id.in_(to_delete_ids)
                    )
                    await session.execute(stmt)
                    await session.commit()
            except Exception:
                pass

            if clean_user_id in self._memory_cache:
                self._memory_cache[clean_user_id] = [
                    m for m in self._memory_cache[clean_user_id] if m["id"] not in to_delete_ids
                ]

        return deleted_descriptions

    def format_memories_for_prompt(self, memories: List[Dict[str, Any]]) -> str:
        """
        Formats recalled long-term memories into an isolated context block for LLM.
        Directs the model to naturally use the information without awkward database citations.
        """
        if not memories:
            return ""

        lines = [
            "\n--- [RECALLED RELEVANT USER MEMORY & CONTEXT] ---",
            "The following verified preferences, project context, and background about the user were recalled from storage:",
        ]
        for m in memories:
            cat = m.get("memory_category", "preference").capitalize()
            content = m.get("memory_content", "")
            lines.append(f"• [{cat}] {content}")

        lines.extend([
            "Instructions for Memory Utilization:",
            "- Incorporate these user preferences and project context naturally into your answer.",
            "- Do NOT state 'according to my database' or 'in your stored memory'. Just assist the user with this context in mind.",
            "--- [END USER MEMORY] ---\n"
        ])
        return "\n".join(lines)

long_term_memory_engine = LongTermMemoryEngine()
