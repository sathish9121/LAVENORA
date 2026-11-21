import { NextRequest, NextResponse } from "next/server";
import { generateCreativeProduction } from "@/lib/agent/creativeDirector";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { messages = [], language = "auto" } = body;

    const userMessages = messages.filter((m: any) => m.role === "user");
    const lastUserPrompt = userMessages.length > 0
      ? userMessages[userMessages.length - 1].content
      : "Create a 3D animated video in Telugu";

    // 1. Forward to FastAPI AI Orchestrator streaming gateway
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout for real AI generation

      const authHeader = req.headers.get("authorization") || "";
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (authHeader) headers["Authorization"] = authHeader;

      const fastApiResponse = await fetch("http://127.0.0.1:8000/api/v1/orchestrator/stream", {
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
      }
    } catch (e) {
      // If backend is unreachable, gracefully fall back to local creative production
    }

    // 2. Fallback: Stream directly using the rich Creative Intelligence Engine
    const { markdownText } = generateCreativeProduction(lastUserPrompt);

    // Create an SSE stream
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        // Break markdown into words/tokens to simulate realistic streaming
        const tokens = markdownText.match(/(\S+\s+|\S+$)/g) || [markdownText];

        for (const token of tokens) {
          const payload = JSON.stringify({ token });
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
          // small tick for smooth real-time generation effect
          await new Promise((resolve) => setTimeout(resolve, 15));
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
    return NextResponse.json(
      { error: error?.message || "Failed to process chat stream" },
      { status: 500 }
    );
  }
}
