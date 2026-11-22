import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "http://127.0.0.1:8000/api/v1/conversations";

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const headers: Record<string, string> = {};
    if (authHeader) headers["Authorization"] = authHeader;

    const res = await fetch(BACKEND_URL, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    if (!res.ok) {
      console.error(`[Conversations API] Backend GET failed with status: ${res.status}`);
      return NextResponse.json([], { status: 200 });
    }

    const data = await res.json();
    const cleanList = Array.isArray(data) ? data.filter((c: any) => c && c.id && !c.id.startsWith("pending-")) : [];
    return NextResponse.json(cleanList, { status: 200 });
  } catch (error: any) {
    console.error("[Conversations API] Failed to fetch conversations from backend:", error.message || error);
    return NextResponse.json([], { status: 200 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (authHeader) headers["Authorization"] = authHeader;

    const searchParams = req.nextUrl.searchParams.toString();
    const targetUrl = searchParams ? `${BACKEND_URL}?${searchParams}` : BACKEND_URL;

    const res = await fetch(targetUrl, {
      method: "POST",
      headers,
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    console.error("[Conversations API] Failed to create conversation in backend:", error.message || error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
