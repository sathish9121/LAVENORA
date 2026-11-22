import json
import uuid
import re
import time
from datetime import datetime
from typing import AsyncGenerator, List, Dict, Any, Optional
from sqlalchemy import select, update
from app.schemas.chat import ChatMessage, AttachmentMetadata
from app.orchestrator.intent import classify_intent, TaskIntent
from app.orchestrator.classification import request_classifier, ClassificationResult
from app.orchestrator.response import response_engine
from app.memory.context import ConversationContextEngine
from app.memory.long_term import long_term_memory_engine
from app.models.router import model_router, RoutingDecision
from app.models.fallback import fallback_manager
from app.core.telemetry import performance_telemetry
from app.tools.registry import tool_registry
from app.planner.executor import task_execution_engine
from app.core.safety import sanitize_input
from app.core.logging import ExecutionTimer, log_orchestration_event
from app.db.session import AsyncSessionLocal
from app.db.models import Conversation, Message, Attachment

def generate_conversation_title(prompt: str) -> str:
    """Generates a clean 3-6 word title from the user prompt."""
    clean = re.sub(r"[^\w\s\u0C00-\u0C7F]", "", prompt).strip()
    words = clean.split()
    if not words:
        return "New Conversation"
    title = " ".join(words[:6])
    return title.capitalize()

class AIOrchestrator:
    """
    Central AI Orchestration Engine (The LAVENORA AI Brain).
    Controls request analysis, multimodal attachment ingestion, memory retrieval,
    tool decision & execution, model routing, context optimization, and persistent chat storage.
    """
    def __init__(self):
        self.context_engine = ConversationContextEngine(max_tokens=4000, max_messages=15)

    async def orchestrate_stream(
        self,
        messages: List[ChatMessage],
        user_id: Optional[str] = "default_user",
        conversation_id: Optional[str] = None,
        attachments: Optional[List[AttachmentMetadata]] = None,
        provider: Optional[str] = None,
        model: Optional[str] = None,
        language: Optional[str] = "auto",
        temperature: float = 0.7
    ) -> AsyncGenerator[str, None]:
        with ExecutionTimer("ORCHESTRATE_REQUEST", {"user_id": user_id, "messages": len(messages)}):
            # 1. Extract and validate user prompt
            user_messages = [m for m in messages if m.role == "user"]
            if not user_messages:
                yield response_engine.token_chunk("Please provide a prompt or question.")
                yield response_engine.done_chunk()
                return

            last_user_msg = user_messages[-1]
            raw_prompt = last_user_msg.content

            # Attach multimodal attachments to the latest user message
            if attachments and not last_user_msg.attachments:
                last_user_msg.attachments = attachments

            # 2. Safety Check & Sanitization
            safety = sanitize_input(raw_prompt)
            if not safety.is_safe and safety.risk_score > 0.7:
                yield response_engine.token_chunk("⚠️ Security Alert: Prompt injection pattern detected. Execution stopped for safety.")
                yield response_engine.done_chunk()
                return

            prompt = safety.sanitized_text

            # 3. Intelligent Request Understanding & Intent Classification
            classification = request_classifier.classify(prompt, messages, attachments)
            intent = classify_intent(prompt, messages)

            log_orchestration_event("request_classified", {
                "category": classification.category,
                "complexity": classification.complexity,
                "intent": intent.intent_type,
                "task_type": intent.task_type,
                "tool": intent.recommended_tool or classification.recommended_tool,
                "requires_tool": intent.requires_tool or classification.requires_tool
            })

            # 4. Intelligent Automatic Model Routing (Auto vs Manual)
            routing_decision = model_router.route_request(
                classification=classification,
                user_provider=provider,
                user_model=model
            )

            # Stream routing transparency chunk immediately for compact UI indicator
            yield response_engine.routing_chunk(
                mode=routing_decision.mode,
                provider=routing_decision.provider,
                model=routing_decision.model_id,
                display_name=routing_decision.display_name,
                category=routing_decision.category,
                complexity=routing_decision.complexity,
                reason=routing_decision.reason
            )

            # Stream intent event to frontend
            yield response_engine.intent_chunk(intent)

            # 5. Long-Term Memory Retrieval (Fast Path: Skip for casual greetings & pleasantries)
            memory_block = ""
            if classification.category not in ["casual_conversation"] and user_id:
                recalled_memories = await long_term_memory_engine.search_relevant_memories(user_id, prompt)
                if recalled_memories:
                    memory_block = long_term_memory_engine.format_memories_for_prompt(recalled_memories)
                    yield response_engine.memory_recalled_chunk(
                        len(recalled_memories),
                        [m.get("key") or m.get("memory_category") or "preference" for m in recalled_memories]
                    )

            # 6. Tool Decision & Autonomous Execution System
            tool_observation = ""

            # Synchronize tool requirement from classification if intent didn't flag it
            if classification.requires_tool and not intent.requires_tool:
                intent.requires_tool = True
                intent.recommended_tool = classification.recommended_tool
                intent.tool_arguments = classification.tool_arguments
                if classification.is_complex_plan:
                    intent.is_complex_plan = True

            # Case A: Complex Multi-Step Task Planning & Autonomous Multi-Tool Execution
            if intent.is_complex_plan or classification.is_complex_plan:
                plan = task_execution_engine.decompose_objective(prompt)
                yield response_engine.plan_chunk(
                    plan.plan_id,
                    [s.dict() for s in plan.steps],
                    plan.objective
                )

                async for plan_event in task_execution_engine.execute_plan(plan, {"user_id": user_id}):
                    yield f"data: {json.dumps(plan_event)}\n\n"
                    if plan_event.get("type") == "step_completed" and plan_event.get("output"):
                        out = plan_event.get("output")
                        if isinstance(out, dict) and "formatted_report" in out:
                            tool_observation += f"\n{out['formatted_report']}\n"
                        elif isinstance(out, dict) and "formatted" in out:
                            tool_observation += f"\n[Task Step {plan_event.get('step_id')}: {out['formatted']}]\n"
                        elif isinstance(out, str) and out != "Synthesized context":
                            tool_observation += f"\n[Task Step {plan_event.get('step_id')}: {out}]\n"

                tool_observation += f"\n--- [TASK PLAN SUMMARY] ---\nObjective: {plan.objective}\nPlan Status: {plan.status}\n"

            # Case B: Single Tool Execution (Web Search, Calculator, Research, Memory, Code Assistant, File Analyzer)
            elif intent.requires_tool and intent.recommended_tool:
                tool_name = intent.recommended_tool
                tool_args = intent.tool_arguments or {}

                yield response_engine.tool_start_chunk(tool_name, tool_args)
                tool_result = await tool_registry.execute_tool(tool_name, tool_args, {"user_id": user_id})

                if tool_result.success:
                    yield response_engine.tool_result_chunk(tool_name, True, output=tool_result.output)
                    if tool_name == "calculator":
                        tool_observation += f"\n[Computation Reference: {tool_result.output.get('formatted')}]\n"
                    elif tool_name == "research_tool":
                        tool_observation += (
                            f"\n--- [LIVE DEEP RESEARCH INTELLIGENCE REPORT] ---\n"
                            f"{tool_result.output.get('formatted_report')}\n--- [END RESEARCH REPORT] ---\n"
                        )
                    elif tool_name == "web_search":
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
                "- Answer the user's actual question directly, naturally, and accurately. Be conversational, friendly, and articulate.\n"
                "- Do NOT repeatedly introduce yourself as LAVENORA or recite promotional taglines on every reply.\n"
                "- NEVER output internal classification labels, routing tags, status badges, or debugging logs (e.g. NEVER output 'Auto Mode – Casual Conversation', 'Simple Question', 'Calculation Verified', or model names).\n"
                "- Output ONLY the clean answer to the user, exactly like a modern AI assistant.\n"
                "- For casual messages (e.g., 'Hi', 'How are you?'): respond warmly and concisely in 1 sentence (e.g., 'Hi! How can I help you today?').\n"
                "- For technical & coding questions: explain clearly and provide clean, complete code blocks with syntax highlighting.\n"
                "- For factual & current events: use provided live web search results factually, citing sources with markdown links [Title](URL).\n"
                "- For memory & personal context queries: retrieve and use recalled facts accurately without fabricating details.\n"
                "- When calculations or tool contexts are provided, use the computation directly to answer. Do NOT print '[Computation Reference]' or '[CALCULATOR]' tags.\n"
                "- When images, files, or videos are attached, analyze them thoroughly and refer to their contents directly.\n"
                f"{memory_block}\n"
            )

            # Isolate turns strictly to current conversation session and compact context
            isolated_messages = self.context_engine.isolate_conversation_turns(messages)
            compacted_messages = self.context_engine.compact_context(isolated_messages, system_instruction)

            # Inject tool observations into the latest user message
            if tool_observation:
                last_msg = compacted_messages[-1]
                compacted_messages[-1] = ChatMessage(
                    id=last_msg.id,
                    role=last_msg.role,
                    content=f"{tool_observation}\n\nUser Question: {last_msg.content}",
                    attachments=last_msg.attachments
                )

            # 8. Stream Response to Frontend with Automatic Fallback
            accumulated_tokens = []
            active_provider_name = routing_decision.provider
            active_model_name = routing_decision.model_id
            attempted_models = {active_model_name}
            max_attempts = 3
            current_attempt = 0
            streaming_succeeded = False
            start_stream_time = time.time()
            fallback_occurred = False
            last_error_code = None

            while current_attempt < max_attempts and not streaming_succeeded:
                current_attempt += 1
                try:
                    active_provider = model_router.get_provider(active_provider_name)
                    async for token in active_provider.stream_chat(
                        messages=compacted_messages,
                        model=active_model_name,
                        temperature=temperature,
                        system_prompt=system_instruction
                    ):
                        accumulated_tokens.append(token)
                        yield response_engine.token_chunk(token)

                    streaming_succeeded = True
                except Exception as e:
                    err_type = fallback_manager.classify_error(e)
                    last_error_code = err_type

                    # If tokens were already yielded midway, do not re-stream from scratch
                    if len(accumulated_tokens) > 0:
                        err_msg = f"\n\n⚠️ Streaming interrupted: {str(e)}"
                        accumulated_tokens.append(err_msg)
                        yield response_engine.error_chunk(err_msg)
                        break

                    # Otherwise, attempt automatic fallback
                    fallback_candidate = fallback_manager.select_fallback_model(
                        failed_model_id=active_model_name,
                        attempted_models=attempted_models,
                        required_capabilities=classification.required_capabilities,
                        category=classification.category,
                        complexity=classification.complexity
                    )

                    if fallback_candidate:
                        fallback_occurred = True
                        log_orchestration_event("model_fallback_triggered", {
                            "failed_model": active_model_name,
                            "fallback_model": fallback_candidate.model_id,
                            "error": str(e),
                            "attempt": current_attempt
                        })
                        yield response_engine.fallback_chunk(
                            original_model=active_model_name,
                            fallback_model=fallback_candidate.model_id,
                            reason=f"Primary model unavailable ({err_type}). Auto failover to {fallback_candidate.display_name}."
                        )
                        active_model_name = fallback_candidate.model_id
                        active_provider_name = fallback_candidate.provider
                        attempted_models.add(active_model_name)
                    else:
                        err_msg = f"Model execution failed on {active_model_name}: {str(e)}"
                        accumulated_tokens.append(f"\n\n⚠️ {err_msg}")
                        yield response_engine.error_chunk(err_msg)
                        break

            total_latency = (time.time() - start_stream_time) * 1000
            performance_telemetry.record_metrics(
                mode=routing_decision.mode,
                category=classification.category,
                complexity=classification.complexity,
                provider=active_provider_name,
                model_id=active_model_name,
                classification_ms=0.5,
                model_selection_ms=1.0,
                provider_latency_ms=total_latency,
                total_latency_ms=total_latency,
                fallback_occurred=fallback_occurred,
                error_code=last_error_code
            )

            full_assistant_reply = "".join(accumulated_tokens).strip()

            # 9. Persistent Conversation & Message Storage in Database
            active_conv_id = (
                conversation_id
                if (conversation_id and not conversation_id.startswith("pending-"))
                else str(uuid.uuid4())
            )
            conv_title = "New Chat"

            try:
                async with AsyncSessionLocal() as db_session:
                    # Check or create conversation
                    c_stmt = select(Conversation).where(Conversation.id == active_conv_id)
                    c_res = await db_session.execute(c_stmt)
                    db_conv = c_res.scalars().first()

                    if not db_conv:
                        conv_title = generate_conversation_title(raw_prompt)
                        db_conv = Conversation(
                            id=active_conv_id,
                            user_id=user_id or "default_user",
                            title=conv_title,
                            created_at=datetime.utcnow(),
                            updated_at=datetime.utcnow()
                        )
                        db_session.add(db_conv)
                    else:
                        conv_title = db_conv.title
                        if conv_title == "New Chat" or conv_title == "New Conversation":
                            conv_title = generate_conversation_title(raw_prompt)
                            db_conv.title = conv_title
                        db_conv.updated_at = datetime.utcnow()

                    # Save user message
                    user_msg_id = last_user_msg.id or str(uuid.uuid4())
                    user_db_msg = Message(
                        id=user_msg_id,
                        conversation_id=active_conv_id,
                        user_id=user_id or "default_user",
                        role="user",
                        content=raw_prompt,
                        model=active_model_name,
                        created_at=datetime.utcnow()
                    )
                    db_session.add(user_db_msg)

                    # Save any attachments attached to user message
                    if attachments:
                        for att in attachments:
                            att_db = Attachment(
                                id=att.id or str(uuid.uuid4()),
                                conversation_id=active_conv_id,
                                message_id=user_msg_id,
                                user_id=user_id or "default_user",
                                file_name=att.file_name,
                                file_type=att.file_type,
                                mime_type=att.mime_type,
                                storage_path=att.storage_path or att.url or "",
                                file_size=att.file_size or 0,
                                created_at=datetime.utcnow()
                            )
                            db_session.add(att_db)

                    # Save assistant message
                    if full_assistant_reply:
                        asst_db_msg = Message(
                            id=str(uuid.uuid4()),
                            conversation_id=active_conv_id,
                            user_id=user_id or "default_user",
                            role="assistant",
                            content=full_assistant_reply,
                            model=active_model_name,
                            created_at=datetime.utcnow()
                        )
                        db_session.add(asst_db_msg)

                    await db_session.commit()
            except Exception as dbe:
                # Log non-fatal DB commit warning
                print(f"Warning: Persistent DB storage notice: {dbe}")

            # 10. Emit final completion with conversation metadata
            yield response_engine.done_chunk(
                model=active_model_name,
                metadata={
                    "conversation_id": active_conv_id,
                    "title": conv_title
                }
            )

            # 11. Asynchronous Non-Blocking Memory Extraction
            if raw_prompt and full_assistant_reply:
                try:
                    import asyncio
                    from app.memory.extractor import memory_extractor
                    asyncio.create_task(
                        memory_extractor.extract_and_save_async(
                            user_message=raw_prompt,
                            assistant_message=full_assistant_reply,
                            user_id=user_id or "default_user"
                        )
                    )
                except Exception as ex:
                    print(f"Notice: Background memory extraction: {ex}")

ai_orchestrator = AIOrchestrator()
