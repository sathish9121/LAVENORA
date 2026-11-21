"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import {
  Send,
  Square,
  Trash2,
  Copy,
  Check,
  Languages,
  Globe,
  Cpu,
  Volume2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { LavenoraLogo } from "@/components/brand/LavenoraLogo";
import { MarkdownRenderer } from "./MarkdownRenderer";

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  toolStatus?: string;
  failed?: boolean;
}

export function ChatInterface() {
  const searchParams = useSearchParams();
  const initialPrompt = searchParams.get("prompt");

  const [selectedProvider, setSelectedProvider] = useState<"gemini" | "openai">("gemini");
  const [selectedModel, setSelectedModel] = useState<string>("gemini-flash-lite-latest");
  const [languageMode, setLanguageMode] = useState<"auto" | "telugu" | "english">("auto");

  // Load preferences from localStorage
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

  // Save preferences when changed
  const handleProviderModelChange = (val: string) => {
    const [p, m] = val.split(":");
    setSelectedProvider(p as "gemini" | "openai");
    setSelectedModel(m);
    try {
      const stored = localStorage.getItem("lavenora_user_preferences") || "{}";
      const obj = JSON.parse(stored);
      obj.provider = p;
      obj.model = m;
      localStorage.setItem("lavenora_user_preferences", JSON.stringify(obj));
    } catch (e) {}
  };

  const handleLanguageChange = (lang: "auto" | "telugu" | "english") => {
    setLanguageMode(lang);
    try {
      const stored = localStorage.getItem("lavenora_user_preferences") || "{}";
      const obj = JSON.parse(stored);
      obj.language = lang;
      localStorage.setItem("lavenora_user_preferences", JSON.stringify(obj));
    } catch (e) {}
  };

  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeToolStatus, setActiveToolStatus] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming, activeToolStatus]);

  // Handle URL preloaded prompt
  useEffect(() => {
    if (initialPrompt && messages.length === 0) {
      sendMessage(initialPrompt);
    }
  }, [initialPrompt]);

  // Auto-resize textarea
  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [input]);

  const speakTelugu = (text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "te-IN";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const clearChat = () => {
    if (messages.length === 0) return;
    if (confirm("Clear conversation history?")) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      setMessages([]);
      setInput("");
      setIsStreaming(false);
      setActiveToolStatus(null);
    }
  };

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
      setActiveToolStatus(null);
    }
  };

  const sendMessage = async (contentToSend?: string) => {
    const text = (contentToSend || input).trim();
    if (!text || isStreaming) return;

    const userMessage: ChatMessageItem = {
      id: "user-" + Date.now(),
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const assistantMessageId = "assistant-" + Date.now();
    const assistantMessage: ChatMessageItem = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages([...updatedMessages, assistantMessage]);
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    setIsStreaming(true);
    setActiveToolStatus(null);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch("/api/v1/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          language: languageMode,
          provider: selectedProvider,
          model: selectedModel,
        }),
        signal: controller.signal,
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
      let currentTool = "";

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
                currentTool = `Using ${data.tool}...`;
                setActiveToolStatus(currentTool);
              }

              // Memory Recalled event
              if (data.type === "memory_recalled" && data.count > 0) {
                currentTool = `Recalled personal context (${data.keys?.slice(0, 2).join(", ")})`;
                setActiveToolStatus(currentTool);
              }

              // Tool Start event
              if (data.type === "tool_start") {
                if (data.tool === "web_search") {
                  currentTool = `Searching live web for "${data.args?.query || ''}"...`;
                } else if (data.tool === "web_reader") {
                  currentTool = `Reading webpage...`;
                } else if (data.tool === "code_assistant") {
                  currentTool = `Inspecting code syntax...`;
                } else if (data.tool === "file_analyzer") {
                  currentTool = `Analyzing data...`;
                } else if (data.tool === "memory_manager") {
                  currentTool = `Updating personal memory...`;
                } else {
                  currentTool = `Executing ${data.tool}...`;
                }
                setActiveToolStatus(currentTool);
              }

              // Tool Result event
              if (data.type === "tool_result") {
                if (data.tool === "web_search" && data.success) {
                  currentTool = `Retrieved live web sources`;
                } else {
                  currentTool = "";
                }
                setActiveToolStatus(currentTool);
              }

              // Error event
              if (data.type === "error") {
                accumulated += `\n\n⚠️ ${data.error}`;
              }

              // Token event
              if (data.token || data.type === "token") {
                accumulated += (data.token || "");
              }

              // Update assistant message state
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantMessageId
                    ? {
                        ...msg,
                        content: accumulated,
                        toolStatus: currentTool || msg.toolStatus,
                      }
                    : msg
                )
              );
            } catch (e) {
              // Ignore partial JSON parse chunks
            }
          }
        }
      }
    } catch (err: any) {
      if (err.name === "AbortError") {
        // User deliberately clicked stop
      } else {
        // Restore user prompt on failure so they don't lose their message
        setInput(text);
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? {
                  ...msg,
                  content:
                    msg.content ||
                    `⚠️ Connection Notice: Could not complete request (${err.message}). Your prompt has been preserved below. Click Send to retry.`,
                  failed: true,
                }
              : msg
          )
        );
      }
    } finally {
      setIsStreaming(false);
      setActiveToolStatus(null);
      abortControllerRef.current = null;
    }
  };

  const retryLastMessage = () => {
    const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
    if (lastUserMessage) {
      sendMessage(lastUserMessage.content);
    }
  };

  const suggestionChips = [
    { label: "Explain cybersecurity in simple terms", prompt: "Explain cybersecurity in simple terms." },
    { label: "Write a Python factorial program", prompt: "Write a clean Python program to calculate factorial with an explanation." },
    { label: "What is happening in technology today?", prompt: "What is happening in technology today? Search the live web and summarize." },
    { label: "నమస్కారం! ఎలా ఉన్నారు?", prompt: "నమస్కారం! ఎలా ఉన్నారు?" },
  ];

  return (
    <div className="flex flex-col h-full bg-obsidian-void relative text-gray-100 select-text">
      {/* Minimal Top Header Bar */}
      <div className="h-12 border-b border-obsidian-border/80 px-4 md:px-8 flex items-center justify-between bg-obsidian-void/90 backdrop-blur-md flex-shrink-0 z-20">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold text-gray-200 tracking-wider font-mono">
            LAVENORA AI
          </span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono flex items-center gap-1">
            <Globe size={10} />
            <span className="hidden sm:inline">Live Web & Tools Active</span>
            <span className="sm:hidden">Live</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Model Selector */}
          <div className="flex items-center gap-1.5 bg-obsidian-card/90 px-2.5 py-1 rounded-lg border border-obsidian-border text-xs">
            <Cpu size={12} className="text-gold" />
            <select
              value={`${selectedProvider}:${selectedModel}`}
              onChange={(e) => handleProviderModelChange(e.target.value)}
              className="bg-transparent text-gray-200 text-xs focus:outline-none cursor-pointer"
            >
              <option value="gemini:gemini-flash-lite-latest" className="bg-obsidian-card text-white">
                Gemini Flash-Lite (Fast & Verified)
              </option>
              <option value="gemini:gemini-3.5-flash-lite" className="bg-obsidian-card text-white">
                Gemini 3.5 Flash-Lite
              </option>
              <option value="gemini:gemini-3.8-flash" className="bg-obsidian-card text-white">
                Gemini 3.8 Flash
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
          <div className="flex items-center gap-1.5 bg-obsidian-card/90 px-2.5 py-1 rounded-lg border border-obsidian-border text-xs">
            <Languages size={12} className="text-violet-400" />
            <select
              value={languageMode}
              onChange={(e) => handleLanguageChange(e.target.value as any)}
              className="bg-transparent text-gray-200 text-xs focus:outline-none cursor-pointer"
            >
              <option value="auto" className="bg-obsidian-card text-white">Lang: Auto</option>
              <option value="telugu" className="bg-obsidian-card text-white">Telugu (తెలుగు)</option>
              <option value="english" className="bg-obsidian-card text-white">English</option>
            </select>
          </div>

          {messages.length > 0 && (
            <button
              onClick={clearChat}
              title="Clear Conversation"
              className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-obsidian-hover transition-colors"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Main Conversation Area */}
      <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6">
        <div className="max-w-3xl mx-auto flex flex-col justify-end min-h-full">
          {/* Empty Conversation Welcome State */}
          {messages.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center text-center my-auto py-12 px-4">
              <div className="mb-4">
                <LavenoraLogo size={56} showText={false} />
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                How can I help you today?
              </h1>
              <p className="text-xs text-gray-400 mt-1.5 max-w-md leading-relaxed font-sans">
                Ask anything in English or Telugu. Code, explanations, live facts, and conversation.
              </p>

              {/* Minimal Suggestion Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-8 w-full max-w-xl">
                {suggestionChips.map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => sendMessage(chip.prompt)}
                    className="p-3 text-left rounded-xl border border-obsidian-border bg-obsidian-card/50 hover:bg-obsidian-card hover:border-gold/30 text-xs text-gray-300 hover:text-white transition-all"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message List: Zero Bubbles, Zero Containers, Pure Text Layout */}
          {messages.length > 0 && (
            <div className="space-y-8 pb-4">
              {messages.map((message) => {
                const isUser = message.role === "user";

                if (isUser) {
                  return (
                    <div key={message.id} className="flex justify-end w-full group">
                      <div className="max-w-2xl text-right">
                        {/* Plain Text User Message: No background, no border, no shadow, no bubble */}
                        <div className="text-[15px] text-gray-100 font-normal leading-relaxed whitespace-pre-wrap select-text">
                          {message.content}
                        </div>
                        <div className="text-[10px] text-gray-500 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {message.timestamp}
                        </div>
                      </div>
                    </div>
                  );
                }

                // AI Message: Plain Text, Left Aligned, Zero Bubbles, Zero Cards
                return (
                  <div key={message.id} className="flex justify-start w-full group">
                    <div className="max-w-2xl text-left w-full">
                      {/* Tool indicator if tool executed */}
                      {message.toolStatus && (
                        <div className="text-[11px] text-gold font-mono flex items-center gap-1.5 mb-2">
                          <Sparkles size={11} className="text-gold" />
                          <span>{message.toolStatus}</span>
                        </div>
                      )}

                      {/* Plain Text AI Content with Markdown formatting */}
                      <div className="text-[15px] text-gray-200 leading-relaxed select-text">
                        <MarkdownRenderer content={message.content} />
                      </div>

                      {/* Discreet Action Row: Timestamp, Copy, Listen */}
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-gray-500">
                        <span>{message.timestamp}</span>

                        {message.content && (
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            {message.content.includes("తెలుగు") || message.content.includes("నమస్కారం") ? (
                              <button
                                onClick={() => speakTelugu(message.content)}
                                className="hover:text-gold flex items-center gap-1 transition-colors"
                                title="Listen in Telugu"
                              >
                                <Volume2 size={13} />
                                <span>Listen</span>
                              </button>
                            ) : null}

                            <button
                              onClick={() => handleCopy(message.id, message.content)}
                              className="hover:text-gold flex items-center gap-1 transition-colors"
                              title="Copy response"
                            >
                              {copiedId === message.id ? (
                                <>
                                  <Check size={13} className="text-emerald-400" />
                                  <span className="text-emerald-400">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={13} />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            {message.failed && (
                              <button
                                onClick={retryLastMessage}
                                className="hover:text-gold flex items-center gap-1 text-gold transition-colors"
                                title="Retry prompt"
                              >
                                <RotateCcw size={13} />
                                <span>Retry</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Streaming Indicator */}
              {isStreaming && (
                <div className="flex items-center gap-2 text-xs text-gold font-mono animate-pulse">
                  <Sparkles size={13} className="animate-spin" />
                  <span>{activeToolStatus || "Thinking..."}</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Fixed Bottom Input Area */}
      <div className="p-4 border-t border-obsidian-border/60 bg-obsidian-void/95 backdrop-blur-md flex-shrink-0">
        <div className="max-w-3xl mx-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="relative flex items-end gap-2 bg-obsidian-card border border-obsidian-border focus-within:border-gold/40 rounded-2xl p-2 transition-colors shadow-lg shadow-black/20"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={
                languageMode === "telugu"
                  ? "ఏదైనా అడగండి... (Enter నొక్కి పంపండి)"
                  : "Message LAVENORA... (Press Enter to send, Shift+Enter for new line)"
              }
              className="flex-1 bg-transparent border-none text-white text-[14px] placeholder-gray-500 focus:outline-none resize-none px-2.5 py-1.5 leading-relaxed max-h-44 overflow-y-auto"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={stopGeneration}
                className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 active:scale-95 transition-all flex items-center justify-center flex-shrink-0"
                title="Stop generation"
              >
                <Square size={15} fill="currentColor" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className={`p-2.5 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${
                  input.trim()
                    ? "bg-gold text-obsidian-void hover:brightness-110 active:scale-95 shadow-sm shadow-gold/20 cursor-pointer"
                    : "bg-white/5 text-gray-500 cursor-not-allowed"
                }`}
                title="Send message"
              >
                <Send size={15} />
              </button>
            )}
          </form>

          <div className="text-[10px] text-gray-500 text-center mt-2 font-sans">
            LAVENORA is powered by orchestrated intelligence. Verified Google Gemini & OpenAI models.
          </div>
        </div>
      </div>
    </div>
  );
}
