import { canAccessAssigned, canAccessOwned, scopeCompanyStats } from "@/lib/data-access";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getCompanyStats, listCompanies, listCertificates } from "@/lib/db";
import { handleApiError } from "@/lib/api-helpers";
import { normCompany } from "@/lib/utils";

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
      // The aggregate matches normalized names. Do not let a spelling/case change
      // bypass the access check on an existing unassigned or inaccessible company.
      const companies = (await listCompanies()).filter((c) => c.id > 0 && normCompany(c.company_name) === normCompany(name));
      if (companies.length) {
        if (companies.some((c) => !canAccessAssigned(session, c))) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
      } else {
        const hasCertificate = (await listCertificates()).some((c) => normCompany(c.company_name) === normCompany(name) && canAccessOwned(session, c.created_by));
        if (!hasCertificate) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
      }
    }
    const stats = scopeCompanyStats(session, await getCompanyStats(name));
    return NextResponse.json({ stats });
  } catch (e) {
    return handleApiError(e);
  }
}
