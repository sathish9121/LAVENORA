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

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  model?: string;
  attachments?: AttachmentItem[];
  timestamp: string;
  toolStatus?: string;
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

export async function fetchConversations(): Promise<ConversationSummary[]> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/conversations`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return [];
    return await res.json();
  } catch (e) {
    console.error("Error fetching conversations:", e);
    return [];
  }
}

export async function fetchConversation(id: string): Promise<ConversationDetail | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/conversations/${id}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      id: data.id,
      title: data.title,
      created_at: data.created_at,
      updated_at: data.updated_at,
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
  } catch (e) {
    console.error(`Error fetching conversation ${id}:`, e);
    return null;
  }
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
    return await res.json();
  } catch (e) {
    console.error("Error creating conversation:", e);
    return null;
  }
}

export async function renameConversation(id: string, title: string): Promise<boolean> {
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

export async function searchConversations(query: string): Promise<ConversationSummary[]> {
  try {
    if (!query.trim()) return await fetchConversations();
    const res = await fetch(`${API_BASE}/api/v1/conversations/search?q=${encodeURIComponent(query)}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) return [];
    return await res.json();
  } catch (e) {
    console.error("Error searching conversations:", e);
    return [];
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
  const previewUrl = file.type.startsWith("image/") || file.type.startsWith("video/")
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
