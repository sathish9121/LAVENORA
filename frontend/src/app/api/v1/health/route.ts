import { NextResponse } from "next/server";

export async function GET() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1200);

    const res = await fetch("http://127.0.0.1:8000/api/v1/health", {
      signal: controller.signal,
      cache: "no-store",
    }).catch(() => null);

    clearTimeout(timeoutId);

    if (res && res.ok) {
      const data = await res.json().catch(() => ({}));
      return NextResponse.json({
        status: "online",
        providers: data.providers || { gemini: true },
      });
    }

    return NextResponse.json({ status: "offline", providers: {} }, { status: 200 });
  } catch {
    return NextResponse.json({ status: "offline", providers: {} }, { status: 200 });
  }
}
