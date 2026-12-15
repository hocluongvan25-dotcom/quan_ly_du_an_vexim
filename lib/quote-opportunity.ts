import { canAccessAssigned } from "./data-access";
import { getCrmOpportunity } from "./db";
import { normCompany } from "./utils";
import type { SessionUser } from "./types";

/** Validate an explicit CRM relationship; never attach a quote merely by name. */
export async function validateQuoteOpportunity(user: SessionUser, rawId: unknown, company: unknown, template: unknown): Promise<{ status: number; error: string } | null> {
  if (rawId === undefined || rawId === null || rawId === "") return null;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) return { status: 400, error: "Mã yêu cầu không hợp lệ." };
  const opp = await getCrmOpportunity(id);
  if (!opp || !canAccessAssigned(user, opp)) return { status: 404, error: "Không tìm thấy yêu cầu được liên kết." };
  if (opp.pipeline_key !== template || normCompany(opp.company_name || "") !== normCompany(String(company || ""))) {
    return { status: 409, error: "Dịch vụ và tên khách hàng phải khớp với yêu cầu được liên kết. Kiểm tra lại trước khi lưu." };
  }
  return null;
}
