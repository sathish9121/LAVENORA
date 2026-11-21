import re
from typing import List, Dict, Any, Optional
from sqlalchemy import select, delete
from app.db.session import AsyncSessionLocal
from app.db.models import UserMemory

class LongTermMemoryEngine:
    """
    Manages persistent, user-isolated long-term memory:
    User preferences, creator aliases, ongoing project anchors, and personal facts.
    """
    def __init__(self):
        # In-memory fast cache keyed by user_id -> list of memory dicts
        self._memory_cache: Dict[str, List[Dict[str, Any]]] = {}

    async def save_memory(
        self,
        user_id: str,
        key: str,
        value: str,
        category: str = "fact"
    ) -> Dict[str, Any]:
        """Saves or updates a memory entry for the authenticated user."""
        clean_user_id = user_id or "default_user"
        clean_key = key.strip().lower()

        try:
            async with AsyncSessionLocal() as session:
                # Check if exists
                stmt = select(UserMemory).where(
                    UserMemory.user_id == clean_user_id,
                    UserMemory.key == clean_key
                )
                result = await session.execute(stmt)
                existing = result.scalars().first()

                if existing:
                    existing.value = value
                    existing.category = category
                    await session.commit()
                    await session.refresh(existing)
                    entry = {
                        "id": existing.id,
                        "key": existing.key,
                        "value": existing.value,
                        "category": existing.category
                    }
                else:
                    new_mem = UserMemory(
                        user_id=clean_user_id,
                        key=clean_key,
                        value=value,
                        category=category
                    )
                    session.add(new_mem)
                    await session.commit()
                    await session.refresh(new_mem)
                    entry = {
                        "id": new_mem.id,
                        "key": new_mem.key,
                        "value": new_mem.value,
                        "category": new_mem.category
                    }
        except Exception:
            # Fallback to local memory cache if database is starting up
            if clean_user_id not in self._memory_cache:
                self._memory_cache[clean_user_id] = []
            
            # Update cache
            existing = next((m for m in self._memory_cache[clean_user_id] if m["key"] == clean_key), None)
            if existing:
                existing["value"] = value
                existing["category"] = category
                entry = existing
            else:
                entry = {"id": f"mem-{len(self._memory_cache[clean_user_id])}", "key": clean_key, "value": value, "category": category}
                self._memory_cache[clean_user_id].append(entry)

        return entry

    async def get_all_memories(self, user_id: str, category: Optional[str] = None) -> List[Dict[str, Any]]:
        """Retrieves all memories for a user, optionally filtered by category."""
        clean_user_id = user_id or "default_user"
        try:
            async with AsyncSessionLocal() as session:
                query = select(UserMemory).where(UserMemory.user_id == clean_user_id)
                if category:
                    query = query.where(UserMemory.category == category)
                result = await session.execute(query)
                rows = result.scalars().all()
                return [
                    {"id": r.id, "key": r.key, "value": r.value, "category": r.category}
                    for r in rows
                ]
        except Exception:
            cached = self._memory_cache.get(clean_user_id, [])
            if category:
                return [m for m in cached if m.get("category") == category]
            return cached

    async def search_relevant_memories(
        self,
        user_id: str,
        query: str,
        limit: int = 4
    ) -> List[Dict[str, Any]]:
        """
        Retrieves memories relevant to the user query based on keyword and semantic token overlap.
        """
        all_memories = await self.get_all_memories(user_id)
        if not all_memories:
            return []

        # Tokenize query words
        query_words = set(re.findall(r"\w+", query.lower()))
        scored_memories = []

        for mem in all_memories:
            mem_text = f"{mem['key']} {mem['value']} {mem['category']}".lower()
            mem_words = set(re.findall(r"\w+", mem_text))
            overlap = len(query_words.intersection(mem_words))
            
            # Prioritize preferences and creator aliases
            score = overlap
            if mem["category"] == "preference":
                score += 1.5
            if "name" in mem["key"] or "alias" in mem["key"]:
                score += 2.0

            if score > 0 or len(all_memories) <= 3:
                scored_memories.append((score, mem))

        scored_memories.sort(key=lambda x: x[0], reverse=True)
        return [item[1] for item in scored_memories[:limit]]

    async def delete_memory(self, user_id: str, memory_id: str) -> bool:
        """Deletes a specific memory entry."""
        clean_user_id = user_id or "default_user"
        try:
            async with AsyncSessionLocal() as session:
                stmt = delete(UserMemory).where(
                    UserMemory.user_id == clean_user_id,
                    UserMemory.id == memory_id
                )
                await session.execute(stmt)
                await session.commit()
                return True
        except Exception:
            if clean_user_id in self._memory_cache:
                self._memory_cache[clean_user_id] = [
                    m for m in self._memory_cache[clean_user_id] if m["id"] != memory_id
                ]
            return True

    def format_memories_for_prompt(self, memories: List[Dict[str, Any]]) -> str:
        """Formats recalled long-term memories into an isolated context block for LLM."""
        if not memories:
            return ""
        lines = [
            "\n--- [RECALLED USER LONG-TERM MEMORY] ---",
            "The following preferences and facts about the user were recalled from storage:",
        ]
        for m in memories:
            lines.append(f"• {m['key'].capitalize()}: {m['value']} (Category: {m['category']})")
        lines.append("--- [END USER MEMORY] ---\n")
        return "\n".join(lines)

long_term_memory_engine = LongTermMemoryEngine()
