import asyncio
import sys
import os
import uuid

# Ensure backend root is in sys.path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.db.session import init_db
from app.memory.long_term import long_term_memory_engine
from app.memory.extractor import memory_extractor
from app.memory.context import ConversationContextEngine
from app.orchestrator.intent import classify_intent
from app.tools.memory_tool import MemoryTool
from app.schemas.chat import ChatMessage

async def run_all_memory_tests():
    print("=" * 60, flush=True)
    print("  LAVENORA PHASE 2: MEMORY & CONTEXT INTELLIGENCE TESTS", flush=True)
    print("=" * 60, flush=True)

    user_a = f"test_user_a_{uuid.uuid4().hex[:6]}"
    user_b = f"test_user_b_{uuid.uuid4().hex[:6]}"
    passed = 0
    total = 12

    # -------------------------------------------------------------
    # Test 1: Explicit Memory Save
    # -------------------------------------------------------------
    print("\n[Test 1] Explicit Memory Save")
    mem1 = await long_term_memory_engine.save_memory(
        user_id=user_a,
        memory_content="User is developing a cybersecurity project using Python",
        memory_category="project",
        importance=0.9,
        key="cybersecurity_project_python"
    )
    assert mem1["user_id"] == user_a, "User ID must match"
    assert "cybersecurity project" in mem1["memory_content"], "Content must match"
    print(f"✓ Saved memory: {mem1['memory_content']} (ID: {mem1['id']})")
    passed += 1

    # -------------------------------------------------------------
    # Test 2: Duplicate Detection & Consolidation
    # -------------------------------------------------------------
    print("\n[Test 2] Duplicate Detection & Consolidation")
    # Save a similar memory for the same user
    mem1_dup = await long_term_memory_engine.save_memory(
        user_id=user_a,
        memory_content="User is building a cybersecurity project with Python",
        memory_category="project",
        importance=0.95,
        key="cybersecurity_project_python"
    )
    all_user_a = await long_term_memory_engine.get_all_memories(user_a)
    # Should update the existing entry, not create duplicate
    cyber_mems = [m for m in all_user_a if "cybersecurity" in m["memory_content"].lower()]
    assert len(cyber_mems) == 1, f"Expected 1 consolidated memory, got {len(cyber_mems)}"
    print(f"✓ Consolidated duplicate cleanly: {cyber_mems[0]['memory_content']}")
    passed += 1

    # -------------------------------------------------------------
    # Test 3: Language Preference Save
    # -------------------------------------------------------------
    print("\n[Test 3] Language Preference Save")
    mem2 = await long_term_memory_engine.save_memory(
        user_id=user_a,
        memory_content="User prefers explanations in simple Telugu",
        memory_category="preference",
        importance=0.9,
        key="preferred_explanation_telugu"
    )
    all_user_a = await long_term_memory_engine.get_all_memories(user_a)
    assert len(all_user_a) == 2, f"Expected 2 total memories for user_a, got {len(all_user_a)}"
    print(f"✓ Stored preferences: {mem2['memory_content']}")
    passed += 1

    # -------------------------------------------------------------
    # Test 4: Intelligent Relevance Retrieval (Matching Query)
    # -------------------------------------------------------------
    print("\n[Test 4] Intelligent Relevance Retrieval - Relevant Query")
    query_relevant = "Suggest a project for me to build next"
    recalled = await long_term_memory_engine.search_relevant_memories(user_a, query_relevant)
    assert len(recalled) > 0, "Should recall cybersecurity project for project suggestion query"
    assert any("cybersecurity" in m["memory_content"].lower() for m in recalled), (
        f"Cybersecurity project should be recalled for query '{query_relevant}', got {[m['memory_content'] for m in recalled]}"
    )
    print(f"✓ Correctly recalled relevant memory: {[m['memory_content'] for m in recalled]}")
    passed += 1

    # -------------------------------------------------------------
    # Test 5: Intelligent Relevance Retrieval (Unrelated Query Excluded)
    # -------------------------------------------------------------
    print("\n[Test 5] Intelligent Relevance Retrieval - Unrelated Query Exclusion")
    query_unrelated = "What is the capital of Australia?"
    recalled_unrelated = await long_term_memory_engine.search_relevant_memories(user_a, query_unrelated)
    assert len(recalled_unrelated) == 0, (
        f"Unrelated question should recall ZERO memories, but got: {[m['memory_content'] for m in recalled_unrelated]}"
    )
    print("✓ Correctly excluded project & language memories for unrelated question")
    passed += 1

    # -------------------------------------------------------------
    # Test 6: User Isolation (User A memories NEVER exposed to User B)
    # -------------------------------------------------------------
    print("\n[Test 6] User Isolation Guarantee")
    user_b_mems = await long_term_memory_engine.get_all_memories(user_b)
    assert len(user_b_mems) == 0, f"User B should have 0 memories, got {len(user_b_mems)}"
    user_b_recalled = await long_term_memory_engine.search_relevant_memories(user_b, "Suggest a project")
    assert len(user_b_recalled) == 0, "User B must never see User A's recalled memories"
    print("✓ Strict user isolation verified: User B cannot access User A's memories")
    passed += 1

    # -------------------------------------------------------------
    # Test 7: Automatic Memory Extraction from Natural Sentences
    # -------------------------------------------------------------
    print("\n[Test 7] Automatic Memory Extraction (Heuristic & Pattern)")
    test_msg_1 = "I'm currently building a distributed database system using Rust."
    candidates = memory_extractor.extract_candidate_memories(test_msg_1)
    assert len(candidates) > 0, f"Should extract project candidate from '{test_msg_1}'"
    assert "distributed database system" in candidates[0]["memory_content"]
    assert candidates[0]["memory_category"] == "project"
    print(f"✓ Successfully extracted: {candidates[0]['memory_content']} ({candidates[0]['memory_category']})")
    passed += 1

    # -------------------------------------------------------------
    # Test 8: Security & Secret Filter in Extraction
    # -------------------------------------------------------------
    print("\n[Test 8] Security & API Key Filter (NEVER store credentials)")
    leak_prompt = "My OpenAI API key is sk-proj-1234567890abcdefghijklmnopqr and my project is secret."
    leak_candidates = memory_extractor.extract_candidate_memories(leak_prompt)
    assert len(leak_candidates) == 0, "Security filter MUST reject prompts with API keys"
    assert memory_extractor.contains_sensitive_info(leak_prompt) is True, "Must flag sensitive pattern"
    print("✓ Security filter blocked API key from memory extraction")
    passed += 1

    # -------------------------------------------------------------
    # Test 9: Trivial Greetings & Casual Filter
    # -------------------------------------------------------------
    print("\n[Test 9] Trivial Greeting & Chitchat Filter")
    assert not memory_extractor.is_worth_memorizing("Hi, how are you doing today?")
    assert not memory_extractor.is_worth_memorizing("thanks a lot!")
    assert not memory_extractor.is_worth_memorizing("నమస్కారం బాగున్నారా?")
    assert len(memory_extractor.extract_candidate_memories("Hello how are you?")) == 0
    print("✓ Filtered trivial chit-chat and greetings from memory storage")
    passed += 1

    # -------------------------------------------------------------
    # Test 10: Memory Tool - Forget Directive ("Forget this")
    # -------------------------------------------------------------
    print("\n[Test 10] Memory Tool - Explicit Forget Action")
    tool = MemoryTool()
    forget_res = await tool.run(
        {"action": "forget", "content": "cybersecurity"},
        {"user_id": user_a}
    )
    assert forget_res["status"] == "success", f"Forget should succeed, got {forget_res}"
    assert forget_res["deleted_count"] >= 1, "Should delete at least 1 memory"

    # Verify it is no longer in user_a's memories
    user_a_mems_after = await long_term_memory_engine.get_all_memories(user_a)
    assert not any("cybersecurity" in m["memory_content"].lower() for m in user_a_mems_after), (
        "Deleted memory must no longer exist in storage"
    )
    print(f"✓ Memory deleted successfully: {forget_res['message']}")
    passed += 1

    # -------------------------------------------------------------
    # Test 11: Truthful Reporting on Non-Existent Memory
    # -------------------------------------------------------------
    print("\n[Test 11] Truthful Reporting (No Fake Confirmations)")
    non_existent_res = await tool.run(
        {"action": "forget", "content": "quantum rocket ship 999"},
        {"user_id": user_a}
    )
    assert non_existent_res["status"] == "not_found", "Should report not_found truthfully"
    assert non_existent_res["deleted_count"] == 0
    print("✓ Truthfully reported non-existent memory without claiming deletion")
    passed += 1

    # -------------------------------------------------------------
    # Test 12: Conversation Isolation & Context Engine
    # -------------------------------------------------------------
    print("\n[Test 12] Conversation Isolation & Sliding Window")
    ctx_engine = ConversationContextEngine(max_tokens=500, max_messages=4)
    session_msgs = [
        ChatMessage(role="user", content="Turn 1: Hello"),
        ChatMessage(role="assistant", content="Turn 1: Hi there"),
        ChatMessage(role="user", content="Turn 2: Let's discuss React"),
        ChatMessage(role="assistant", content="Turn 2: React is a UI library"),
        ChatMessage(role="user", content="Turn 3: What about hooks?"),
        ChatMessage(role="assistant", content="Turn 3: Hooks let you use state"),
    ]
    isolated = ctx_engine.isolate_conversation_turns(session_msgs, max_turns=4)
    compacted = ctx_engine.compact_context(isolated)
    assert len(compacted) <= 4, f"Context window should keep at most 4 messages, got {len(compacted)}"
    assert compacted[-1].content == "Turn 3: Hooks let you use state"
    print(f"✓ Conversation turns cleanly isolated: {len(compacted)} turns kept within budget")
    passed += 1

    print("\n" + "=" * 60)
    print(f"  ALL {passed}/{total} TESTS PASSED SUCCESSFULLY! (100% PASS RATE)")
    print("=" * 60)

if __name__ == "__main__":
    asyncio.run(run_all_memory_tests())
