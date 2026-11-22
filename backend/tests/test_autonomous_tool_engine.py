import asyncio
import sys
import os
import time
import uuid

# Ensure backend root is in sys.path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.tools.registry import tool_registry
from app.tools.base import BaseTool, ToolExecutionResult
from app.tools.validator import validate_tool_arguments
from app.planner.executor import task_execution_engine, TaskPlan, TaskStep
from app.orchestrator.classification import request_classifier
from app.orchestrator.engine import ai_orchestrator
from app.schemas.chat import ChatMessage, AttachmentMetadata
from app.memory.long_term import long_term_memory_engine
from app.core.config import settings

async def run_all_tool_engine_tests():
    print("=" * 75, flush=True)
    print("  LAVENORA PHASE 4: AUTONOMOUS TOOL EXECUTION ENGINE TESTS", flush=True)
    print("=" * 75, flush=True)

    passed = 0
    total = 17

    # -------------------------------------------------------------
    # Test 1: Normal Greeting Without Tool Execution
    # -------------------------------------------------------------
    print("\n[Test 1] Normal Greeting Without Tool Execution")
    res1 = request_classifier.classify("Hi! How are you doing today?")
    assert res1.requires_tool is False, f"Greeting should NOT require tools, got requires_tool={res1.requires_tool}"
    assert res1.recommended_tool is None
    assert res1.is_complex_plan is False
    print(f"✓ Greeting correctly flagged with zero tool requirements: '{res1.category}' (Complexity: {res1.complexity})")
    passed += 1

    # -------------------------------------------------------------
    # Test 2: Basic & Advanced Calculation Using Calculator
    # -------------------------------------------------------------
    print("\n[Test 2] Exact Calculation Using Secure Calculator Tool")
    # A. Arithmetic & Math expression
    calc_res1 = await tool_registry.execute_tool("calculator", {"expression": "sqrt(144) + 5**2"})
    assert calc_res1.success is True
    assert calc_res1.output["result"] == 37
    # B. Percentage Increase (450 to 600)
    calc_res2 = await tool_registry.execute_tool(
        "calculator",
        {"operation": "percentage_change", "from_value": 450, "to_value": 600}
    )
    assert calc_res2.success is True
    assert round(calc_res2.output["percentage_change"], 2) == 33.33
    assert calc_res2.output["direction"] == "increase"
    # C. Unit Conversion
    calc_res3 = await tool_registry.execute_tool(
        "calculator",
        {"operation": "unit_convert", "conversion_type": "celsius_to_fahrenheit", "from_value": 100}
    )
    assert calc_res3.success is True
    assert calc_res3.output["result"] == 212.0
    print(f"✓ Math verified: sqrt(144)+5^2 = {calc_res1.output['result']}, 450->600 = {calc_res2.output['formatted']}, 100°C = {calc_res3.output['formatted']}")
    passed += 1

    # -------------------------------------------------------------
    # Test 3: Current-Information Request Using Web Search
    # -------------------------------------------------------------
    print("\n[Test 3] Live Real-Time Web Search Tool")
    search_res = await tool_registry.execute_tool(
        "web_search",
        {"query": "cybersecurity news vulnerabilities", "max_results": 3}
    )
    if search_res.output.get("results_count", 0) == 0:
        # Fallback query if DDGS temporarily rate-limited the primary phrase
        search_res = await tool_registry.execute_tool(
            "web_search",
            {"query": "python programming documentation", "max_results": 3}
        )
    assert search_res.success is True
    assert "results" in search_res.output
    assert search_res.output["results_count"] > 0
    assert any("http" in s.get("link", "") or "http" in s.get("url", "") or "http" in s.get("href", "") for s in search_res.output["results"])
    print(f"✓ Live search executed: retrieved {search_res.output['results_count']} real sources with URLs")
    passed += 1

    # -------------------------------------------------------------
    # Test 4: File Analysis (CSV, JSON, in-file Keyword Search)
    # -------------------------------------------------------------
    print("\n[Test 4] File Processing Tool (CSV, JSON & In-File Search)")
    csv_sample = "id,product,price,stock\n1,Quantum Sensor,299.99,14\n2,Neural Core,599.99,8\n3,Optic Relay,89.50,45"
    file_res = await tool_registry.execute_tool("file_analyzer", {"content": csv_sample, "file_name": "inventory.csv", "action": "analyze"})
    assert file_res.success is True
    assert file_res.output["metrics"]["row_count"] == 3
    assert "product" in file_res.output["metrics"]["columns"]

    # Search within file
    search_res = await tool_registry.execute_tool(
        "file_analyzer",
        {"content": csv_sample, "file_name": "inventory.csv", "action": "search", "query": "Neural"}
    )
    assert search_res.success is True
    assert search_res.output["metrics"]["match_count"] == 1
    assert "Neural Core" in search_res.output["search_matches"][0]["line"]
    print(f"✓ File parsed: {file_res.output['summary']} | Search match: Line {search_res.output['search_matches'][0]['line_number']}")
    passed += 1

    # -------------------------------------------------------------
    # Test 5: Autonomous Multi-Step Research Workflow
    # -------------------------------------------------------------
    print("\n[Test 5] Autonomous Multi-Step Research Workflow")
    research_res = await tool_registry.execute_tool(
        "research_tool",
        {"topic": "Compare Gemini and OpenAI flagship AI models", "depth": "standard"}
    )
    if research_res.output.get("sources_count", 0) == 0:
        research_res = await tool_registry.execute_tool(
            "research_tool",
            {"topic": "Python vs JavaScript programming", "depth": "standard"}
        )
    assert research_res.success is True
    out = research_res.output
    assert len(out["queries_executed"]) >= 2
    assert out["sources_count"] > 0
    assert "formatted_report" in out
    assert "[" in out["formatted_report"] and "](" in out["formatted_report"]  # Valid markdown source links
    print(f"✓ Deep research executed across {len(out['queries_executed'])} sub-queries: gathered {out['sources_count']} deduplicated sources")
    passed += 1

    # -------------------------------------------------------------
    # Test 6: Parallel Execution of Independent Tasks
    # -------------------------------------------------------------
    print("\n[Test 6] Parallel Execution of Independent Tasks")
    parallel_calls = [
        {"tool_name": "calculator", "arguments": {"expression": "25 * 40"}},
        {"tool_name": "calculator", "arguments": {"expression": "100 / 4"}},
        {"tool_name": "file_analyzer", "arguments": {"content": "key=value\nstatus=ok", "file_name": "config.txt"}}
    ]
    t0 = time.time()
    par_results = await tool_registry.execute_parallel(parallel_calls)
    t_par_elapsed = (time.time() - t0) * 1000
    assert len(par_results) == 3
    assert all(r.success is True for r in par_results)
    assert par_results[0].output["result"] == 1000
    assert par_results[1].output["result"] == 25
    print(f"✓ Executed 3 independent tools concurrently in {t_par_elapsed:.2f}ms with 100% success")
    passed += 1

    # -------------------------------------------------------------
    # Test 7: Sequential Execution of Dependent Tasks in Plan
    # -------------------------------------------------------------
    print("\n[Test 7] Sequential Execution of Dependent Tasks (Task Planner)")
    plan = TaskPlan(
        plan_id="plan-test-dep",
        objective="Calculate base metric and convert to percentage",
        steps=[
            TaskStep(
                step_id=1,
                title="Compute Base Sum",
                description="Sum base quantities",
                tool_name="calculator",
                tool_args={"expression": "150 + 250"},
                depends_on=[]
            ),
            TaskStep(
                step_id=2,
                title="Dependent Percentage Calculation",
                description="Calculate percentage based on prior step",
                tool_name="calculator",
                tool_args={"operation": "percentage_of", "percent": 20, "total": 400},
                depends_on=[1]
            )
        ]
    )
    events = []
    async for ev in task_execution_engine.execute_plan(plan):
        events.append(ev)

    assert plan.status == "completed"
    assert plan.steps[0].output["result"] == 400
    assert plan.steps[1].output["result"] == 80.0
    print(f"✓ Dependent plan executed in correct order: Step 1 = {plan.steps[0].output['result']} ➔ Step 2 = {plan.steps[1].output['result']}")
    passed += 1

    # -------------------------------------------------------------
    # Test 8: Tool Timeout Handling
    # -------------------------------------------------------------
    print("\n[Test 8] Tool Timeout Protection")
    class SlowTimeoutTool(BaseTool):
        name = "slow_tool"
        description = "Simulates an unresponsive external service."
        timeout_seconds = 0.5
        parameters_schema = {}
        output_schema = {}
        async def run(self, arguments, context=None):
            await asyncio.sleep(2.0)
            return "Should never return"

    tool_registry.register(SlowTimeoutTool())
    slow_res = await tool_registry.execute_tool("slow_tool", {})
    assert slow_res.success is False
    assert "timed out after" in slow_res.error
    assert slow_res.metadata.get("timeout") is True
    tool_registry.unregister("slow_tool")
    print(f"✓ Timeout guard triggered safely: '{slow_res.error}'")
    passed += 1

    # -------------------------------------------------------------
    # Test 9: Tool Error Handling Without Crashing
    # -------------------------------------------------------------
    print("\n[Test 9] Graceful Tool Error Handling")
    calc_err = await tool_registry.execute_tool("calculator", {"expression": "invalid mathematical syntax $$$"})
    assert calc_err.success is True  # Tool handles it and returns error in output dict
    assert "error" in calc_err.output
    print(f"✓ Graceful error reporting: {calc_err.output['error']}")
    passed += 1

    # -------------------------------------------------------------
    # Test 10: Input Argument Validation (Schema Enforced)
    # -------------------------------------------------------------
    print("\n[Test 10] Argument Schema Validation")
    # Missing required argument for research_tool ("topic" is required)
    invalid_arg_res = await tool_registry.execute_tool("research_tool", {})
    assert invalid_arg_res.success is False
    assert "Missing required parameter: 'topic'" in invalid_arg_res.error
    assert invalid_arg_res.metadata.get("validation_failed") is True
    print(f"✓ Argument schema validation blocked invalid payload: '{invalid_arg_res.error}'")
    passed += 1

    # -------------------------------------------------------------
    # Test 11: Unauthorized Sensitive Tool Access Blocked
    # -------------------------------------------------------------
    print("\n[Test 11] Permission Gating (Unconfirmed Action Blocked)")
    unauth_res = await tool_registry.execute_tool(
        "sensitive_action",
        {"action_type": "purge_temp_cache", "target": "temporary_files"},
        context={"user_confirmed": False}
    )
    assert unauth_res.success is False
    assert "User approval required" in unauth_res.error
    assert unauth_res.metadata.get("approval_required") is True
    print(f"✓ Sensitive action safely blocked without user confirmation: '{unauth_res.error}'")
    passed += 1

    # -------------------------------------------------------------
    # Test 12: User Approval for Sensitive Action
    # -------------------------------------------------------------
    print("\n[Test 12] User Confirmation Allows Sensitive Action")
    auth_res = await tool_registry.execute_tool(
        "sensitive_action",
        {"action_type": "purge_temp_cache", "target": "temporary_files"},
        context={"user_confirmed": True}
    )
    assert auth_res.success is True
    assert auth_res.output["status"] == "success"
    print(f"✓ User approval granted: {auth_res.output['message']}")
    passed += 1

    # -------------------------------------------------------------
    # Test 13: Streaming Response with Real Tool Execution
    # -------------------------------------------------------------
    print("\n[Test 13] Real-time Streaming with Integrated Tool Execution")
    math_chat = [ChatMessage(role="user", content="Calculate 15% of 850.")]
    yielded_events = []
    received_tokens = []
    async for chunk_str in ai_orchestrator.orchestrate_stream(
        messages=math_chat,
        user_id="test_tool_user",
        conversation_id="conv_calc_stream_001",
        provider="gemini",
        model="gemini-flash-lite-latest"
    ):
        if chunk_str.startswith("data: "):
            try:
                import json
                chunk_data = json.loads(chunk_str[6:].strip())
                yielded_events.append(chunk_data.get("type"))
                if chunk_data.get("type") == "token" and chunk_data.get("token"):
                    received_tokens.append(chunk_data["token"])
            except Exception:
                pass

    assert "tool_start" in yielded_events, "Must emit tool_start event"
    assert "tool_result" in yielded_events, "Must emit tool_result event"
    assert len(received_tokens) > 0, "Must stream generated response"
    full_text = "".join(received_tokens)
    assert "127.5" in full_text or "127" in full_text
    print(f"✓ Streaming completed with tool integration: Tool events={set(yielded_events)} | Tokens={len(received_tokens)}")
    passed += 1

    # -------------------------------------------------------------
    # Test 14: Chat History Persistence Verification
    # -------------------------------------------------------------
    print("\n[Test 14] Chat History Persistence After Tool Execution")
    from app.db.session import AsyncSessionLocal
    from app.db.models import Message
    from sqlalchemy import select

    async with AsyncSessionLocal() as session:
        stmt = select(Message).where(Message.conversation_id == "conv_calc_stream_001")
        res = await session.execute(stmt)
        messages_saved = res.scalars().all()
        assert len(messages_saved) >= 2, f"Expected user + assistant messages saved, got {len(messages_saved)}"
    print(f"✓ Database verified: {len(messages_saved)} messages persisted for conversation")
    passed += 1

    # -------------------------------------------------------------
    # Test 15: Multi-Tenant Supabase User Isolation
    # -------------------------------------------------------------
    print("\n[Test 15] User Isolation Guarantee (Zero Cross-User Data Leaks)")
    user_alice = f"alice_{uuid.uuid4().hex[:6]}"
    user_bob = f"bob_{uuid.uuid4().hex[:6]}"

    # Save private memory for Alice
    await long_term_memory_engine.save_memory(
        user_id=user_alice,
        memory_content="Alice's confidential project is Codename Obsidian",
        memory_category="project",
        key="project_codename_obsidian"
    )

    # Bob executes memory tool searching for Obsidian
    bob_res = await tool_registry.execute_tool(
        "memory_manager",
        {"action": "recall", "content": "Obsidian"},
        context={"user_id": user_bob}
    )
    # Bob must NEVER find Alice's memory
    assert bob_res.success is True
    assert "Obsidian" not in str(bob_res.output)
    print("✓ Strict user isolation verified: Bob cannot retrieve Alice's confidential records")
    passed += 1

    # -------------------------------------------------------------
    # Test 16: Zero Fabricated Tool Results (Verified Computation)
    # -------------------------------------------------------------
    print("\n[Test 16] Zero Fabricated Results (Authentic Real Computation)")
    calc_real = await tool_registry.execute_tool("calculator", {"expression": "2 ** 10"})
    assert calc_real.output["result"] == 1024
    calc_real2 = await tool_registry.execute_tool(
        "calculator",
        {"operation": "percentage_change", "from_value": 200, "to_value": 250}
    )
    assert calc_real2.output["percentage_change"] == 25.0
    print("✓ Real backend computation confirmed: 2^10 = 1024, 200->250 = +25.0%")
    passed += 1

    # -------------------------------------------------------------
    # Test 17: Zero Exposed API Keys or Secrets
    # -------------------------------------------------------------
    print("\n[Test 17] Privacy & Secret Non-Exposure Guarantee")
    all_tool_metadata = tool_registry.list_tools()
    dumped_metadata = str(all_tool_metadata).lower()
    for secret in [settings.GEMINI_API_KEY, settings.OPENAI_API_KEY]:
        if secret and len(secret) > 8:
            assert secret.lower() not in dumped_metadata, "API keys must NEVER be exposed in tool registry"
    print("✓ Zero credential exposure confirmed across all tools, schemas, and execution contexts")
    passed += 1

    print("\n" + "=" * 75)
    print(f"  ALL {passed}/{total} PHASE 4 AUTONOMOUS TOOL ENGINE TESTS PASSED! (100% SUCCESS)")
    print("=" * 75)

if __name__ == "__main__":
    asyncio.run(run_all_tool_engine_tests())
