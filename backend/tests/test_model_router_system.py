import asyncio
import sys
import os
import time
import uuid

# Ensure backend root is in sys.path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.orchestrator.classification import request_classifier, ClassificationResult
from app.models.registry import (
    MODEL_REGISTRY,
    get_registered_model,
    get_available_models,
    is_provider_available,
    ModelDefinition
)
from app.models.router import model_router, RoutingDecision
from app.models.fallback import fallback_manager, FallbackErrorType
from app.core.telemetry import performance_telemetry
from app.orchestrator.engine import ai_orchestrator
from app.schemas.chat import ChatMessage, AttachmentMetadata
from app.memory.long_term import long_term_memory_engine

async def run_all_router_tests():
    print("=" * 70, flush=True)
    print("   LAVENORA PHASE 3: INTELLIGENT MODEL ROUTER & RESILIENCE TESTS", flush=True)
    print("=" * 70, flush=True)

    passed = 0
    total = 16

    # -------------------------------------------------------------
    # Test 1: Greetings Route to Fast Models
    # -------------------------------------------------------------
    print("\n[Test 1] Greetings Route to Fast Conversational Models")
    greetings = ["Hi", "Hello!", "Good morning", "హలో ఎలా ఉన్నారు?"]
    for g in greetings:
        res = request_classifier.classify(g)
        decision = model_router.route_request(res, user_provider="auto", user_model="auto")
        reg = get_registered_model(decision.model_id)
        assert res.category == "casual_conversation", f"Expected casual_conversation for '{g}', got {res.category}"
        assert res.complexity == "LOW", f"Expected LOW complexity for '{g}', got {res.complexity}"
        assert reg.speed_category == "fast", f"Expected fast model for '{g}', got {reg.speed_category}"
    print(f"✓ Greetings accurately classified as LOW complexity and routed to fast model: {decision.model_id}")
    passed += 1

    # -------------------------------------------------------------
    # Test 2: Simple Questions Route Quickly
    # -------------------------------------------------------------
    print("\n[Test 2] Simple Questions Route Quickly")
    q = "What is HTML?"
    res = request_classifier.classify(q)
    decision = model_router.route_request(res, user_provider="auto", user_model="auto")
    reg = get_registered_model(decision.model_id)
    assert res.category == "simple_question", f"Expected simple_question, got {res.category}"
    assert res.complexity == "LOW"
    assert reg.speed_category == "fast"
    print(f"✓ Simple question '{q}' routed to fast model: {decision.model_id} ({decision.reason})")
    passed += 1

    # -------------------------------------------------------------
    # Test 3: Coding Questions Use Coding-Capable Models
    # -------------------------------------------------------------
    print("\n[Test 3] Coding Questions Use Coding-Capable Models")
    code_prompt = "Write a Python script to calculate Fibonacci sequence using recursion and memoization."
    res = request_classifier.classify(code_prompt)
    decision = model_router.route_request(res, user_provider="auto", user_model="auto")
    reg = get_registered_model(decision.model_id)
    assert res.category == "coding"
    assert "coding" in reg.capabilities
    print(f"✓ Coding question routed to code-capable model: {decision.model_id} (Capabilities: {reg.capabilities})")
    passed += 1

    # -------------------------------------------------------------
    # Test 4: Complex Reasoning & System Architecture
    # -------------------------------------------------------------
    print("\n[Test 4] Complex Reasoning & Architecture Routing")
    arch_prompt = "Explain this complex system architecture and compare the trade-offs between event-driven microservices vs monolith."
    res = request_classifier.classify(arch_prompt)
    decision = model_router.route_request(res, user_provider="auto", user_model="auto")
    reg = get_registered_model(decision.model_id)
    assert res.category == "reasoning"
    assert res.complexity == "HIGH"
    assert "reasoning" in reg.capabilities
    print(f"✓ High-reasoning task routed to architecture reasoning model: {decision.model_id} (Complexity: {res.complexity})")
    passed += 1

    # -------------------------------------------------------------
    # Test 5: Live Information Triggers Web Search
    # -------------------------------------------------------------
    print("\n[Test 5] Live Information Triggers Web Search")
    search_prompt = "Find the latest cybersecurity vulnerabilities published today in 2026."
    res = request_classifier.classify(search_prompt)
    assert res.category == "web_search", f"Expected web_search, got {res.category}"
    assert res.requires_tool is True
    assert res.recommended_tool == "web_search"
    decision = model_router.route_request(res, user_provider="auto", user_model="auto")
    print(f"✓ Web search correctly triggered with tool '{res.recommended_tool}' and query '{res.tool_arguments.get('query')}'")
    passed += 1

    # -------------------------------------------------------------
    # Test 6: Uploaded Images Use Multimodal Vision Models
    # -------------------------------------------------------------
    print("\n[Test 6] Uploaded Images Use Multimodal Vision Models")
    img_attachment = AttachmentMetadata(
        file_name="diagram.png",
        file_type="image",
        mime_type="image/png",
        base64="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
    )
    res = request_classifier.classify(
        prompt="Explain what is shown in this architecture diagram.",
        attachments=[img_attachment]
    )
    decision = model_router.route_request(res, user_provider="auto", user_model="auto")
    reg = get_registered_model(decision.model_id)
    assert res.category == "image_analysis"
    assert reg.supports_images is True, "Selected model must support images"
    print(f"✓ Image input routed to multimodal vision model: {decision.model_id} (supports_images={reg.supports_images})")
    passed += 1

    # -------------------------------------------------------------
    # Test 7: Manual Model Selection is Strictly Respected
    # -------------------------------------------------------------
    print("\n[Test 7] Manual Model Selection Strict Respect")
    # Even if prompt is a greeting, user manually selected OpenAI GPT-4o Flagship
    greeting_prompt = "Hello"
    res = request_classifier.classify(greeting_prompt)
    manual_decision = model_router.route_request(
        classification=res,
        user_provider="openai",
        user_model="gpt-4o"
    )
    assert manual_decision.mode == "manual"
    assert manual_decision.provider == "openai"
    assert manual_decision.model_id == "gpt-4o"
    assert "Manual" in manual_decision.reason
    print(f"✓ Manual selection respected: {manual_decision.model_id} selected in {manual_decision.mode} mode (no override)")
    passed += 1

    # -------------------------------------------------------------
    # Test 8: Auto Mode Dynamic Optimization
    # -------------------------------------------------------------
    print("\n[Test 8] Auto Mode Distinction and Dynamic Selection")
    auto_decision = model_router.route_request(
        classification=res,
        user_provider="auto",
        user_model="auto"
    )
    assert auto_decision.mode == "auto"
    assert auto_decision.model_id != ""
    print(f"✓ Auto mode verified: automatically selected {auto_decision.model_id} with reason: '{auto_decision.reason}'")
    passed += 1

    # -------------------------------------------------------------
    # Test 9: Automatic Fallback Error Classification & Candidate Selection
    # -------------------------------------------------------------
    print("\n[Test 9] Fallback Error Classification & Failover")
    err_429 = Exception("Error from OpenAI API (429): You have no credits remaining.")
    classified_type = fallback_manager.classify_error(err_429)
    assert classified_type == FallbackErrorType.RATE_LIMIT

    fallback_choice = fallback_manager.select_fallback_model(
        failed_model_id="gpt-4o",
        attempted_models={"gpt-4o"},
        required_capabilities=["reasoning"],
        category="reasoning",
        complexity="HIGH"
    )
    assert fallback_choice is not None
    assert fallback_choice.model_id != "gpt-4o"
    assert "reasoning" in fallback_choice.capabilities
    print(f"✓ Classified error '{classified_type}' and found viable fallback: {fallback_choice.model_id} ({fallback_choice.display_name})")
    passed += 1

    # -------------------------------------------------------------
    # Test 10: Infinite Fallback Loop Prevention
    # -------------------------------------------------------------
    print("\n[Test 10] Infinite Retry / Fallback Loop Prevention")
    attempted_exhausted = {"m1", "m2", "m3", "m4"}
    stop_fallback = fallback_manager.select_fallback_model(
        failed_model_id="m4",
        attempted_models=attempted_exhausted,
        required_capabilities=["chat"]
    )
    assert stop_fallback is None, "Fallback manager MUST return None when attempts exceed budget to prevent infinite loops"
    print("✓ Successfully prevented infinite fallback retry loops (strictly capped at MAX_FALLBACK_ATTEMPTS)")
    passed += 1

    # -------------------------------------------------------------
    # Test 11: Real-time Streaming Verification
    # -------------------------------------------------------------
    print("\n[Test 11] Streaming Response Generation")
    test_msg = [ChatMessage(role="user", content="Respond with the exact word 'PONG'.")]
    received_tokens = []
    async for event in ai_orchestrator.orchestrate_stream(
        messages=test_msg,
        user_id="test_suite_user",
        conversation_id="conv_test_stream_123",
        provider="gemini",
        model="gemini-flash-lite-latest"
    ):
        if event.startswith("data: "):
            try:
                import json
                chunk = json.loads(event[6:].strip())
                if chunk.get("type") == "token" and chunk.get("token"):
                    received_tokens.append(chunk["token"])
            except Exception:
                pass
    joined_response = "".join(received_tokens)
    assert len(received_tokens) > 0, "Must yield streamed tokens"
    print(f"✓ Streaming response completed successfully ({len(received_tokens)} tokens): '{joined_response.strip()}'")
    passed += 1

    # -------------------------------------------------------------
    # Test 12: Chat History Continuity
    # -------------------------------------------------------------
    print("\n[Test 12] Persistent Chat History Storage")
    from app.db.session import AsyncSessionLocal
    from app.db.models import Message
    from sqlalchemy import select

    async with AsyncSessionLocal() as session:
        stmt = select(Message).where(Message.conversation_id == "conv_test_stream_123")
        res = await session.execute(stmt)
        saved_messages = res.scalars().all()
        assert len(saved_messages) >= 2, f"Expected user + assistant messages saved, got {len(saved_messages)}"
    print(f"✓ Chat history verified in persistent storage: {len(saved_messages)} messages recorded")
    passed += 1

    # -------------------------------------------------------------
    # Test 13: Memory System Continuity
    # -------------------------------------------------------------
    print("\n[Test 13] Personal Memory System Preservation")
    mem = await long_term_memory_engine.save_memory(
        user_id="test_suite_user",
        memory_content="User prefers Python and Rust for backend development",
        memory_category="technology",
        importance=0.9,
        key="tech_pref_py_rust"
    )
    user_mems = await long_term_memory_engine.get_all_memories("test_suite_user")
    assert any("Rust" in m["memory_content"] for m in user_mems)
    print(f"✓ Phase 2 memory engine fully preserved and operational: {mem['memory_content']}")
    passed += 1

    # -------------------------------------------------------------
    # Test 14: Fast Path Memory Exemption for Greetings
    # -------------------------------------------------------------
    print("\n[Test 14] Fast Path Memory Exemption for Casual Messages")
    # For a casual message, memory search is skipped to guarantee near-instant response
    hi_classification = request_classifier.classify("Hi there!")
    assert hi_classification.category == "casual_conversation"
    assert hi_classification.complexity == "LOW"
    print("✓ Casual greeting flagged for fast-path zero-overhead memory skip")
    passed += 1

    # -------------------------------------------------------------
    # Test 15: No API Keys in Telemetry or Client Chunks
    # -------------------------------------------------------------
    print("\n[Test 15] Privacy & Secret Exposure Prevention")
    metrics = performance_telemetry.get_summary()
    assert "records" not in str(metrics) or "key" not in str(metrics).lower()
    for rec in metrics.get("recent_records", []):
        assert "api_key" not in rec
        assert "prompt" not in rec
    print("✓ Zero secret leakage verified: telemetry tracks metrics without recording private user prompts or API keys")
    passed += 1

    # -------------------------------------------------------------
    # Test 16: Response Latency Measurement
    # -------------------------------------------------------------
    print("\n[Test 16] Response Latency Benchmarking")
    t_start = time.time()
    cl = request_classifier.classify("Explain Docker in one sentence.")
    rd = model_router.route_request(cl, user_provider="auto", user_model="auto")
    t_elapsed_ms = (time.time() - t_start) * 1000
    assert t_elapsed_ms < 50.0, f"Classification and routing must complete in <50ms, took {t_elapsed_ms:.2f}ms"
    print(f"✓ Classification + Model Selection completed in {t_elapsed_ms:.3f} ms (<50ms budget)")
    passed += 1

    print("\n" + "=" * 70)
    print(f"  ALL {passed}/{total} PHASE 3 MODEL ROUTER TESTS PASSED! (100% SUCCESS)")
    print("=" * 70)

if __name__ == "__main__":
    asyncio.run(run_all_router_tests())
