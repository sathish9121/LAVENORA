import asyncio
from app.schemas.chat import ChatMessage
from app.orchestrator.intent import classify_intent
from app.models.router import model_router
from app.memory.context import ConversationContextEngine
from app.tools.registry import tool_registry
from app.orchestrator.engine import ai_orchestrator

def test_intent_classification():
    # 1. Simple conversation (English & Telugu)
    intent1 = classify_intent("hi")
    assert intent1.intent_type == "conversational"
    assert intent1.complexity == "low"
    assert intent1.requires_tool is False

    intent2 = classify_intent("నమస్కారం ఎలా ఉన్నావు")
    assert intent2.intent_type == "conversational"
    assert intent2.complexity == "low"
    assert intent2.requires_tool is False
    assert intent2.detected_language == "telugu"

    # 2. Explanations (English & Telugu)
    intent3 = classify_intent("explain how quantum computing works")
    assert intent3.intent_type == "explanation"
    assert intent3.requires_tool is False

    intent4 = classify_intent("రాకెట్ ఎలా పనిచేస్తుంది వివరించు")
    assert intent4.intent_type == "explanation"
    assert intent4.detected_language == "telugu"

    # 3. Coding (Generation vs Syntax Validation)
    intent5 = classify_intent("write a python function to compute primes")
    assert intent5.intent_type == "coding"
    assert intent5.task_type == "code_generation"
    assert intent5.requires_tool is False

    intent6 = classify_intent("inspect this code:\n```python\ndef test(x):\n    return x * 2\n```")
    assert intent6.intent_type == "coding"
    assert intent6.task_type == "code_validation"
    assert intent6.requires_tool is True
    assert intent6.recommended_tool == "code_assistant"

    # 4. Current Information (Live Web Search)
    intent7 = classify_intent("what are the latest news updates today in AI")
    assert intent7.intent_type == "current_information"
    assert intent7.requires_tool is True
    assert intent7.recommended_tool == "web_search"

    # 5. File Analysis
    intent8 = classify_intent("analyze this data: id,name,score\n1,Arjun,95\n2,Kiran,88")
    assert intent8.intent_type == "file_analysis"
    assert intent8.requires_tool is True
    assert intent8.recommended_tool == "file_analyzer"

    # 6. Memory Operations
    intent9 = classify_intent("remember that my creator alias is CyberArjun")
    assert intent9.intent_type == "memory_op"
    assert intent9.requires_tool is True
    assert intent9.recommended_tool == "memory_manager"

    # 7. Complex Pipeline
    intent10 = classify_intent("produce a 3d cartoon movie pipeline with 4 scenes in Telugu")
    assert intent10.intent_type == "complex_task"
    assert intent10.is_complex_plan is True

    print("✅ All intent classification tests passed!")

def test_model_router():
    # Gemini resolution
    provider_g, model_g = model_router.resolve_provider_and_model(
        task_type="conversational",
        user_provider="gemini",
        user_model="gemini-flash-lite-latest"
    )
    assert provider_g is not None
    assert model_g == "gemini-flash-lite-latest"

    # OpenAI resolution
    provider_o, model_o = model_router.resolve_provider_and_model(
        task_type="conversational",
        user_provider="openai",
        user_model="gpt-4o-mini"
    )
    assert provider_o is not None
    assert model_o == "gpt-4o-mini"

    print("✅ All model router tests passed!")

def test_context_engine():
    engine = ConversationContextEngine(max_tokens=200, max_messages=4)
    messages = [
        ChatMessage(role="user", content="message 1 " * 20),
        ChatMessage(role="assistant", content="reply 1 " * 20),
        ChatMessage(role="user", content="message 2 " * 20),
        ChatMessage(role="assistant", content="reply 2 " * 20),
        ChatMessage(role="user", content="latest query"),
    ]
    compacted = engine.compact_context(messages)
    assert len(compacted) <= 4
    assert compacted[-1].content == "latest query"
    print("✅ Context engine sliding window tests passed!")

async def test_tools_execution():
    # 1. Code Assistant
    code_res = await tool_registry.execute_tool(
        "code_assistant",
        {"code": "def hello():\n    return 'world'", "language": "python"}
    )
    assert code_res.success is True
    assert code_res.output["is_valid"] is True

    # 2. File Analyzer (CSV)
    file_res = await tool_registry.execute_tool(
        "file_analyzer",
        {"content": "id,name,role\n1,Alice,Engineer\n2,Bob,Director", "file_type": "csv"}
    )
    assert file_res.success is True
    assert file_res.output["metrics"]["row_count"] == 2

    # 3. Memory Manager
    mem_save = await tool_registry.execute_tool(
        "memory_manager",
        {"action": "remember", "key": "test_pref", "value": "Sci-Fi Cyberpunk", "category": "preference"},
        {"user_id": "test_user_42"}
    )
    assert mem_save.success is True

    print("✅ All tool execution tests passed!")

async def test_full_orchestrator_live():
    # Test "Hi bro" through the complete AI Orchestrator with streaming
    print("\n--- Testing Full AI Orchestrator Stream with 'Hi bro' ---")
    messages = [ChatMessage(role="user", content="Hi bro")]
    events = []
    tokens = []
    
    async for sse_chunk in ai_orchestrator.orchestrate_stream(
        messages=messages,
        user_id="creator_test",
        provider="gemini",
        model="gemini-flash-lite-latest",
        language="english"
    ):
        events.append(sse_chunk)
        if '"type": "token"' in sse_chunk:
            # extract token
            import json
            for line in sse_chunk.splitlines():
                if line.startswith("data: "):
                    d = json.loads(line[6:])
                    if d.get("type") == "token":
                        tokens.append(d.get("token", ""))

    print(f"Total SSE Events Received: {len(events)}")
    print(f"Tokens Streamed: {''.join(tokens).strip()[:160]}")
    assert len(events) >= 3
    assert len(tokens) > 0
    print("✅ Full AI Orchestrator live stream test passed!")

if __name__ == "__main__":
    test_intent_classification()
    test_model_router()
    test_context_engine()
    asyncio.run(test_tools_execution())
    asyncio.run(test_full_orchestrator_live())
    print("\n🎉 ALL PHASE 1 ORCHESTRATOR & LIVE GEMINI TESTS COMPLETED 100% SUCCESSFULLY!")
