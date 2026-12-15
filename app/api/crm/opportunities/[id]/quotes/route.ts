import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { canAccessAssigned, canAccessOwned } from "@/lib/data-access";
import { getCrmOpportunity, listQuotes } from "@/lib/db";
import { handleApiError } from "@/lib/api-helpers";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Only explicit opportunity IDs, and only quotes individually visible to this user. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const user = getSession();
    if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    const id = Number(params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "INVALID_ID" }, { status: 400 });
    const opp = await getCrmOpportunity(id);
    if (!opp || !canAccessAssigned(user, opp)) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    const items = (await listQuotes({ opportunity_id: id, created_by: user.role === "admin" ? undefined : user.id })).filter((quote) => quote.opportunity_id === id && canAccessOwned(user, quote.created_by))
      .map((quote) => ({ id: quote.id, quote_no: quote.quote_no, status: quote.status, state: quote.state, issue_date: quote.issue_date }));
    return NextResponse.json({ items, limit: 500 });
  } catch (error) { return handleApiError(error); }
}
