import { NextResponse } from "next/server";
import { scanAndNotifyExpiry } from "@/lib/expiry-checker";
import { getSession } from "@/lib/auth";
import { handleApiError } from "@/lib/api-helpers";

export const runtime = "nodejs";
// Automated scans require CRON_SECRET; manual scans require an administrator.
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const secret = searchParams.get("secret") || req.headers.get("x-cron-secret") || req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret || secret !== cronSecret) {
      const session = getSession();
      if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
      if (session.role !== "admin") return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const result = await scanAndNotifyExpiry();
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      ...result,
    });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: Request) {
  return GET(req);
}
