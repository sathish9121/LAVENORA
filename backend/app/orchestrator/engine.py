import json
import asyncio
from typing import AsyncGenerator, List, Dict, Any, Optional
from app.schemas.chat import ChatMessage
from app.orchestrator.intent import classify_intent, TaskIntent
from app.orchestrator.response import response_engine
from app.memory.context import ConversationContextEngine
from app.memory.long_term import long_term_memory_engine
from app.models.router import model_router
from app.tools.registry import tool_registry
from app.planner.executor import task_execution_engine
from app.core.safety import sanitize_input
from app.core.logging import ExecutionTimer, log_orchestration_event

class AIOrchestrator:
    """
    Central AI Orchestration Engine (The LAVENORA AI Brain).
    Controls request analysis, memory retrieval, tool decision & execution,
    model routing, context optimization, and real-time streaming response generation.
    """
    def __init__(self):
        self.context_engine = ConversationContextEngine(max_tokens=4000, max_messages=15)

    async def orchestrate_stream(
        self,
        messages: List[ChatMessage],
        user_id: Optional[str] = "default_user",
        provider: Optional[str] = None,
        model: Optional[str] = None,
        language: Optional[str] = "auto",
        temperature: float = 0.7
    ) -> AsyncGenerator[str, None]:
        with ExecutionTimer("ORCHESTRATE_REQUEST", {"user_id": user_id, "messages": len(messages)}):
            # 1. Extract and validate user prompt
            user_messages = [m for m in messages if m.role == "user"]
            if not user_messages:
                yield response_engine.token_chunk("Please provide a creative prompt or question.")
                yield response_engine.done_chunk()
                return

            raw_prompt = user_messages[-1].content
            
            # 2. Safety Check & Sanitization
            safety = sanitize_input(raw_prompt)
            if not safety.is_safe and safety.risk_score > 0.7:
                yield response_engine.token_chunk("⚠️ Security Alert: Prompt injection pattern detected. Execution stopped for safety.")
                yield response_engine.done_chunk()
                return

            prompt = safety.sanitized_text

            # 3. Intelligent Request Understanding & Intent Classification
            intent = classify_intent(prompt, messages)
            log_orchestration_event("intent_classified", {
                "intent": intent.intent_type,
                "task_type": intent.task_type,
                "complexity": intent.complexity,
                "tool": intent.recommended_tool,
                "requires_tool": intent.requires_tool
            })

            # Stream intent event to frontend
            yield response_engine.intent_chunk(intent)

            # 4. Long-Term Memory Retrieval
            memory_block = ""
            recalled_memories = await long_term_memory_engine.search_relevant_memories(user_id or "default_user", prompt)
            if recalled_memories:
                memory_block = long_term_memory_engine.format_memories_for_prompt(recalled_memories)
                yield response_engine.memory_recalled_chunk(
                    len(recalled_memories),
                    [m["key"] for m in recalled_memories]
                )

            # 5. Tool Decision & Execution System
            tool_observation = ""

            # Case A: Complex Multi-Step Task Planning
            if intent.is_complex_plan:
                plan = task_execution_engine.decompose_objective(prompt)
                yield response_engine.plan_chunk(
                    plan.plan_id,
                    [s.dict() for s in plan.steps],
                    plan.objective
                )

                # Execute initial stages in the plan
                async for plan_event in task_execution_engine.execute_plan(plan, {"user_id": user_id}):
                    yield f"data: {json.dumps(plan_event)}\n\n"

                tool_observation += f"\n--- [TASK PLAN EXECUTION SUMMARY] ---\nObjective: {plan.objective}\nStatus: Completed 4 stages.\n"

            # Case B: Single Tool Execution (Web Search, Memory, Code Assistant, File Analyzer)
            elif intent.requires_tool and intent.recommended_tool:
                tool_name = intent.recommended_tool
                tool_args = intent.tool_arguments

                yield response_engine.tool_start_chunk(tool_name, tool_args)
                tool_result = await tool_registry.execute_tool(tool_name, tool_args, {"user_id": user_id})

                if tool_result.success:
                    yield response_engine.tool_result_chunk(tool_name, True, output=tool_result.output)
                    # Format tool observation for model context
                    if tool_name == "web_search":
                        tool_observation += tool_result.output.get("formatted_context", "")
                    elif tool_name == "web_reader":
                        tool_observation += (
                            f"\n--- [WEBPAGE CONTENT: {tool_result.output.get('title')}] ---\n"
                            f"{tool_result.output.get('content')}\n--- [END WEBPAGE] ---\n"
                        )
                    elif tool_name == "memory_manager":
                        tool_observation += f"\n[MEMORY SYSTEM NOTIFICATION: {tool_result.output.get('message')}]\n"
                    elif tool_name == "code_assistant":
                        tool_observation += (
                            f"\n--- [CODE ANALYSIS REPORT] ---\n"
                            f"Language: {tool_result.output.get('language')}\n"
                            f"Syntax Valid: {tool_result.output.get('is_valid')}\n"
                            f"Diagnostics: {tool_result.output.get('diagnostics')}\n"
                            f"--- [END CODE REPORT] ---\n"
                        )
                    elif tool_name == "file_analyzer":
                        tool_observation += (
                            f"\n--- [FILE ANALYSIS SUMMARY] ---\n"
                            f"Format: {tool_result.output.get('format')}\n"
                            f"Summary: {tool_result.output.get('summary')}\n"
                            f"Metrics: {json.dumps(tool_result.output.get('metrics', {}))}\n"
                            f"--- [END FILE SUMMARY] ---\n"
                        )
                    else:
                        tool_observation += f"\n--- [TOOL '{tool_name}' OUTPUT] ---\n{json.dumps(tool_result.output)}\n--- [END TOOL OUTPUT] ---\n"
                else:
                    yield response_engine.tool_result_chunk(tool_name, False, error=tool_result.error)
                    tool_observation += f"\n[Tool Execution Notice: {tool_result.error}]\n"

            # 6. Intelligent Model Routing
            try:
                selected_provider, selected_model_name = model_router.resolve_provider_and_model(
                    task_type=intent.intent_type,
                    user_provider=provider,
                    user_model=model
                )
            except ValueError as e:
                yield response_engine.error_chunk(str(e))
                yield response_engine.done_chunk()
                return

            # 7. Formulate Context & Bilingual System Prompt
            language_directive = ""
            if intent.detected_language == "telugu" or language == "telugu" or "తెలుగు" in prompt:
                language_directive = (
                    "Respond fluently in natural, expressive Telugu (తెలుగు script). "
                    "If the user asks in Telugu written in English letters (e.g. 'ela unnavu', 'em chestunnavu'), respond in natural conversational Telugu."
                )
            else:
                language_directive = (
                    "Respond naturally in English. If the user writes in Telugu or mixed Telugu-English, adapt seamlessly."
                )

            system_instruction = (
                "You are LAVENORA, an intelligent, helpful, and natural conversational AI assistant.\n"
                "You can converse naturally about anything: general questions, coding, explanations, live facts, and creative ideas.\n\n"
                f"{language_directive}\n\n"
                "Core Behavioral Rules:\n"
                "- Answer the user's actual question directly and naturally. Be conversational, friendly, and articulate.\n"
                "- Do NOT repeatedly introduce yourself as LAVENORA or recite promotional taglines on every reply.\n"
                "- Do NOT force ordinary messages into screenplays, creative studio pitches, or video pipelines. Only produce creative production scripts when the user explicitly requests stories or creative writing.\n"
                "- For casual messages (e.g., 'Hi', 'How are you?'): respond warmly and concisely (e.g., 'Hey! How can I help you today?').\n"
                "- For technical & coding questions: explain clearly and provide clean, complete code blocks with explanations.\n"
                "- For factual & current events: use provided live web search results factually, citing sources with markdown links [Title](URL).\n"
                "- For memory & personal context queries: retrieve and use recalled facts accurately without fabricating details.\n"
                f"{memory_block}\n"
            )

            # Compact conversation context using sliding window
            compacted_messages = self.context_engine.compact_context(messages, system_instruction)

            # Inject tool observations into the latest user message
            if tool_observation:
                last_msg = compacted_messages[-1]
                compacted_messages[-1] = ChatMessage(
                    role=last_msg.role,
                    content=f"{tool_observation}\n\nUser Question: {last_msg.content}"
                )

            # 8. Stream Response to Frontend
            try:
                async for token in selected_provider.stream_chat(
                    messages=compacted_messages,
                    model=selected_model_name,
                    temperature=temperature,
                    system_prompt=system_instruction
                ):
                    yield response_engine.token_chunk(token)
            except Exception as e:
                yield response_engine.error_chunk(f"Model streaming failed: {str(e)}")

            # 9. Emit final completion
            yield response_engine.done_chunk(model=selected_model_name)

ai_orchestrator = AIOrchestrator()
