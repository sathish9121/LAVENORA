"use client";

import React, { useState, useEffect, useCallback, useRef, Suspense } from "react";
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
} from "lucide-react";
import { LavenoraLogo } from "../brand/LavenoraLogo";
import { useAuth } from "@/contexts/AuthContext";
import {
  fetchConversations,
  searchConversations,
  renameConversation,
  deleteConversation,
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
    { label: "Story Studio", href: "/studio/story", icon: Sparkles },
    { label: "Character Studio", href: "/studio/characters", icon: Users },
    { label: "Scene Director", href: "/studio/director", icon: Compass },
    { label: "Video Studio", href: "/studio/video", icon: Video },
    { label: "Projects & Library", href: "/library", icon: FolderKanban },
    { label: "Settings", href: "/settings", icon: Settings },
  ];

  // Conversation history state
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load conversations
  const loadConversations = useCallback(async () => {
    try {
      setIsLoadingHistory(true);
      const data = await fetchConversations();
      setConversations(data);
    } catch (e) {
      console.error("Failed to load conversations:", e);
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();

    const handleConversationsChanged = () => {
      loadConversations();
    };

    window.addEventListener("lavenora:conversations-changed", handleConversationsChanged);
    return () => {
      window.removeEventListener("lavenora:conversations-changed", handleConversationsChanged);
    };
  }, [loadConversations]);

  // Handle live search
  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(async () => {
      if (!query.trim()) {
        loadConversations();
      } else {
        setIsLoadingHistory(true);
        try {
          const results = await searchConversations(query.trim());
          setConversations(results);
        } catch (e) {
          console.error("Search failed:", e);
        } finally {
          setIsLoadingHistory(false);
        }
      }
    }, 250);
  };

  // Start a new chat
  const handleNewChat = () => {
    if (pathname !== "/") {
      router.push("/");
    } else {
      window.history.pushState(null, "", "/");
    }
    window.dispatchEvent(new CustomEvent("lavenora:new-chat"));
  };

  // Load a conversation
  const handleSelectConversation = (id: string) => {
    if (pathname !== "/") {
      router.push(`/?c=${id}`);
    } else {
      window.history.pushState(null, "", `/?c=${id}`);
      window.dispatchEvent(new CustomEvent("lavenora:load-chat", { detail: { id } }));
    }
  };

  // Rename a conversation
  const handleStartRename = (e: React.MouseEvent, conv: ConversationSummary) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const handleSaveRename = async (e: React.MouseEvent | React.FormEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (!editingTitle.trim()) {
      setEditingId(null);
      return;
    }
    const success = await renameConversation(id, editingTitle.trim());
    if (success) {
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title: editingTitle.trim() } : c))
      );
    }
    setEditingId(null);
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
    setEditingTitle("");
  };

  // Delete a conversation
  const handleConfirmDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const success = await deleteConversation(id);
    if (success) {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (currentConvId === id) {
        handleNewChat();
      }
    }
    setDeletingId(null);
  };

  const displayName =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Creator";

  const displayEmail = user?.email || "Local Creator";

  return (
    <aside className="w-64 h-screen bg-obsidian-card border-r border-obsidian-border flex flex-col justify-between p-3.5 flex-shrink-0 z-30 select-none overflow-hidden">
      {/* Top Header & Navigation */}
      <div className="flex flex-col gap-4 min-h-0 flex-1 overflow-hidden">
        {/* Brand Header */}
        <Link href="/" className="px-1.5 py-1 flex items-center">
          <LavenoraLogo size={32} showText={true} />
        </Link>

        {/* Prominent + New Chat Button */}
        <button
          onClick={handleNewChat}
          className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-gold to-gold-mid text-obsidian-void font-semibold text-sm shadow-lg shadow-gold/15 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>New Chat</span>
        </button>

        {/* Main Navigation Links */}
        <nav className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href && (item.href !== "/" || !currentConvId);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-obsidian-hover text-gold border border-gold/30 shadow-sm shadow-gold/5"
                    : "text-gray-400 hover:text-white hover:bg-obsidian-hover/60"
                }`}
              >
                <Icon
                  size={16}
                  className={isActive ? "text-gold" : "text-gray-400"}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Divider */}
        <div className="h-px bg-obsidian-border/80 my-1" />

        {/* Chat History Section */}
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex items-center justify-between px-2 mb-2 text-[11px] font-semibold text-gray-400 tracking-wider uppercase font-mono">
            <span>Recent Chats</span>
            {isLoadingHistory && <Loader2 size={12} className="animate-spin text-gold" />}
          </div>

          {/* Search History Box */}
          <div className="relative mb-2 px-1">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search history..."
              className="w-full bg-obsidian-hover/70 border border-obsidian-border/80 rounded-lg pl-7 pr-7 py-1.5 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-gold/40 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => handleSearchChange("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Scrollable Conversation List */}
          <div className="flex-1 overflow-y-auto space-y-0.5 pr-1 min-h-0 text-xs custom-scrollbar">
            {conversations.length === 0 ? (
              <div className="text-center py-6 text-[11px] text-gray-500 font-sans">
                {searchQuery ? "No matching chats" : "No recent chats yet"}
              </div>
            ) : (
              conversations.map((conv) => {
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
                          className="px-1.5 py-0.5 bg-rose-600 text-white text-[10px] rounded hover:bg-rose-500"
                        >
                          Yes
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingId(null);
                          }}
                          className="px-1.5 py-0.5 bg-obsidian-hover text-gray-300 text-[10px] rounded hover:bg-obsidian-card"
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
                    className={`group flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
                      isActive
                        ? "bg-obsidian-hover text-gold border border-gold/30 shadow-sm"
                        : "text-gray-300 hover:bg-obsidian-hover/60 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2 overflow-hidden flex-1 mr-1">
                      <MessageSquare
                        size={13}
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
      </div>

      {/* User Profile & Sign Out Footer */}
      <div className="pt-3 border-t border-obsidian-border/80 flex flex-col gap-2 flex-shrink-0">
        <div className="glass-panel rounded-xl p-2.5 flex items-center justify-between border border-obsidian-border">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-obsidian-hover border border-gold/30 flex items-center justify-center text-gold text-xs font-bold flex-shrink-0">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="text-xs font-semibold text-white truncate">
                {displayName}
              </span>
              <span className="text-[10px] text-gray-500 truncate">
                {displayEmail}
              </span>
            </div>
          </div>

          <button
            onClick={() => signOut()}
            title="Sign Out"
            className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-obsidian-hover transition-colors flex-shrink-0"
          >
            <LogOut size={15} />
          </button>
        </div>

        <div className="flex items-center justify-between px-2 text-[10px] text-gray-500">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            AI Orchestrator Active
          </span>
          <span className="font-mono text-gray-600">v1.0.0</span>
        </div>
      </div>
    </aside>
  );
};

export const Sidebar: React.FC = () => {
  return (
    <Suspense
      fallback={
        <aside className="w-64 h-screen bg-obsidian-card border-r border-obsidian-border flex flex-col justify-between p-3.5 flex-shrink-0 z-30 select-none overflow-hidden">
          <div className="flex items-center px-1.5 py-1">
            <LavenoraLogo size={32} showText={true} />
          </div>
        </aside>
      }
    >
      <SidebarContent />
    </Suspense>
  );
};

export default Sidebar;
