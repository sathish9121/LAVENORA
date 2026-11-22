"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Send,
  Square,
  Copy,
  Check,
  Languages,
  Globe,
  Cpu,
  Volume2,
  RotateCcw,
  Sparkles,
  Plus,
  Image as ImageIcon,
  FileText,
  Video as VideoIcon,
  X,
  Loader2,
  Paperclip,
  Download,
  Trash2,
  Mic,
} from "lucide-react";
import Link from "next/link";
import { LavenoraLogo } from "@/components/brand/LavenoraLogo";
import { MarkdownRenderer } from "./MarkdownRenderer";
import {
  fetchConversation,
  uploadAttachmentFile,
  getCachedConversation,
  setCachedConversation,
  addOptimisticConversation,
  resolveOptimisticConversation,
  AttachmentItem,
  ChatMessageItem,
  RoutingMetadata,
} from "@/lib/services/conversationService";

function formatFileSize(bytes?: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface StagedAttachment extends AttachmentItem {
  uploading?: boolean;
  error?: string;
}

export function ChatInterface() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const convIdFromUrl = searchParams.get("c");
  const initialPrompt = searchParams.get("prompt");

  const [activeConversationId, setActiveConversationId] = useState<string | null>(convIdFromUrl);
  const [selectedProvider, setSelectedProvider] = useState<"gemini" | "openai" | "auto">("auto");
  const [selectedModel, setSelectedModel] = useState<string>("auto");
  const [languageMode, setLanguageMode] = useState<"auto" | "telugu" | "english">("auto");

  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoadingConversation, setIsLoadingConversation] = useState(false);
  const [activeToolStatus, setActiveToolStatus] = useState<string | null>(null);
  const [activeRoutingInfo, setActiveRoutingInfo] = useState<RoutingMetadata | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Attachment state
  const [stagedAttachments, setStagedAttachments] = useState<StagedAttachment[]>([]);
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileInputAccept, setFileInputAccept] = useState<string>("*/*");
  const attachmentMenuRef = useRef<HTMLDivElement>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isUserScrolledUpRef = useRef<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const pendingConvIdRef = useRef<string | null>(null);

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

  // Save preferences
  const handleProviderModelChange = (val: string) => {
    if (val === "auto:auto" || val === "auto") {
      setSelectedProvider("auto");
      setSelectedModel("auto");
    } else {
      const [p, m] = val.split(":");
      setSelectedProvider(p as "gemini" | "openai");
      setSelectedModel(m);
    }
    try {
      const stored = localStorage.getItem("lavenora_user_preferences") || "{}";
      const obj = JSON.parse(stored);
      obj.provider = val.startsWith("auto") ? "auto" : val.split(":")[0];
      obj.model = val.startsWith("auto") ? "auto" : val.split(":")[1];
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

  // Close attachment menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        attachmentMenuRef.current &&
        !attachmentMenuRef.current.contains(event.target as Node)
      ) {
        setShowAttachmentMenu(false);
      }
    };
    if (showAttachmentMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showAttachmentMenu]);

  // Load conversation by ID - instant from cache when available
  const loadConversationData = useCallback(async (id: string) => {
    if (!id || id.startsWith("pending-")) return;

    // Abort any ongoing stream from prior conversation
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsStreaming(false);
    setActiveToolStatus(null);

    // 1. Instant cache check (0ms)
    const cached = getCachedConversation(id);
    if (cached && cached.messages && cached.messages.length > 0) {
      setActiveConversationId(cached.id);
      setMessages(cached.messages);
      setIsLoadingConversation(false);
      // Fetch fresh in background silently
      fetchConversation(id);
      return;
    }

    try {
      setIsLoadingConversation(true);
      const detail = await fetchConversation(id);
      if (detail && detail.id === id) {
        setActiveConversationId(detail.id);
        setMessages(detail.messages || []);
      }
    } catch (e) {
      console.error("Failed to load conversation:", e);
    } finally {
      setIsLoadingConversation(false);
    }
  }, []);

  // Sync with URL query parameter `?c=`
  useEffect(() => {
    if (convIdFromUrl) {
      if (convIdFromUrl !== activeConversationId) {
        loadConversationData(convIdFromUrl);
      }
    } else {
      // Switched to new chat (URL has no ?c=)
      if (activeConversationId) {
        setActiveConversationId(null);
        setMessages([]);
        setStagedAttachments([]);
        setInput("");
        setIsStreaming(false);
        setActiveToolStatus(null);
        setActiveRoutingInfo(null);
      }
    }
  }, [convIdFromUrl]);

  // Listen to custom window events from Sidebar (+ New Chat, load chat, revalidate)
  useEffect(() => {
    const handleNewChat = () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      setActiveConversationId(null);
      setMessages([]);
      setStagedAttachments([]);
      setInput("");
      setIsStreaming(false);
      setActiveToolStatus(null);
      setActiveRoutingInfo(null);
    };

    const handleLoadChat = (e: CustomEvent<{ id: string }>) => {
      if (e.detail?.id && !e.detail.id.startsWith("pending-")) {
        loadConversationData(e.detail.id);
      }
    };

    const handleRevalidated = (e: CustomEvent<any>) => {
      if (e.detail?.id && e.detail.id === activeConversationId) {
        if (e.detail.messages && e.detail.messages.length > 0) {
          setMessages(e.detail.messages);
        }
      }
    };

    window.addEventListener("lavenora:new-chat", handleNewChat);
    window.addEventListener("lavenora:load-chat", handleLoadChat as EventListener);
    window.addEventListener("lavenora:conversation-revalidated", handleRevalidated as EventListener);

    return () => {
      window.removeEventListener("lavenora:new-chat", handleNewChat);
      window.removeEventListener("lavenora:load-chat", handleLoadChat as EventListener);
      window.removeEventListener("lavenora:conversation-revalidated", handleRevalidated as EventListener);
    };
  }, [activeConversationId, loadConversationData]);

  // Intelligent chat scrolling: detects user scroll position
  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    // If distance from bottom is > 90px, user has manually scrolled up
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 90;
    isUserScrolledUpRef.current = !isAtBottom;
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth", force = false) => {
    if (!scrollContainerRef.current) return;
    if (force || !isUserScrolledUpRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior,
      });
    }
  }, []);

  useEffect(() => {
    if (!isUserScrolledUpRef.current) {
      scrollToBottom("smooth");
    }
  }, [messages.length, scrollToBottom]);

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

  // Handle URL preloaded prompt
  useEffect(() => {
    if (initialPrompt && messages.length === 0) {
      sendMessage(initialPrompt);
    }
  }, [initialPrompt]);

  // File Upload Handlers - immediate trigger without artificial delay
  const triggerFileInput = (acceptType: string) => {
    setFileInputAccept(acceptType);
    setShowAttachmentMenu(false);
    if (fileInputRef.current) {
      fileInputRef.current.accept = acceptType;
      fileInputRef.current.click();
    }
  };

  const handleFileSelection = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const tempId = `temp-${Date.now()}-${i}`;
      let fileType: "image" | "document" | "video" = "document";
      if (file.type.startsWith("image/")) fileType = "image";
      else if (file.type.startsWith("video/")) fileType = "video";

      const previewUrl =
        fileType === "image" || fileType === "video"
          ? URL.createObjectURL(file)
          : undefined;

      const staged: StagedAttachment = {
        id: tempId,
        file_name: file.name,
        file_type: fileType,
        mime_type: file.type || "application/octet-stream",
        url: previewUrl || "",
        previewUrl,
        file_size: file.size,
        uploading: true,
      };

      setStagedAttachments((prev) => [...prev, staged]);

      try {
        const uploaded = await uploadAttachmentFile(file, activeConversationId || undefined);
        setStagedAttachments((prev) =>
          prev.map((item) =>
            item.id === tempId
              ? {
                  ...uploaded,
                  previewUrl: item.previewUrl || uploaded.url,
                  uploading: false,
                }
              : item
          )
        );
      } catch (err: any) {
        console.error("Upload failed:", err);
        setStagedAttachments((prev) =>
          prev.map((item) =>
            item.id === tempId
              ? {
                  ...item,
                  uploading: false,
                  error: err.message || "Upload failed",
                }
              : item
          )
        );
      }
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeStagedAttachment = (id?: string) => {
    if (!id) return;
    setStagedAttachments((prev) => prev.filter((a) => a.id !== id));
  };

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

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
      setActiveToolStatus(null);
    }
  };

  const sendMessage = async (contentToSend?: string) => {
    const text = (contentToSend !== undefined ? contentToSend : input).trim();
    const currentAttachments = [...stagedAttachments];

    // Must have either text or attachments
    if ((!text && currentAttachments.length === 0) || isStreaming) return;

    // Check if any attachment is still uploading
    if (currentAttachments.some((a) => a.uploading)) {
      alert("Please wait for files to finish uploading.");
      return;
    }

    const userMessage: ChatMessageItem = {
      id: "user-" + Date.now(),
      role: "user",
      content: text,
      attachments: currentAttachments.length > 0 ? currentAttachments : undefined,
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
    setStagedAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    setIsStreaming(true);
    setActiveToolStatus(null);
    isUserScrolledUpRef.current = false;
    setTimeout(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
      }
    }, 40);

    // Optimistically update sidebar & in-memory cache
    if (!activeConversationId) {
      const previewTitle = text.slice(0, 28).trim() || "New Chat";
      const pendingId = "pending-" + Date.now();
      pendingConvIdRef.current = pendingId;
      addOptimisticConversation({
        id: pendingId,
        title: previewTitle,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      window.dispatchEvent(new CustomEvent("lavenora:conversations-changed"));
    }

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
            attachments: m.attachments,
          })),
          conversation_id: activeConversationId || undefined,
          attachments: currentAttachments.length > 0 ? currentAttachments : undefined,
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
      let currentRouting: RoutingMetadata | null = null;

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

              // Routing event for transparency indicator
              if (data.type === "routing") {
                currentRouting = {
                  mode: data.mode,
                  model: data.display_name || data.model,
                  category: data.category,
                  complexity: data.complexity,
                  reason: data.reason,
                };
                setActiveRoutingInfo(currentRouting);
              }

              // Fallback failover event
              if (data.type === "fallback") {
                currentTool = `Failover to ${data.fallback_model}...`;
                setActiveToolStatus(currentTool);
              }

              // Finished event with conversation metadata
              if (data.type === "done" || data.done) {
                if (data.metadata?.conversation_id) {
                  const newConvId = data.metadata.conversation_id;
                  const newTitle = data.metadata.title || "New Chat";
                  setActiveConversationId(newConvId);
                  router.replace(`/?c=${encodeURIComponent(newConvId)}`, { scroll: false });

                  // Resolve optimistic conversation entry in cache
                  if (pendingConvIdRef.current) {
                    resolveOptimisticConversation(pendingConvIdRef.current, {
                      id: newConvId,
                      title: newTitle,
                      created_at: new Date().toISOString(),
                      updated_at: new Date().toISOString(),
                    });
                    pendingConvIdRef.current = null;
                  }

                  // Cache full conversation immediately for instant future retrieval
                  setCachedConversation({
                    id: newConvId,
                    title: newTitle,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                    messages: [
                      ...updatedMessages,
                      {
                        id: assistantMessageId,
                        role: "assistant",
                        content: accumulated,
                        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                        toolStatus: currentTool,
                      },
                    ],
                  });
                  // Notify sidebar to refresh recent chats
                  window.dispatchEvent(new CustomEvent("lavenora:conversations-changed"));
                }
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

              // Step Start event (Task Planner)
              if (data.type === "step_start") {
                currentTool = `Processing task: ${data.title || "Next step"}...`;
                setActiveToolStatus(currentTool);
              }

              // Tool Start event
              if (data.type === "tool_start") {
                if (data.tool === "calculator") {
                  currentTool = "Calculating...";
                } else if (data.tool === "research_tool") {
                  currentTool = "Reviewing sources & conducting research...";
                } else if (data.tool === "web_search") {
                  currentTool = `Searching the web for "${data.args?.query || ""}"...`;
                } else if (data.tool === "file_analyzer") {
                  currentTool = "Analyzing files...";
                } else if (data.tool === "code_assistant") {
                  currentTool = "Inspecting code syntax...";
                } else if (data.tool === "memory_manager") {
                  currentTool = "Updating personal memory...";
                } else if (data.tool === "web_reader") {
                  currentTool = "Reading webpage...";
                } else {
                  currentTool = `Executing ${data.tool}...`;
                }
                setActiveToolStatus(currentTool);
              }

              // Tool Result event
              if (data.type === "tool_result") {
                if (data.tool === "calculator" && data.success) {
                  currentTool = "Calculation verified";
                } else if (data.tool === "research_tool" && data.success) {
                  currentTool = "Research report synthesized";
                } else if (data.tool === "web_search" && data.success) {
                  currentTool = "Retrieved live web sources";
                } else if (data.tool === "file_analyzer" && data.success) {
                  currentTool = "File analysis completed";
                } else if (data.tool === "code_assistant" && data.success) {
                  currentTool = "Code diagnostics verified";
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
                accumulated += data.token || "";
                if (!isUserScrolledUpRef.current && scrollContainerRef.current) {
                  scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
                }
              }

              // Update assistant message
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantMessageId
                    ? {
                        ...msg,
                        content: accumulated,
                        toolStatus: currentTool || msg.toolStatus,
                        routingInfo: currentRouting || msg.routingInfo,
                      }
                    : msg
                )
              );
            } catch (e) {
              // Ignore partial JSON chunks
            }
          }
        }
      }
    } catch (err: any) {
      if (err.name === "AbortError") {
        // User clicked stop
      } else {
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

  const regenerateMessage = (assistantMsgId: string) => {
    if (isStreaming) return;
    const msgIndex = messages.findIndex((m) => m.id === assistantMsgId);
    if (msgIndex < 0) return;

    let precedingUserPrompt = "";
    for (let i = msgIndex - 1; i >= 0; i--) {
      if (messages[i].role === "user") {
        precedingUserPrompt = messages[i].content;
        break;
      }
    }

    if (!precedingUserPrompt) return;

    // Prune messages back to before this assistant response
    const prunedMessages = messages.slice(0, msgIndex);
    setMessages(prunedMessages);
    sendMessage(precedingUserPrompt);
  };

  const suggestionChips = [
    { label: "Explain cybersecurity in simple terms", prompt: "Explain cybersecurity in simple terms." },
    { label: "Write a Python factorial program", prompt: "Write a clean Python program to calculate factorial with an explanation." },
    { label: "What is happening in technology today?", prompt: "What is happening in technology today? Search the live web and summarize." },
    { label: "నమస్కారం! ఎలా ఉన్నారు?", prompt: "నమస్కారం! ఎలా ఉన్నారు?" },
  ];

  return (
    <div className="flex flex-col h-full bg-obsidian-void relative text-gray-100 select-text">
      {/* Hidden file input for handling multiple file types */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelection}
        accept={fileInputAccept}
        multiple
        className="hidden"
      />

      {/* Top Header Bar */}
      <div className="h-12 border-b border-obsidian-border/80 px-4 md:px-8 flex items-center justify-between bg-obsidian-void/90 backdrop-blur-md flex-shrink-0 z-20">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold text-gray-200 tracking-wider font-mono">
            LAVENORA AI
          </span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono flex items-center gap-1">
            <Globe size={10} />
            <span className="hidden sm:inline">Multimodal & Live Web Active</span>
            <span className="sm:hidden">Live</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Voice Interview Practice Link */}
          <Link
            href="/voice"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gold/30 bg-gold/10 hover:bg-gold/20 text-gold text-xs font-mono transition-all"
            title="LAVENORA VOICE – AI Interview Practice"
          >
            <Mic size={12} />
            <span className="hidden sm:inline">Voice Interview</span>
          </Link>

          {/* Model Selector */}
          <div className="flex items-center gap-1.5 bg-obsidian-card/90 px-2.5 py-1 rounded-lg border border-obsidian-border text-xs">
            <Cpu size={12} className="text-gold" />
            <select
              value={`${selectedProvider}:${selectedModel}`}
              onChange={(e) => handleProviderModelChange(e.target.value)}
              className="bg-transparent text-gray-200 text-xs focus:outline-none cursor-pointer"
            >
              <option value="auto:auto" className="bg-obsidian-card text-gold font-medium">
                ✨ Auto (Intelligent Routing)
              </option>
              <option value="gemini:gemini-flash-lite-latest" className="bg-obsidian-card text-white">
                Gemini Flash-Lite (Fast)
              </option>
              <option value="gemini:gemini-2.5-flash" className="bg-obsidian-card text-white">
                Gemini 2.5 Flash
              </option>
              <option value="gemini:gemini-2.5-pro" className="bg-obsidian-card text-white">
                Gemini 2.5 Pro (Deep Reasoning)
              </option>
              <option value="gemini:gemini-3.5-flash-lite" className="bg-obsidian-card text-white">
                Gemini 3.5 Flash-Lite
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
        </div>
      </div>

      {/* Main Conversation Area */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 md:px-8 py-6 custom-scrollbar"
      >
        <div className={`max-w-3xl mx-auto flex flex-col min-h-full ${messages.length === 0 ? "justify-center" : "justify-start"}`}>
          {/* Loading Conversation Indicator */}
          {isLoadingConversation && (
            <div className="flex items-center justify-center py-20 text-xs text-gray-400 font-mono gap-2">
              <Loader2 size={16} className="animate-spin text-gold" />
              <span>Loading conversation...</span>
            </div>
          )}

          {/* Empty Conversation Welcome State */}
          {!isLoadingConversation && messages.length === 0 && (
            <div className="flex-1 flex flex-col items-center justify-center text-center my-auto py-12 px-4">
              <div className="mb-4">
                <LavenoraLogo size={56} showText={false} />
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                How can I help you today?
              </h1>
              <p className="text-xs text-gray-400 mt-1.5 max-w-md leading-relaxed font-sans">
                Ask anything in English or Telugu. Analyze images, documents, and videos with multimodal intelligence.
              </p>

              {/* Minimal Suggestion Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-8 w-full max-w-xl">
                {suggestionChips.map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => sendMessage(chip.prompt)}
                    className="p-3 text-left rounded-xl border border-obsidian-border bg-obsidian-card/50 hover:bg-obsidian-card hover:border-gold/30 text-xs text-gray-300 hover:text-white transition-all cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message List: Strictly Zero Bubbles, Zero Containers, Pure Text Layout */}
          {!isLoadingConversation && messages.length > 0 && (
            <div className="space-y-8 pb-4">
              {messages.map((message) => {
                const isUser = message.role === "user";

                if (isUser) {
                  return (
                    <div key={message.id} className="flex justify-end w-full group">
                      <div className="max-w-2xl text-right">
                        {/* Multimodal Attachments in User Message */}
                        {message.attachments && message.attachments.length > 0 && (
                          <div className="flex flex-wrap justify-end gap-2.5 mb-2.5">
                            {message.attachments.map((att, attIdx) => {
                              if (att.file_type === "image") {
                                return (
                                  <div
                                    key={attIdx}
                                    className="relative rounded-xl overflow-hidden border border-obsidian-border bg-obsidian-card max-w-xs shadow-md"
                                  >
                                    <img
                                      src={att.previewUrl || att.url}
                                      alt={att.file_name}
                                      className="max-h-56 w-auto object-cover rounded-xl"
                                    />
                                    <div className="absolute bottom-0 inset-x-0 bg-black/60 backdrop-blur-sm p-1.5 text-[10px] text-gray-200 truncate text-left">
                                      {att.file_name}
                                    </div>
                                  </div>
                                );
                              }

                              if (att.file_type === "video") {
                                return (
                                  <div
                                    key={attIdx}
                                    className="rounded-xl overflow-hidden border border-obsidian-border bg-black max-w-sm shadow-md"
                                  >
                                    <video
                                      src={att.previewUrl || att.url}
                                      controls
                                      className="max-h-56 w-full rounded-xl"
                                    />
                                    <div className="p-1.5 text-[10px] text-gray-400 truncate text-left font-mono">
                                      🎥 {att.file_name}
                                    </div>
                                  </div>
                                );
                              }

                              // Document Attachment
                              return (
                                <a
                                  key={attIdx}
                                  href={att.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-obsidian-card border border-obsidian-border hover:border-gold/40 text-left transition-colors max-w-xs"
                                >
                                  <div className="w-8 h-8 rounded-lg bg-gold/10 border border-gold/30 flex items-center justify-center text-gold flex-shrink-0">
                                    <FileText size={16} />
                                  </div>
                                  <div className="flex flex-col overflow-hidden">
                                    <span className="text-xs text-gray-200 truncate font-medium">
                                      {att.file_name}
                                    </span>
                                    <span className="text-[10px] text-gray-500 font-mono">
                                      {formatFileSize(att.file_size)} • {att.mime_type.split("/")[1]?.toUpperCase() || "FILE"}
                                    </span>
                                  </div>
                                </a>
                              );
                            })}
                          </div>
                        )}

                        {/* Plain Text User Message: Strictly NO background, NO border, NO bubble */}
                        {message.content && (
                          <div className="text-[15px] text-gray-100 font-normal leading-relaxed whitespace-pre-wrap select-text">
                            {message.content}
                          </div>
                        )}

                        <div className="text-[10px] text-gray-500 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {message.timestamp}
                        </div>
                      </div>
                    </div>
                  );
                }

                // AI Message: Plain Text, Left Aligned, Strictly Zero Bubbles, Zero Cards
                return (
                  <div key={message.id} className="flex justify-start w-full group">
                    <div className="max-w-2xl text-left w-full">
                      {/* Plain Text AI Content with Markdown formatting */}
                      <div className="text-[15px] text-gray-200 leading-relaxed select-text">
                        <MarkdownRenderer content={message.content} />
                      </div>

                      {/* Action Row: Timestamp, Copy, Regenerate, Listen */}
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

                            <button
                              onClick={() => regenerateMessage(message.id)}
                              className="hover:text-gold flex items-center gap-1 transition-colors"
                              title="Regenerate response"
                            >
                              <RotateCcw size={13} />
                              <span>Regenerate</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Streaming Indicator */}
              {isStreaming && (
                <div className="flex items-center gap-2 text-xs text-gold/80 font-mono">
                  <Sparkles size={13} className="animate-spin text-gold" />
                  <span>
                    {activeToolStatus && activeToolStatus.includes("Searching")
                      ? activeToolStatus
                      : "Thinking..."}
                  </span>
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
          {/* Staged Attachments Preview Bar */}
          {stagedAttachments.length > 0 && (
            <div className="flex items-center gap-2 mb-2.5 overflow-x-auto py-1 custom-scrollbar">
              {stagedAttachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-obsidian-card border border-obsidian-border text-xs text-gray-200 relative group flex-shrink-0"
                >
                  {att.file_type === "image" && att.previewUrl ? (
                    <img
                      src={att.previewUrl}
                      alt={att.file_name}
                      className="w-6 h-6 rounded object-cover border border-obsidian-border"
                    />
                  ) : att.file_type === "video" ? (
                    <VideoIcon size={14} className="text-gold" />
                  ) : (
                    <FileText size={14} className="text-gold" />
                  )}

                  <div className="flex flex-col max-w-[130px]">
                    <span className="truncate text-xs font-medium">{att.file_name}</span>
                    <span className="text-[10px] text-gray-400 font-mono">
                      {formatFileSize(att.file_size)}
                    </span>
                  </div>

                  {att.uploading ? (
                    <Loader2 size={13} className="animate-spin text-gold" />
                  ) : att.error ? (
                    <span className="text-rose-400 text-[10px]" title={att.error}>
                      Failed
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => removeStagedAttachment(att.id)}
                      className="p-1 rounded-full text-gray-400 hover:text-rose-400 hover:bg-obsidian-hover transition-colors"
                      title="Remove file"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Input Form with Plus (+) Button */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="relative flex items-end gap-2 bg-obsidian-card border border-obsidian-border focus-within:border-gold/40 rounded-2xl p-2 transition-colors shadow-lg shadow-black/20"
          >
            {/* Plus (+) Attachment Button & Popup Menu */}
            <div className="relative" ref={attachmentMenuRef}>
              <button
                type="button"
                onClick={() => setShowAttachmentMenu(!showAttachmentMenu)}
                className={`p-2 rounded-xl transition-all flex items-center justify-center flex-shrink-0 ${
                  showAttachmentMenu
                    ? "bg-gold text-obsidian-void"
                    : "text-gray-400 hover:text-white hover:bg-obsidian-hover"
                }`}
                title="Attach images, documents, or videos"
              >
                <Plus size={18} strokeWidth={2.2} />
              </button>

              {/* Floating Attachment Menu */}
              {showAttachmentMenu && (
                <div className="absolute bottom-12 left-0 w-52 bg-obsidian-card border border-obsidian-border rounded-xl shadow-xl shadow-black/40 py-1.5 z-50 flex flex-col gap-0.5 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => triggerFileInput("image/jpeg,image/png,image/webp")}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs text-gray-200 hover:text-white hover:bg-obsidian-hover transition-colors text-left"
                  >
                    <ImageIcon size={15} className="text-gold" />
                    <span>Upload Images (JPG, PNG)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      triggerFileInput(
                        ".pdf,.txt,.doc,.docx,.csv,.xlsx,application/pdf,text/plain,text/csv,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                      )
                    }
                    className="flex items-center gap-2.5 px-3 py-2 text-xs text-gray-200 hover:text-white hover:bg-obsidian-hover transition-colors text-left"
                  >
                    <FileText size={15} className="text-blue-400" />
                    <span>Upload Files (PDF, DOCX)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerFileInput("video/mp4,video/quicktime,video/webm")}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs text-gray-200 hover:text-white hover:bg-obsidian-hover transition-colors text-left"
                  >
                    <VideoIcon size={15} className="text-emerald-400" />
                    <span>Upload Videos (MP4, MOV)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Auto-resizing Textarea */}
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
                  ? "ఏదైనా అడగండి లేదా ఫైల్స్ అప్‌లోడ్ చేయండి... (Enter నొక్కి పంపండి)"
                  : "Message LAVENORA or attach files... (Shift+Enter for new line)"
              }
              className="flex-1 bg-transparent border-none text-white text-[14px] placeholder-gray-500 focus:outline-none resize-none px-2 py-1.5 leading-relaxed max-h-44 overflow-y-auto"
            />

            {/* Send or Stop Button */}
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
                disabled={!input.trim() && stagedAttachments.length === 0}
                className={`p-2.5 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${
                  input.trim() || stagedAttachments.length > 0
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
            LAVENORA Orchestrated AI • Vision & Document Processing • Persistent History
          </div>
        </div>
      </div>
    </div>
  );
}
