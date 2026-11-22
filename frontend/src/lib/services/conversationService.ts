import { createClient } from "@/lib/supabase/client";

export interface AttachmentItem {
  id?: string;
  file_name: string;
  file_type: "image" | "document" | "video";
  mime_type: string;
  url: string;
  storage_path?: string;
  file_size?: number;
  base64?: string;
  extracted_text?: string;
  previewUrl?: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  last_message?: string;
}

export interface RoutingMetadata {
  mode: string;
  model: string;
  category: string;
  complexity?: string;
  reason?: string;
}

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  model?: string;
  attachments?: AttachmentItem[];
  timestamp: string;
  toolStatus?: string;
  routingInfo?: RoutingMetadata;
  failed?: boolean;
}

export interface ConversationDetail {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages: ChatMessageItem[];
}

const API_BASE = "";

// High-speed in-memory caches for instant UI interactions
const conversationDetailsCache = new Map<string, ConversationDetail>();
let conversationSummariesCache: ConversationSummary[] | null = null;
let lastSummariesFetchTime = 0;
const SUMMARIES_CACHE_TTL = 30000; // 30s cache freshness

export function getCachedSummaries(): ConversationSummary[] | null {
  return conversationSummariesCache;
}

export function getCachedConversation(id: string): ConversationDetail | null {
  return conversationDetailsCache.get(id) || null;
}

export function setCachedConversation(detail: ConversationDetail): void {
  if (!detail.id || detail.id.startsWith("pending-")) return;
  conversationDetailsCache.set(detail.id, detail);
  // Also keep summaries title in sync
  if (conversationSummariesCache) {
    conversationSummariesCache = conversationSummariesCache.filter((c) => !c.id.startsWith("pending-"));
    const existing = conversationSummariesCache.find((c) => c.id === detail.id);
    if (existing) {
      existing.title = detail.title;
      existing.updated_at = detail.updated_at;
    } else {
      conversationSummariesCache.unshift({
        id: detail.id,
        title: detail.title,
        created_at: detail.created_at,
        updated_at: detail.updated_at,
      });
    }
  }
}

export function addOptimisticConversation(summary: ConversationSummary): void {
  if (!conversationSummariesCache) {
    conversationSummariesCache = [];
  }
  conversationSummariesCache = [
    summary,
    ...conversationSummariesCache.filter((c) => c.id !== summary.id && !c.id.startsWith("pending-")),
  ];
  if (!conversationDetailsCache.has(summary.id)) {
    conversationDetailsCache.set(summary.id, {
      id: summary.id,
      title: summary.title,
      created_at: summary.created_at,
      updated_at: summary.updated_at,
      messages: [],
    });
  }
}

export function resolveOptimisticConversation(pendingId: string, realSummary: ConversationSummary): void {
  if (conversationSummariesCache) {
    conversationSummariesCache = conversationSummariesCache.filter(
      (c) => c.id !== pendingId && !c.id.startsWith("pending-")
    );
    if (!conversationSummariesCache.some((c) => c.id === realSummary.id)) {
      conversationSummariesCache.unshift(realSummary);
    }
  }
  conversationDetailsCache.delete(pendingId);
}

export function removeOptimisticConversation(id: string): void {
  if (conversationSummariesCache) {
    conversationSummariesCache = conversationSummariesCache.filter((c) => c.id !== id);
  }
  conversationDetailsCache.delete(id);
}

export function renameOptimisticConversation(id: string, newTitle: string): void {
  if (conversationSummariesCache) {
    conversationSummariesCache = conversationSummariesCache.map((c) =>
      c.id === id ? { ...c, title: newTitle } : c
    );
  }
  const detail = conversationDetailsCache.get(id);
  if (detail) {
    detail.title = newTitle;
    conversationDetailsCache.set(id, detail);
  }
}

export async function fetchConversations(forceRefresh = false): Promise<ConversationSummary[]> {
  const now = Date.now();
  if (
    !forceRefresh &&
    conversationSummariesCache &&
    now - lastSummariesFetchTime < SUMMARIES_CACHE_TTL
  ) {
    return conversationSummariesCache.filter((c) => !c.id.startsWith("pending-"));
  }

  try {
    const res = await fetch(`${API_BASE}/api/v1/conversations`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    if (!res.ok) {
      return (conversationSummariesCache || []).filter((c) => !c.id.startsWith("pending-"));
    }

    const data: ConversationSummary[] = await res.json();
    const cleanList = Array.isArray(data) ? data.filter((c) => c && c.id && !c.id.startsWith("pending-")) : [];
    conversationSummariesCache = cleanList;
    lastSummariesFetchTime = Date.now();
    return cleanList;
  } catch (e) {
    console.error("Error fetching conversations:", e);
    return (conversationSummariesCache || []).filter((c) => !c.id.startsWith("pending-"));
  }
}

export async function fetchConversation(id: string): Promise<ConversationDetail | null> {
  if (!id) return null;
  // If optimistic pending ID, return empty state immediately without backend network call
  if (id.startsWith("pending-")) {
    return {
      id,
      title: "New Chat",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      messages: [],
    };
  }

  // If present in cache, return immediately for instant responsiveness
  const cached = conversationDetailsCache.get(id);

  // Background fetch to ensure fresh data
  const fetchPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/conversations/${id}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) return cached || null;

      const data = await res.json();
      if (!data || !data.id) return cached || null;

      const detail: ConversationDetail = {
        id: data.id,
        title: data.title || "Untitled Conversation",
        created_at: data.created_at || new Date().toISOString(),
        updated_at: data.updated_at || new Date().toISOString(),
        messages: (data.messages || []).map((m: any) => ({
          id: m.id || "msg-" + Date.now(),
          role: m.role,
          content: m.content,
          model: m.model,
          attachments: m.attachments,
          timestamp: m.created_at
            ? new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            : new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        })),
      };

      conversationDetailsCache.set(id, detail);
      return detail;
    } catch (e) {
      console.error(`Error fetching conversation ${id}:`, e);
      return cached || null;
    }
  })();

  // If we had cached data with actual messages, return it immediately; otherwise await network
  if (cached && cached.messages && cached.messages.length > 0) {
    // Kick off background revalidation silently
    fetchPromise.then((fresh) => {
      if (fresh) {
        window.dispatchEvent(
          new CustomEvent("lavenora:conversation-revalidated", { detail: fresh })
        );
      }
    });
    return cached;
  }

  return await fetchPromise;
}

export async function createNewConversation(title?: string): Promise<ConversationSummary | null> {
  try {
    const url = title
      ? `${API_BASE}/api/v1/conversations?title=${encodeURIComponent(title)}`
      : `${API_BASE}/api/v1/conversations`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) return null;
    const created: ConversationSummary = await res.json();
    addOptimisticConversation(created);
    return created;
  } catch (e) {
    console.error("Error creating conversation:", e);
    return null;
  }
}

export async function renameConversation(id: string, title: string): Promise<boolean> {
  // Optimistic update
  renameOptimisticConversation(id, title);

  try {
    const res = await fetch(`${API_BASE}/api/v1/conversations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    return res.ok;
  } catch (e) {
    console.error("Error renaming conversation:", e);
    return false;
  }
}

export async function deleteConversation(id: string): Promise<boolean> {
  // Optimistic removal
  removeOptimisticConversation(id);

  try {
    const res = await fetch(`${API_BASE}/api/v1/conversations/${id}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch (e) {
    console.error("Error deleting conversation:", e);
    return false;
  }
}

let activeSearchController: AbortController | null = null;

export async function searchConversations(query: string): Promise<ConversationSummary[]> {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    return fetchConversations();
  }

  // Instant local filtering from cache
  const localMatches = (conversationSummariesCache || []).filter((c) =>
    c.title.toLowerCase().includes(trimmed)
  );

  if (activeSearchController) {
    activeSearchController.abort();
  }
  const controller = new AbortController();
  activeSearchController = controller;

  try {
    const res = await fetch(
      `${API_BASE}/api/v1/conversations/search?q=${encodeURIComponent(query.trim())}`,
      {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
      }
    );
    if (!res.ok) return localMatches;
    const remoteMatches: ConversationSummary[] = await res.json();
    return remoteMatches.length > 0 ? remoteMatches : localMatches;
  } catch (e: any) {
    if (e.name === "AbortError") return localMatches;
    return localMatches;
  }
}

export async function uploadAttachmentFile(
  file: File,
  conversationId?: string,
  onProgress?: (percent: number) => void
): Promise<AttachmentItem> {
  const formData = new FormData();
  formData.append("file", file);
  if (conversationId) {
    formData.append("conversation_id", conversationId);
  }

  // Create preview for immediate UI feedback
  const previewUrl =
    file.type.startsWith("image/") || file.type.startsWith("video/")
      ? URL.createObjectURL(file)
      : undefined;

  const res = await fetch("/api/v1/attachments/upload", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Upload failed with status ${res.status}`);
  }

  const uploaded = await res.json();
  return {
    ...uploaded,
    previewUrl: previewUrl || uploaded.url,
  };
}
