import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { assignCompanyOwner, getCompany, listUsers } from "@/lib/db";
import { handleApiError } from "@/lib/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Only an administrator can assign the company access owner. Other related records
// retain their own ownership and are never transferred implicitly.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = getSession();
    if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    if (user.role !== "admin") return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    const id = Number(params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "Mã doanh nghiệp không hợp lệ." }, { status: 400 });
    const body = await req.json().catch(() => null);
    if (!body || !(body.owner_id === null || (Number.isSafeInteger(body.owner_id) && body.owner_id > 0))) {
      return NextResponse.json({ error: "Người phụ trách không hợp lệ." }, { status: 400 });
    }
    const company = await getCompany(id);
    if (!company) return NextResponse.json({ error: "Không tìm thấy doanh nghiệp." }, { status: 404 });
    if (body.owner_id !== null && !(await listUsers()).some((u) => u.id === body.owner_id)) {
      return NextResponse.json({ error: "Người phụ trách không tồn tại." }, { status: 400 });
    }
    await assignCompanyOwner(id, body.owner_id);
    return NextResponse.json({ company: await getCompany(id) });
  } catch (error) { return handleApiError(error); }
}
