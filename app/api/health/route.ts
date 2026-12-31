import { NextResponse } from "next/server";

export async function GET() {
  const hasServerKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  const defaultModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

  return NextResponse.json({
    status: hasServerKey ? "ok" : "needs_key",
    provider: "gemini",
    has_server_key: hasServerKey,
    default_model_id: defaultModel,
    max_upload_mb: 20,
  });
}
