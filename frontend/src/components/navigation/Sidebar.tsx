"use client";

import React, { useState, useEffect, useCallback, useRef, Suspense, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  MessageSquare,
  Sparkles,
  Users,
  Compass,
  Video,
  FolderKanban,
  Settings,
  Plus,
  Home,
  LogOut,
  Search,
  Trash2,
  Edit2,
  Check,
  X,
  Loader2,
  Mic,
} from "lucide-react";
import { LavenoraLogo } from "../brand/LavenoraLogo";
import { useAuth } from "@/contexts/AuthContext";
import {
  fetchConversations,
  searchConversations,
  renameConversation,
  deleteConversation,
  getCachedSummaries,
  ConversationSummary,
} from "@/lib/services/conversationService";

const SidebarContent: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentConvId = searchParams.get("c");

  const { user, signOut } = useAuth();

  // Navigation Items (Home is primary AI Chat; duplicate AI Chat link removed)
  const navItems = [
    { label: "Home", href: "/", icon: Home },
    { label: "Voice Interview", href: "/voice", icon: Mic },
    { label: "Story Studio", href: "/studio/story", icon: Sparkles },
    { label: "Character Studio", href: "/studio/characters", icon: Users },
    { label: "Scene Director", href: "/studio/director", icon: Compass },
    { label: "Video Studio", href: "/studio/video", icon: Video },
    { label: "Projects & Library", href: "/library", icon: FolderKanban },
    { label: "Settings", href: "/settings", icon: Settings },
  ];

  // Conversation history state - initialized identically on server and client to prevent hydration mismatch
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load conversations
  const loadConversations = useCallback(async (force = false) => {
    try {
      if (!conversations.length) {
        setIsLoadingHistory(true);
      }
      const data = await fetchConversations(force);
      setConversations(data);
    } catch (e) {
      console.error("Failed to load conversations:", e);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [conversations.length]);

  useEffect(() => {
    setIsMounted(true);
    // Populate cache on client mount
    const cached = getCachedSummaries();
    if (cached && cached.length > 0) {
      setConversations(cached);
    }
    loadConversations();

    const handleConversationsChanged = () => {
      loadConversations(true);
    };

    window.addEventListener("lavenora:conversations-changed", handleConversationsChanged);
    return () => {
      window.removeEventListener("lavenora:conversations-changed", handleConversationsChanged);
    };
  }, [loadConversations]);

  // Instant local filtering + debounced remote search
  const filteredConversations = useMemo(() => {
    const valid = conversations.filter((c) => c && c.id && !c.id.startsWith("pending-"));
    const q = searchQuery.trim().toLowerCase();
    if (!q) return valid;
    return valid.filter((c) => c.title.toLowerCase().includes(q));
  }, [conversations, searchQuery]);

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (!query.trim()) {
      return;
    }

    // Background search to also match message contents in database
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const results = await searchConversations(query.trim());
        if (results && results.length > 0) {
          setConversations((prev) => {
            const map = new Map<string, ConversationSummary>();
            results
              .filter((r) => r && r.id && !r.id.startsWith("pending-"))
              .forEach((r) => map.set(r.id, r));
            prev.forEach((p) => {
              if (!map.has(p.id) && !p.id.startsWith("pending-")) map.set(p.id, p);
            });
            return Array.from(map.values());
          });
        }
      } catch (e) {
        console.error("Search failed:", e);
      }
    }, 200);
  };

  // Start a new chat - instant response
  const handleNewChat = () => {
    router.push("/");
    window.dispatchEvent(new CustomEvent("lavenora:new-chat"));
  };

  // Load a conversation - instant transition with router state sync
  const handleSelectConversation = (id: string) => {
    if (!id || id.startsWith("pending-")) return;
    router.push(`/?c=${encodeURIComponent(id)}`);
    window.dispatchEvent(new CustomEvent("lavenora:load-chat", { detail: { id } }));
  };

  // Rename a conversation - instant optimistic update
  const handleStartRename = (e: React.MouseEvent, conv: ConversationSummary) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const handleSaveRename = async (e: React.MouseEvent | React.FormEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    const newTitle = editingTitle.trim();
    if (!newTitle) {
      setEditingId(null);
      return;
    }

    // Optimistic UI update immediately
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title: newTitle } : c))
    );
    setEditingId(null);

    // Save in background
    renameConversation(id, newTitle);
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
    setEditingTitle("");
  };

  // Delete a conversation - instant optimistic update
  const handleConfirmDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeletingId(null);

    // Optimistically remove from state immediately
    setConversations((prev) => prev.filter((c) => c.id !== id));

    if (currentConvId === id) {
      handleNewChat();
    }

    // Delete in background
    deleteConversation(id);
  };

  const displayName = isMounted && user
    ? (user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Creator")
    : "Creator";

  const displayEmail = isMounted && user
    ? (user?.email || "Local Creator")
    : "Local Creator";

  return (
    <aside className="w-64 h-screen max-h-screen bg-obsidian-card border-r border-obsidian-border flex flex-col min-h-0 overflow-hidden p-3 flex-shrink-0 z-30 select-none">
      {/* ========================================================
          1. TOP SECTION (flex-shrink: 0)
          Logo, + New Chat button, and navigation menu
          ======================================================== */}
      <div className="flex-shrink-0 flex flex-col gap-2.5 pb-2">
        {/* Brand Header */}
        <Link href="/" prefetch={true} className="px-1.5 py-0.5 flex items-center">
          <LavenoraLogo size={30} showText={true} />
        </Link>

        {/* Prominent + New Chat Button */}
        <button
          onClick={handleNewChat}
          className="flex items-center justify-center gap-2 py-2 px-3.5 rounded-xl bg-gradient-to-r from-gold to-gold-mid text-obsidian-void font-semibold text-xs shadow-md shadow-gold/15 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
        >
          <Plus size={15} strokeWidth={2.5} />
          <span>New Chat</span>
        </button>

        {/* Main Navigation Links */}
        <nav className="flex flex-col gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href && (item.href !== "/" || !currentConvId);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${isActive
                    ? "bg-obsidian-hover text-gold border border-gold/30 shadow-sm"
                    : "text-gray-400 hover:text-white hover:bg-obsidian-hover/60"
                  }`}
              >
                <Icon
                  size={15}
                  className={isActive ? "text-gold" : "text-gray-400"}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* ========================================================
          2. MIDDLE SECTION (flex-1 min-h-0 flex flex-col overflow-hidden)
          Occupies ALL remaining available vertical space!
          ======================================================== */}
      <div className="flex-1 min-h-0 flex flex-col border-t border-obsidian-border/80 pt-2 pb-1 overflow-hidden">
        {/* Section Header: Title + Loader */}
        <div className="flex-shrink-0 flex items-center justify-between px-1.5 mb-1.5 text-[10px] font-semibold text-gray-400 tracking-wider uppercase font-mono">
          <span>Recent Chats</span>
          {isLoadingHistory && <Loader2 size={11} className="animate-spin text-gold" />}
        </div>

        {/* Search History Box (Fixed at top of Middle section) */}
        <div className="flex-shrink-0 relative mb-1.5 px-0.5">
          <Search
            size={12}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search history..."
            className="w-full bg-obsidian-hover/70 border border-obsidian-border/80 rounded-lg pl-7 pr-6 py-1.5 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-gold/40 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => handleSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 p-0.5"
            >
              <X size={11} />
            </button>
          )}
        </div>

        {/* Conversation List: Scrollable independently, fills all remaining height */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-0.5 pr-1 text-xs custom-scrollbar">
          {filteredConversations.length === 0 ? (
            <div className="text-center py-6 text-[11px] text-gray-500 font-sans">
              {searchQuery ? "No matching chats" : "No recent chats yet"}
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isActive = currentConvId === conv.id;
              const isEditing = editingId === conv.id;
              const isDeleting = deletingId === conv.id;

              if (isEditing) {
                return (
                  <form
                    key={conv.id}
                    onSubmit={(e) => handleSaveRename(e, conv.id)}
                    className="flex items-center gap-1 px-2 py-1.5 bg-obsidian-hover border border-gold/40 rounded-lg"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      className="flex-1 bg-transparent text-xs text-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      onClick={(e) => handleSaveRename(e, conv.id)}
                      className="text-emerald-400 hover:text-emerald-300 p-0.5"
                      title="Save"
                    >
                      <Check size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelRename}
                      className="text-gray-400 hover:text-gray-200 p-0.5"
                      title="Cancel"
                    >
                      <X size={13} />
                    </button>
                  </form>
                );
              }

              if (isDeleting) {
                return (
                  <div
                    key={conv.id}
                    className="flex items-center justify-between px-2 py-1.5 bg-rose-950/40 border border-rose-500/40 rounded-lg text-xs"
                  >
                    <span className="text-[11px] text-rose-300">Delete chat?</span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => handleConfirmDelete(e, conv.id)}
                        className="px-1.5 py-0.5 bg-rose-600 text-white text-[10px] rounded hover:bg-rose-500 cursor-pointer"
                      >
                        Yes
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeletingId(null);
                        }}
                        className="px-1.5 py-0.5 bg-obsidian-hover text-gray-300 text-[10px] rounded hover:bg-obsidian-card cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={conv.id}
                  onClick={() => handleSelectConversation(conv.id)}
                  className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${isActive
                      ? "bg-obsidian-hover text-gold border border-gold/30 shadow-sm"
                      : "text-gray-300 hover:bg-obsidian-hover/60 hover:text-white"
                    }`}
                >
                  <div className="flex items-center gap-2 overflow-hidden flex-1 mr-1">
                    <MessageSquare
                      size={12}
                      className={isActive ? "text-gold flex-shrink-0" : "text-gray-500 group-hover:text-gray-400 flex-shrink-0"}
                    />
                    <span className="truncate text-xs">{conv.title || "Untitled Conversation"}</span>
                  </div>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <button
                      onClick={(e) => handleStartRename(e, conv)}
                      className="p-1 text-gray-400 hover:text-gold rounded hover:bg-obsidian-card transition-colors"
                      title="Rename"
                    >
                      <Edit2 size={11} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingId(conv.id);
                      }}
                      className="p-1 text-gray-400 hover:text-rose-400 rounded hover:bg-obsidian-card transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ========================================================
          3. BOTTOM SECTION (flex-shrink: 0 mt-auto)
          User Profile, email, Sign Out, pinned to bottom
          ======================================================== */}
      <div className="flex-shrink-0 pt-2 border-t border-obsidian-border/80 flex flex-col gap-1.5">
        {/* User Profile Card */}
        <div className="glass-panel rounded-xl p-2 flex items-center justify-between border border-obsidian-border">
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="w-7 h-7 rounded-lg bg-obsidian-hover border border-gold/30 flex items-center justify-center text-gold text-xs font-bold flex-shrink-0">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="text-xs font-semibold text-white truncate leading-tight">
                {displayName}
              </span>
              <span className="text-[10px] text-gray-500 truncate leading-tight">
                {displayEmail}
              </span>
            </div>
          </div>

          <button
            onClick={() => signOut()}
            title="Sign Out"
            className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-obsidian-hover transition-colors flex-shrink-0 cursor-pointer"
          >
            <LogOut size={14} />
          </button>
        </div>

        <div className="flex items-center justify-between px-1 text-[9px] text-gray-500 font-mono">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            AI Orchestrator Active
          </span>
          <span>v1.0.0</span>
        </div>
      </div>
    </aside>
  );
};

export const Sidebar: React.FC = () => {
  return (
    <Suspense
      fallback={
        <aside className="w-64 h-screen max-h-screen bg-obsidian-card border-r border-obsidian-border flex flex-col justify-between p-3 flex-shrink-0 z-30 select-none overflow-hidden">
          <div className="flex items-center px-1.5 py-0.5">
            <LavenoraLogo size={30} showText={true} />
          </div>
        </aside>
      }
    >
      <SidebarContent />
    </Suspense>
  );
};

export default Sidebar;
