import { NextRequest, NextResponse } from "next/server";
import { generateCreativeProduction } from "@/lib/agent/creativeDirector";

const BACKEND_STREAM_URL = process.env.BACKEND_STREAM_URL || "http://127.0.0.1:8000/api/v1/orchestrator/stream";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { messages = [] } = body;

    const userMessages = messages.filter((m: any) => m.role === "user");
    const lastUserPrompt = userMessages.length > 0
      ? userMessages[userMessages.length - 1].content
      : "";

    // 1. Forward directly to FastAPI AI Orchestrator streaming gateway
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout for real AI generation

      const authHeader = req.headers.get("authorization") || "";
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (authHeader) headers["Authorization"] = authHeader;

      const fastApiResponse = await fetch(BACKEND_STREAM_URL, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (fastApiResponse.ok && fastApiResponse.body) {
        return new Response(fastApiResponse.body, {
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          },
        });
      } else {
        const errorText = await fastApiResponse.text().catch(() => "Unknown backend error");
        console.error(`[Chat Stream API] Backend returned HTTP ${fastApiResponse.status}:`, errorText);
      }
    } catch (e: any) {
      console.error("[Chat Stream API] Failed to connect to FastAPI backend:", e.message || e);
    }

    // 2. Only use creative production when the user explicitly requests stories or screenplays.
    // NEVER force ordinary conversational messages (e.g. "hi") into creative production pipelines.
    const promptLower = lastUserPrompt.toLowerCase();
    const isExplicitCreativeRequest =
      promptLower.includes("write a story") ||
      promptLower.includes("create a story") ||
      promptLower.includes("screenplay") ||
      promptLower.includes("cartoon video") ||
      promptLower.includes("3d animated") ||
      promptLower.includes("pixar style") ||
      promptLower.includes("the lost dragon");

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        if (isExplicitCreativeRequest) {
          const { markdownText } = generateCreativeProduction(lastUserPrompt);
          const tokens = markdownText.match(/(\S+\s+|\S+$)/g) || [markdownText];
          for (const token of tokens) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token })}\n\n`));
            await new Promise((resolve) => setTimeout(resolve, 15));
          }
        } else {
          // Transparent, truthful message indicating backend availability
          const errorMsg = "⚠️ Unable to connect to the LAVENORA backend orchestrator (http://127.0.0.1:8000). Please ensure the backend server is running (`run_backend.bat`).";
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token: errorMsg })}\n\n`));
        }

        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: any) {
    console.error("[Chat Stream API] Fatal error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to process chat stream" },
      { status: 500 }
    );
  }
}
