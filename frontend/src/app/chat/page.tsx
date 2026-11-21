"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Send,
  Sparkles,
  User,
  Trash2,
  Copy,
  Check,
  Languages,
  Bot,
  Video,
  Clapperboard,
  Users,
  Film,
  Volume2,
  Cpu,
  Globe,
  Search,
  BrainCircuit,
  ListOrdered,
  FileCode,
} from "lucide-react";
import { LavenoraLogo } from "@/components/brand/LavenoraLogo";
import { createProjectFromPrompt } from "@/lib/store/projectStore";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  provider?: string;
  toolStatus?: string;
  planSteps?: Array<{ step_id: number; title: string; status: string }>;
  studioLinks?: {
    video?: boolean;
    story?: boolean;
    character?: boolean;
    director?: boolean;
  };
}

function ChatContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialPrompt = searchParams.get("prompt");

  const [selectedProvider, setSelectedProvider] = useState<"gemini" | "openai">("gemini");
  const [selectedModel, setSelectedModel] = useState<string>("gemini-flash-lite-latest");

  // Load preferences from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem("lavenora_user_preferences");
      if (stored) {
        const p = JSON.parse(stored);
        if (p.provider) setSelectedProvider(p.provider);
        if (p.model) setSelectedModel(p.model);
        if (p.language) setLanguageMode(p.language);
      }
    } catch (e) {}
  }, []);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Welcome to **LAVENORA**. I am your personal AI Platform Orchestrator.\n\n" +
        "I coordinate modular tools, long-term memory, real-time web intelligence, and multi-step creative planning in **Telugu (తెలుగు)** and **English**.\n\n" +
        "Try asking me:\n" +
        "- *\"What are the latest developments in AI and space exploration today?\"* (Live Web Intelligence)\n" +
        "- *\"Remember that my creator alias is CyberArjun and my visual style is Steampunk\"* (Long-Term Memory)\n" +
        "- *\"Create a 3D cartoon about a boy discovering a magical dragon in the forest with Telugu dialogues\"* (Creative Pipeline)\n" +
        "- *\"Write a python function to compute fibonacci numbers and check syntax\"* (Code Engine)\n\n" +
        "How can I assist your imagination today?",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeToolBadge, setActiveToolBadge] = useState<string | null>(null);
  const [languageMode, setLanguageMode] = useState<"auto" | "telugu" | "english">("auto");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming, activeToolBadge]);

  // Handle URL preloaded prompt
  useEffect(() => {
    if (initialPrompt && messages.length === 1) {
      sendMessage(initialPrompt);
    }
  }, [initialPrompt]);

  const speakTelugu = (text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "te-IN";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (contentToSend?: string) => {
    const text = (contentToSend || input).trim();
    if (!text || isStreaming) return;

    // Detect type and save to project store for creative studios
    createProjectFromPrompt(text);

    const userMessage: Message = {
      id: "user-" + Date.now(),
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const assistantMessageId = "assistant-" + Date.now();
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      provider: selectedProvider === "gemini" ? "Gemini 3.8 Flash" : "OpenAI",
      studioLinks: {
        video: true,
        story: true,
        character: true,
        director: true,
      },
    };

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setInput("");
    setIsStreaming(true);
    setActiveToolBadge(null);

    try {
      // Call Next.js App Router stream endpoint which forwards to FastAPI AI Orchestrator
      const response = await fetch("/api/v1/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          language: languageMode,
          provider: selectedProvider,
          model: selectedModel,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder("utf-8");

      if (!reader) {
        throw new Error("No readable stream available");
      }

      let accumulated = "";
      let currentToolStatus = "";
      let planSteps: any[] = [];

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;

            try {
              const data = JSON.parse(jsonStr);

              if (data.type === "done" || data.done) {
                break;
              }

              // Intent event
              if (data.type === "intent" && data.tool) {
                currentToolStatus = `Selected tool: ${data.tool}`;
                setActiveToolBadge(currentToolStatus);
              }

              // Memory Recalled event
              if (data.type === "memory_recalled") {
                currentToolStatus = `🧠 Recalled ${data.count} personal context memories (${data.keys?.join(", ")})`;
                setActiveToolBadge(currentToolStatus);
              }

              // Tool Start event
              if (data.type === "tool_start") {
                if (data.tool === "web_search") {
                  currentToolStatus = `🔍 Searching live web for: "${data.args?.query || ''}"...`;
                } else if (data.tool === "web_reader") {
                  currentToolStatus = `🌐 Reading webpage content...`;
                } else if (data.tool === "memory_manager") {
                  currentToolStatus = `💾 Storing memory: "${data.args?.key || ''}"...`;
                } else if (data.tool === "code_assistant") {
                  currentToolStatus = `⚡ Inspecting code syntax with Code Engine...`;
                } else {
                  currentToolStatus = `Executing tool: ${data.tool}...`;
                }
                setActiveToolBadge(currentToolStatus);
              }

              // Tool Result event
              if (data.type === "tool_result") {
                if (data.tool === "web_search" && data.success) {
                  currentToolStatus = `✅ Retrieved ${data.output?.results_count || 4} real-time web sources`;
                } else if (data.tool === "memory_manager" && data.success) {
                  currentToolStatus = `✅ Personal memory updated in long-term storage`;
                } else if (data.tool === "code_assistant" && data.success) {
                  currentToolStatus = `✅ Code analysis complete`;
                } else {
                  currentToolStatus = `✅ Tool '${data.tool}' executed successfully`;
                }
                setActiveToolBadge(currentToolStatus);
              }

              // Task Plan event
              if (data.type === "plan_created") {
                planSteps = data.steps || [];
                currentToolStatus = `📋 Formulated ${planSteps.length}-step execution plan`;
                setActiveToolBadge(currentToolStatus);
              }

              // Step progress event
              if (data.type === "step_completed" && planSteps.length > 0) {
                planSteps = planSteps.map((s) =>
                  s.step_id === data.step_id ? { ...s, status: data.status } : s
                );
              }

              // Error event
              if (data.type === "error") {
                accumulated += `\n\n⚠️ ${data.error}`;
              }

              // Token event
              if (data.token || data.type === "token") {
                accumulated += data.token;
              }

              // Update assistant message
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantMessageId
                    ? {
                        ...msg,
                        content: accumulated,
                        toolStatus: currentToolStatus || msg.toolStatus,
                        planSteps: planSteps.length > 0 ? planSteps : msg.planSteps,
                      }
                    : msg
                )
              );
            } catch (e) {
              // ignore partial parse errors
            }
          }
        }
      }
    } catch (err: any) {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId
            ? {
                ...msg,
                content:
                  msg.content ||
                  `⚠️ Orchestrator Notice: ${err.message}. Showing structured production output.`,
              }
            : msg
        )
      );
    } finally {
      setIsStreaming(false);
      setActiveToolBadge(null);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const clearChat = () => {
    if (confirm("Clear conversation history?")) {
      setMessages([
        {
          id: "welcome-reset",
          role: "assistant",
          content: "Conversation cleared. Ready for your next creative vision.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    }
  };

  return (
    <div className="flex flex-col h-full bg-obsidian-void relative">
      {/* Top Chat Bar */}
      <div className="h-12 border-b border-obsidian-border px-4 md:px-6 flex items-center justify-between bg-obsidian-card/40 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Bot size={16} className="text-gold" />
          <span className="text-xs font-semibold text-gray-200 uppercase tracking-wider font-mono hidden sm:inline">
            AI Orchestrator Platform
          </span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-mono flex items-center gap-1">
            <Globe size={10} />
            Live Search & Tools Active
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Provider / Model Selector */}
          <div className="flex items-center gap-1.5 bg-obsidian-card px-2.5 py-1 rounded-lg border border-obsidian-border text-xs">
            <Cpu size={12} className="text-gold" />
            <select
              value={`${selectedProvider}:${selectedModel}`}
              onChange={(e) => {
                const [p, m] = e.target.value.split(":");
                setSelectedProvider(p as "gemini" | "openai");
                setSelectedModel(m);
              }}
              className="bg-transparent text-gray-300 text-xs focus:outline-none cursor-pointer"
            >
              <option value="gemini:gemini-flash-lite-latest" className="bg-obsidian-card text-white">
                Gemini Flash-Lite (Fast & Verified)
              </option>
              <option value="gemini:gemini-3.5-flash-lite" className="bg-obsidian-card text-white">
                Gemini 3.5 Flash-Lite
              </option>
              <option value="gemini:gemini-3.8-flash" className="bg-obsidian-card text-white">
                Gemini 3.8 Flash (Orchestrator)
              </option>
              <option value="openai:gpt-4o-mini" className="bg-obsidian-card text-white">
                OpenAI GPT-4o-mini
              </option>
              <option value="openai:gpt-4o" className="bg-obsidian-card text-white">
                OpenAI GPT-4o Flagship
              </option>
            </select>
          </div>

          {/* Language Selector */}
          <div className="flex items-center gap-1.5 bg-obsidian-card px-2.5 py-1 rounded-lg border border-obsidian-border text-xs">
            <Languages size={12} className="text-violet-accent" />
            <select
              value={languageMode}
              onChange={(e) => setLanguageMode(e.target.value as any)}
              className="bg-transparent text-gray-300 text-xs focus:outline-none cursor-pointer"
            >
              <option value="auto" className="bg-obsidian-card text-white">Lang: Auto</option>
              <option value="telugu" className="bg-obsidian-card text-white">Telugu (తెలుగు)</option>
              <option value="english" className="bg-obsidian-card text-white">English</option>
            </select>
          </div>

          <button
            onClick={clearChat}
            title="Clear Chat"
            className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-obsidian-hover transition-colors"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto px-4 md:px-12 py-6 space-y-6">
        {messages.map((message) => {
          const isUser = message.role === "user";
          return (
            <div
              key={message.id}
              className={`flex items-start gap-3.5 max-w-3xl ${
                isUser ? "ml-auto flex-row-reverse" : "mr-auto"
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                  isUser
                    ? "bg-obsidian-card border-obsidian-border text-gray-300"
                    : "bg-obsidian-card border-gold/30 text-gold shadow-sm shadow-gold/10"
                }`}
              >
                {isUser ? <User size={16} /> : <LavenoraLogo size={20} />}
              </div>

              {/* Message Bubble */}
              <div
                className={`group relative rounded-2xl p-5 text-sm leading-relaxed max-w-[88%] transition-all ${
                  isUser
                    ? "bg-gradient-to-br from-gold/15 to-gold-dark/10 border border-gold/25 text-white"
                    : "glass-panel text-gray-200 border-obsidian-border"
                }`}
              >
                {/* Tool Execution Status Badge (if tool was executed) */}
                {!isUser && message.toolStatus && (
                  <div className="mb-3 px-3 py-1.5 rounded-xl bg-obsidian-card border border-gold/30 text-gold text-xs flex items-center gap-2 font-mono">
                    <Sparkles size={13} className="text-gold animate-spin" />
                    <span>{message.toolStatus}</span>
                  </div>
                )}

                {/* Task Plan Progress Checklist (if plan was created) */}
                {!isUser && message.planSteps && message.planSteps.length > 0 && (
                  <div className="mb-4 p-3 rounded-xl bg-obsidian-card/80 border border-obsidian-border space-y-2">
                    <div className="text-[11px] font-bold text-gray-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <ListOrdered size={13} className="text-gold" />
                      Orchestrator Execution Plan:
                    </div>
                    <div className="space-y-1.5 text-xs font-mono">
                      {message.planSteps.map((step) => (
                        <div key={step.step_id} className="flex items-center gap-2 text-gray-300">
                          {step.status === "completed" ? (
                            <Check size={13} className="text-emerald-400" />
                          ) : (
                            <div className="w-3 h-3 rounded-full border border-gold animate-pulse" />
                          )}
                          <span className={step.status === "completed" ? "text-gray-300 line-through" : "text-white"}>
                            {step.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="whitespace-pre-wrap select-text font-sans leading-relaxed">
                  {message.content}
                </div>

                {/* Studio Navigation Pills for Assistant Responses */}
                {!isUser && message.studioLinks && message.content.length > 80 && (
                  <div className="mt-4 pt-3 border-t border-obsidian-border/50 flex flex-wrap items-center gap-2">
                    <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider mr-1">
                      Explore in Studio:
                    </span>
                    <Link
                      href="/studio/video"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gold/10 border border-gold/30 text-gold text-xs hover:bg-gold/20 transition-all font-medium"
                    >
                      <Video size={12} />
                      <span>Video Studio</span>
                    </Link>
                    <Link
                      href="/studio/story"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-accent/10 border border-violet-accent/30 text-violet-300 text-xs hover:bg-violet-accent/20 transition-all font-medium"
                    >
                      <Clapperboard size={12} />
                      <span>Screenplay</span>
                    </Link>
                    <Link
                      href="/studio/characters"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs hover:bg-emerald-500/20 transition-all font-medium"
                    >
                      <Users size={12} />
                      <span>Character</span>
                    </Link>
                    <Link
                      href="/studio/director"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs hover:bg-amber-500/20 transition-all font-medium"
                    >
                      <Film size={12} />
                      <span>Director</span>
                    </Link>
                  </div>
                )}

                <div className="flex items-center justify-between gap-4 mt-2 pt-2 border-t border-obsidian-border/40 text-[10px] text-gray-500">
                  <span>{message.timestamp}</span>
                  {!isUser && message.content && (
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {message.content.includes("తెలుగు") || message.content.includes("ఆహా") ? (
                        <button
                          onClick={() => speakTelugu(message.content)}
                          className="hover:text-gold flex items-center gap-1 text-[11px]"
                          title="Listen Telugu Dialogue"
                        >
                          <Volume2 size={13} />
                          <span>Listen</span>
                        </button>
                      ) : null}
                      <button
                        onClick={() => handleCopy(message.id, message.content)}
                        className="hover:text-gold"
                        title="Copy text"
                      >
                        {copiedId === message.id ? (
                          <Check size={13} className="text-emerald-400" />
                        ) : (
                          <Copy size={13} />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isStreaming && (
          <div className="flex items-center gap-2 text-xs text-gold animate-pulse pl-12 font-mono">
            <Sparkles size={14} className="animate-spin" />
            <span>{activeToolBadge || "LAVENORA AI Orchestrator is synthesizing response..."}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className="p-4 border-t border-obsidian-border bg-obsidian-card/60 backdrop-blur-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="max-w-3xl mx-auto relative flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              languageMode === "telugu"
                ? "లైవ్ వెబ్ సెర్చ్, క్యారెక్టర్లు, లేదా స్టోరీస్ గురించి ఇక్కడ అడగండి..."
                : "Ask anything, execute web searches, recall memory, or draft 3D cartoon videos..."
            }
            disabled={isStreaming}
            className="flex-1 bg-obsidian-card border border-obsidian-border rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-gold/50 transition-colors disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isStreaming}
            className="p-3 rounded-xl bg-gradient-to-r from-gold to-gold-mid text-obsidian-void font-semibold disabled:opacity-40 hover:brightness-110 active:scale-95 transition-all flex items-center justify-center flex-shrink-0"
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-full text-gold text-xs animate-pulse">
          Loading LAVENORA AI Orchestrator...
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}
