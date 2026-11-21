import { NextRequest, NextResponse } from "next/server";

const BACKEND_UPLOAD_URL = "http://127.0.0.1:8000/api/v1/attachments/upload";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const authHeader = req.headers.get("authorization") || "";
    const headers: Record<string, string> = {};
    if (authHeader) headers["Authorization"] = authHeader;

    const res = await fetch(BACKEND_UPLOAD_URL, {
      method: "POST",
      headers,
      body: formData,
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error: any) {
    return NextResponse.json(
      { detail: error.message || "Failed to upload file to backend" },
      { status: 500 }
    );
  }
}
