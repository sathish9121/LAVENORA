import { NextRequest, NextResponse } from "next/server";

const BACKEND_ATTACHMENT_URL = "http://127.0.0.1:8000/api/v1/attachments";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await params;
    const res = await fetch(`${BACKEND_ATTACHMENT_URL}/${filename}`);

    if (!res.ok) {
      return new NextResponse("Attachment not found", { status: 404 });
    }

    const contentType = res.headers.get("content-type") || "application/octet-stream";
    const blob = await res.arrayBuffer();

    return new NextResponse(blob, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (error: any) {
    return new NextResponse("Error serving attachment", { status: 500 });
  }
}
