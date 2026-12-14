import { canAccessOwned } from "@/lib/data-access";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listExpiryNotifications } from "@/lib/db";
import { handleApiError } from "@/lib/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const session = getSession();
    if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const requestedLimit = Number(searchParams.get("limit") || "100");
    const limit = Number.isFinite(requestedLimit) ? Math.max(1, Math.min(500, Math.floor(requestedLimit))) : 100;
    const withExpiring = searchParams.get("withExpiring") === "1";
    const threshold = Number(searchParams.get("threshold") || "90");

    const notifications = await listExpiryNotifications(limit, session.role === "admin" ? undefined : session.id);

    let expiring: any[] = [];
    if (withExpiring) {
      const { getExpiringCertificates } = await import("@/lib/expiry-checker");
      expiring = (await getExpiringCertificates(threshold)).filter((c) => canAccessOwned(session, c.created_by));
    }

    return NextResponse.json({ notifications, expiring });
  } catch (e) {
    return handleApiError(e);
  }
}
