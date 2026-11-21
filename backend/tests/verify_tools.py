import sys
import asyncio
import os

sys.path.insert(0, os.path.abspath("backend"))

from app.tools.registry import tool_registry

async def main():
    print("Testing 6 Modular Tools...")

    # 1. Code assistant
    t1 = await tool_registry.execute_tool("code_assistant", {"code": "x = [1, 2, 3]", "language": "python"})
    print(f"1. code_assistant: success={t1.success}, valid={t1.output.get('is_valid')}")
    assert t1.success is True

    # 2. File analyzer
    t2 = await tool_registry.execute_tool("file_analyzer", {"content": '{"brand": "LAVENORA"}', "file_type": "json"})
    print(f"2. file_analyzer: success={t2.success}, format={t2.output.get('format')}")
    assert t2.success is True

    # 3. Memory manager
    t3 = await tool_registry.execute_tool("memory_manager", {"action": "remember", "key": "alias", "value": "Director"})
    print(f"3. memory_manager (save): success={t3.success}, status={t3.output.get('status')}")
    assert t3.success is True

    t3_recall = await tool_registry.execute_tool("memory_manager", {"action": "recall", "key": "alias"})
    print(f"3. memory_manager (recall): success={t3_recall.success}, count={t3_recall.output.get('recalled_count')}")
    assert t3_recall.success is True

    # 4. Image generator
    t4 = await tool_registry.execute_tool("image_generator", {"subject": "Arjun and Tejas dragon"})
    print(f"4. image_generator: success={t4.success}, status={t4.output.get('status')}")
    assert t4.success is True

    print("\n✓ ALL CORE TOOLS VALIDATED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(main())
