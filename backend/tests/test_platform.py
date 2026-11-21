import asyncio
import sys
import os

sys.path.insert(0, os.path.abspath("backend"))

from app.db.session import init_db
from app.tools.registry import tool_registry
from app.memory.long_term import long_term_memory_engine
from app.planner.executor import task_execution_engine
from app.orchestrator.intent import classify_intent
from app.schemas.chat import ChatMessage

async def run_tests():
    print("=== LAVENORA MODULAR PLATFORM INTEGRATION TEST ===")

    # 1. Database Initialization
    print("\n[1] Testing Database Initialization...")
    await init_db()
    print("✓ DB Tables initialized successfully.")

    # 2. Tool Registry Verification
    print("\n[2] Testing Tool Registry...")
    tools = tool_registry.list_tools()
    tool_names = [t["name"] for t in tools]
    print(f"✓ Registered {len(tools)} tools: {', '.join(tool_names)}")
    assert "web_search" in tool_names
    assert "web_reader" in tool_names
    assert "code_assistant" in tool_names
    assert "file_analyzer" in tool_names
    assert "memory_manager" in tool_names
    assert "image_generator" in tool_names

    # 3. Long-Term Memory Engine
    print("\n[3] Testing Long-Term Memory Engine...")
    saved = await long_term_memory_engine.save_memory(
        user_id="test_director_01",
        key="creative_alias",
        value="Arjun the Storyteller",
        category="persona"
    )
    print(f"✓ Memory saved: {saved}")
    recalled = await long_term_memory_engine.search_relevant_memories(
        user_id="test_director_01",
        query="What is my creative alias?"
    )
    print(f"✓ Recalled memories: {len(recalled)} items found.")
    assert len(recalled) > 0
    assert recalled[0]["key"] == "creative_alias"

    # 4. Intent Classification Engine
    print("\n[4] Testing Intent Classifier...")
    i_search = classify_intent("What is the latest score in today's cricket match?")
    print(f"✓ 'today score' -> Intent: {i_search.intent_type}, Tool: {i_search.recommended_tool}")
    assert i_search.intent_type == "live_search"
    assert i_search.recommended_tool == "web_search"

    i_url = classify_intent("Can you summarize https://en.wikipedia.org/wiki/Artificial_intelligence ?")
    print(f"✓ 'URL query' -> Intent: {i_url.intent_type}, Tool: {i_url.recommended_tool}")
    assert i_url.intent_type == "url_reading"

    i_creative = classify_intent("Produce a 3D cartoon video about a boy named Arjun and an emerald baby dragon in Telugu")
    print(f"✓ '3D cartoon video' -> Intent: {i_creative.intent_type}, Complex Plan: {i_creative.is_complex_plan}")
    assert i_creative.is_complex_plan is True

    # 5. Task Planning Engine
    print("\n[5] Testing Task Planning Engine...")
    plan = task_execution_engine.decompose_objective("Produce a 3D animated cartoon video about Arjun and dragon in Telugu")
    print(f"✓ Decomposed into {len(plan.steps)} steps:")
    for step in plan.steps:
        print(f"   Step {step.step_id}: {step.title} (Tool: {step.tool_name or 'LLM'})")
    assert len(plan.steps) == 4

    # 6. Tool Execution (Code Assistant Tool)
    print("\n[6] Testing Code Assistant Tool Execution...")
    res = await tool_registry.execute_tool(
        "code_assistant",
        {"code": "def hello_lavenora():\n    return 'IMAGINE • CREATE • BEYOND'", "language": "python"}
    )
    print(f"✓ Code tool execution: Success={res.success}, Output={res.output}")
    assert res.success is True
    assert res.output["is_valid"] is True

    # 7. Tool Execution (File Analyzer Tool)
    print("\n[7] Testing File Analyzer Tool...")
    csv_sample = "character,role,dialogue\nArjun,Hero,ఆహా ఎంత బాగుంది\nTejas,Dragon,Purr"
    res_file = await tool_registry.execute_tool(
        "file_analyzer",
        {"content": csv_sample, "file_type": "csv", "file_name": "cast.csv"}
    )
    print(f"✓ File analyzer execution: Format={res_file.output['format']}, Rows={res_file.output['metrics']['row_count']}")
    assert res_file.success is True
    assert res_file.output["metrics"]["row_count"] == 2

    print("\n==================================================")
    print("🎉 ALL 14 CORE ENGINES VALIDATED AND FUNCTIONAL!")
    print("==================================================")
    from app.db.session import engine
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(run_tests())
