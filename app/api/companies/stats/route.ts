import { canAccessOwned, scopeCompanyStats } from "@/lib/data-access";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getCompanyStats, getCompanyByName, listCertificates } from "@/lib/db";
import { handleApiError } from "@/lib/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const session = getSession();
    if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    const { searchParams } = new URL(req.url);
    const name = searchParams.get("name")?.trim();
    if (!name) return NextResponse.json({ error: "NAME_REQUIRED" }, { status: 400 });
    if (session.role !== "admin") {
      const company = await getCompanyByName(name);
      const hasCertificate = (await listCertificates()).some((c) => c.company_name === name && canAccessOwned(session, c.created_by));
      if (!(company && canAccessOwned(session, company.created_by)) && !hasCertificate) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    const stats = scopeCompanyStats(session, await getCompanyStats(name));
    return NextResponse.json({ stats });
  } catch (e) {
    return handleApiError(e);
  }
}
