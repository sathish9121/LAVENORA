"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Send,
  Sparkles,
  User,
  Trash2,
  Copy,
  Check,
  Languages,
  Bot,
} from "lucide-react";
import { LavenoraLogo } from "@/components/brand/LavenoraLogo";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

function ChatContent() {
  const searchParams = useSearchParams();
  const initialPrompt = searchParams.get("prompt");

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Welcome to **LAVENORA**. I am your personal AI Creative Agent & Intelligence Platform.\n\n" +
        "You can speak to me naturally in **English** or **Telugu (తెలుగు)**. Try asking:\n" +
        "- *\"Create a 3D cartoon about a small boy who discovers a magical dragon in Telugu\"*\n" +
        "- *\"Write a movie screenplay with scene breakdowns and camera directions\"*\n" +
        "- *\"Design a consistent hero character with distinct visual style\"*\n\n" +
        "What would you like to imagine or create today?",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [languageMode, setLanguageMode] = useState<"auto" | "telugu" | "english">("auto");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming]);

  // Handle URL preloaded prompt
  useEffect(() => {
    if (initialPrompt && messages.length === 1) {
      sendMessage(initialPrompt);
    }
  }, [initialPrompt]);

  const sendMessage = async (contentToSend?: string) => {
    const text = (contentToSend || input).trim();
    if (!text || isStreaming) return;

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
    };

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setInput("");
    setIsStreaming(true);

    try {
      const response = await fetch("http://127.0.0.1:8000/api/v1/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          language: languageMode,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder("utf-8");

      if (!reader) {
        throw new Error("No readable stream available");
      }

      let accumulated = "";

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
              if (data.done) {
                break;
              }
              if (data.token) {
                accumulated += data.token;
                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantMessageId
                      ? { ...msg, content: accumulated }
                      : msg
                  )
                );
              }
            } catch (e) {
              // ignore parse errors on partial stream chunks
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
                  `⚠️ Connection Notice: Could not reach LAVENORA backend at http://127.0.0.1:8000. Please ensure the backend is running.\n\nError: ${err.message}`,
              }
            : msg
        )
      );
    } finally {
      setIsStreaming(false);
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
      <div className="h-12 border-b border-obsidian-border px-6 flex items-center justify-between bg-obsidian-card/40 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Bot size={16} className="text-gold" />
          <span className="text-xs font-semibold text-gray-200 uppercase tracking-wider font-mono">
            Conversational Agent
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Language Selector */}
          <div className="flex items-center gap-1.5 bg-obsidian-card px-2.5 py-1 rounded-lg border border-obsidian-border text-xs">
            <Languages size={13} className="text-violet-accent" />
            <select
              value={languageMode}
              onChange={(e) => setLanguageMode(e.target.value as any)}
              className="bg-transparent text-gray-300 text-xs focus:outline-none cursor-pointer"
            >
              <option value="auto" className="bg-obsidian-card text-white">Language: Auto</option>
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
                className={`group relative rounded-2xl p-4 text-sm leading-relaxed max-w-[85%] transition-all ${
                  isUser
                    ? "bg-gradient-to-br from-gold/15 to-gold-dark/10 border border-gold/25 text-white"
                    : "glass-panel text-gray-200 border-obsidian-border"
                }`}
              >
                <div className="whitespace-pre-wrap select-text font-sans">
                  {message.content}
                </div>

                <div className="flex items-center justify-between gap-4 mt-2 pt-2 border-t border-obsidian-border/40 text-[10px] text-gray-500">
                  <span>{message.timestamp}</span>
                  {!isUser && message.content && (
                    <button
                      onClick={() => handleCopy(message.id, message.content)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-gold"
                      title="Copy text"
                    >
                      {copiedId === message.id ? (
                        <Check size={13} className="text-emerald-400" />
                      ) : (
                        <Copy size={13} />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isStreaming && (
          <div className="flex items-center gap-2 text-xs text-gold animate-pulse pl-12">
            <Sparkles size={14} />
            <span>LAVENORA is generating creative response...</span>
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
                ? "తెలుగులో మీ ఆలోచన లేదా ప్రశ్నను ఇక్కడ టైప్ చేయండి..."
                : "Ask LAVENORA to write a story, design characters, or plan a video..."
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
          Loading LAVENORA Chat Engine...
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}
