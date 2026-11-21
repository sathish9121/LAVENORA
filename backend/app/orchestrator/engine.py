import json
import asyncio
from typing import AsyncGenerator, List, Dict, Any, Optional
from app.schemas.chat import ChatMessage
from app.orchestrator.intent import classify_intent, TaskIntent
from app.memory.context import ConversationContextEngine
from app.memory.long_term import long_term_memory_engine
from app.models.router import model_router
from app.tools.registry import tool_registry
from app.planner.executor import task_execution_engine
from app.core.safety import sanitize_input
from app.core.logging import ExecutionTimer, log_orchestration_event

class AIOrchestrator:
    """
    Central AI Orchestration Engine for LAVENORA.
    Coordinates memory retrieval, tool execution, model selection,
    task planning, and streaming response generation.
    """
    def __init__(self):
        self.context_engine = ConversationContextEngine(max_tokens=4000, max_messages=12)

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
            # Extract last user prompt
            user_messages = [m for m in messages if m.role == "user"]
            if not user_messages:
                yield f"data: {json.dumps({'type': 'token', 'token': 'Please provide a message or creative prompt.'})}\n\n"
                yield f"data: {json.dumps({'type': 'done'})}\n\n"
                return

            raw_prompt = user_messages[-1].content
            
            # 1. Safety Check & Sanitization
            safety = sanitize_input(raw_prompt)
            if not safety.is_safe and safety.risk_score > 0.7:
                yield f"data: {json.dumps({'type': 'token', 'token': '⚠️ Security Alert: Prompt injection pattern detected. Execution stopped for safety.'})}\n\n"
                yield f"data: {json.dumps({'type': 'done'})}\n\n"
                return

            prompt = safety.sanitized_text

            # 2. Intent Classification
            intent = classify_intent(prompt, messages)
            log_orchestration_event("intent_classified", {"intent": intent.intent_type, "tool": intent.recommended_tool})

            # Emit intent event to client
            yield f"data: {json.dumps({'type': 'intent', 'intent': intent.intent_type, 'tool': intent.recommended_tool})}\n\n"

            # 3. Retrieve Relevant Long-Term Memories
            recalled_memories = await long_term_memory_engine.search_relevant_memories(user_id or "default_user", prompt)
            memory_block = long_term_memory_engine.format_memories_for_prompt(recalled_memories)
            if recalled_memories:
                yield f"data: {json.dumps({'type': 'memory_recalled', 'count': len(recalled_memories), 'keys': [m['key'] for m in recalled_memories]})}\n\n"

            # 4. Handle Complex Task Planning (if applicable)
            tool_observation = ""
            if intent.is_complex_plan:
                plan = task_execution_engine.decompose_objective(prompt)
                yield f"data: {json.dumps({'type': 'plan_created', 'plan_id': plan.plan_id, 'steps': [s.dict() for s in plan.steps]})}\n\n"

                # Execute initial steps in the plan
                async for plan_event in task_execution_engine.execute_plan(plan, {"user_id": user_id}):
                    yield f"data: {json.dumps(plan_event)}\n\n"

                tool_observation += f"\n--- [TASK PLAN EXECUTION SUMMARY] ---\nObjective: {plan.objective}\nStatus: Completed 4 stages.\n"

            # 5. Execute Authorized Single Tool (if applicable and not a complex plan)
            elif intent.requires_tool and intent.recommended_tool:
                tool_name = intent.recommended_tool
                tool_args = intent.tool_arguments

                yield f"data: {json.dumps({'type': 'tool_start', 'tool': tool_name, 'args': tool_args})}\n\n"
                tool_result = await tool_registry.execute_tool(tool_name, tool_args, {"user_id": user_id})

                if tool_result.success:
                    yield f"data: {json.dumps({'type': 'tool_result', 'tool': tool_name, 'success': True, 'output': tool_result.output})}\n\n"
                    # Format tool output for model prompt
                    if tool_name == "web_search":
                        tool_observation += tool_result.output.get("formatted_context", "")
                    elif tool_name == "web_reader":
                        tool_observation += f"\n--- [WEBPAGE CONTENT: {tool_result.output.get('title')}] ---\n{tool_result.output.get('content')}\n--- [END WEBPAGE] ---\n"
                    elif tool_name == "memory_manager":
                        tool_observation += f"\n[MEMORY SYSTEM NOTIFICATION: {tool_result.output.get('message')}]\n"
                    else:
                        tool_observation += f"\n--- [TOOL '{tool_name}' OUTPUT] ---\n{json.dumps(tool_result.output)}\n--- [END TOOL OUTPUT] ---\n"
                else:
                    yield f"data: {json.dumps({'type': 'tool_result', 'tool': tool_name, 'success': False, 'error': tool_result.error})}\n\n"
                    tool_observation += f"\n[Tool Execution Notice: {tool_result.error}]\n"

            # 6. Model Resolution via Model Router
            try:
                selected_provider, selected_model_name = model_router.resolve_provider_and_model(
                    task_type=intent.intent_type,
                    user_provider=provider,
                    user_model=model
                )
            except ValueError as e:
                yield f"data: {json.dumps({'type': 'error', 'error': str(e)})}\n\n"
                yield f"data: {json.dumps({'type': 'done'})}\n\n"
                return

            # 7. Formulate Context & System Prompt
            language_directive = ""
            if language == "telugu" or "తెలుగు" in prompt:
                language_directive = (
                    "Respond primarily in clear, natural, and expressive Telugu (తెలుగు) script. "
                    "Include English phonetic pronunciation or subtitles when writing cinematic dialogues."
                )
            else:
                language_directive = "You are fluent in both English and Telugu. Respond naturally in the user's language."

            system_instruction = (
                "You are LAVENORA — an elite Personal AI Creative Agent & Intelligence Platform. "
                "Tagline: IMAGINE • CREATE • BEYOND.\n\n"
                f"{language_directive}\n"
                "Capabilities: You operate with advanced orchestration, live web intelligence, long-term memory, "
                "screenplay generation, character anchors, and 3D animation video directorship.\n"
                "Guidelines:\n"
                "- When live web search results are provided in context, answer factually and cite sources using markdown links [Title](URL).\n"
                "- When creative productions are requested, organize with scene breakdowns, camera cues, and dialogue.\n"
                "- Be concise, articulate, and respectful.\n"
                f"{memory_block}\n"
            )

            # Compact conversation context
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
                    yield f"data: {json.dumps({'type': 'token', 'token': token})}\n\n"
            except Exception as e:
                yield f"data: {json.dumps({'type': 'error', 'error': f'Model streaming failed: {str(e)}'})}\n\n"

            # Emit final completion
            yield f"data: {json.dumps({'type': 'done', 'model': selected_model_name})}\n\n"

ai_orchestrator = AIOrchestrator()
