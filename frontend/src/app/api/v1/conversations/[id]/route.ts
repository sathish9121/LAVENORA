import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "http://127.0.0.1:8000/api/v1/conversations";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    // Gracefully handle optimistic pending IDs without throwing or querying backend
    if (!id || id.startsWith("pending-")) {
      return NextResponse.json(
        {
          id,
          title: "New Chat",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          messages: [],
        },
        { status: 200 }
      );
    }

    const authHeader = req.headers.get("authorization") || "";
    const headers: Record<string, string> = {};
    if (authHeader) headers["Authorization"] = authHeader;

    const res = await fetch(`${BACKEND_URL}/${id}`, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    if (!res.ok) {
      console.warn(`[Conversations API] Conversation ${id} returned status ${res.status}`);
      const errText = await res.text().catch(() => "");
      return NextResponse.json({ error: errText || "Conversation not found" }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json(data, { status: 200 });
  } catch (error: any) {
    console.error(`[Conversations API] Failed to fetch conversation:`, error.message || error);
    return NextResponse.json({ error: error.message || "Failed to reach conversation backend" }, { status: 502 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!id || id.startsWith("pending-")) {
      return NextResponse.json({ id, title: "New Chat" }, { status: 200 });
    }

    const body = await req.json();
    const authHeader = req.headers.get("authorization") || "";
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (authHeader) headers["Authorization"] = authHeader;

    const res = await fetch(`${BACKEND_URL}/${id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify(body),
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    console.error(`[Conversations API] Failed to rename conversation:`, error.message || error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!id || id.startsWith("pending-")) {
      return NextResponse.json({ status: "success" }, { status: 200 });
    }

    const authHeader = req.headers.get("authorization") || "";
    const headers: Record<string, string> = {};
    if (authHeader) headers["Authorization"] = authHeader;

    const res = await fetch(`${BACKEND_URL}/${id}`, {
      method: "DELETE",
      headers,
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    console.error(`[Conversations API] Failed to delete conversation:`, error.message || error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
