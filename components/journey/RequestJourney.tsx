"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { CrmOpportunityEnriched } from "@/lib/crm-types";

type LinkedQuote = { id: number; quote_no: string; status: string; state: string };
type Props = { opp: CrmOpportunityEnriched; canEdit: boolean; isAdmin: boolean };
const quoteLabels: Record<string, string> = { draft: "Đang soạn", sent: "Đã gửi", accepted: "Khách đồng ý", rejected: "Khách từ chối", expired: "Hết hiệu lực" };

/** Navigation and verified links only: a CRM stage never proves payment or delivery. */
export default function RequestJourney({ opp, canEdit, isAdmin }: Props) {
  const [quotes, setQuotes] = useState<LinkedQuote[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    setQuotes(null); setError(false);
    fetch(`/api/crm/opportunities/${opp.id}/quotes`, { cache: "no-store" }).then(async (r) => {
      const d = await r.json();
      if (!r.ok || !Array.isArray(d.items)) throw new Error("Failed");
      if (live) setQuotes(d.items);
    }).catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [opp.id]);
  const quoteQuery = new URLSearchParams({ template: opp.pipeline_key, company: opp.company_name, opportunity: String(opp.id), ...(opp.contact_name ? {name: opp.contact_name} : {}), ...(opp.contact_phone ? {phone: opp.contact_phone} : {}), ...(opp.contact_email ? {email: opp.contact_email} : {}) });
  const nextQuery = new URLSearchParams({ pipeline: opp.pipeline_key, company: opp.company_name, ...(opp.contact_name ? {contact: opp.contact_name} : {}), ...(opp.contact_phone ? {phone: opp.contact_phone} : {}), ...(opp.contact_email ? {email: opp.contact_email} : {}) });
  const cell = "rounded-2xl border border-slate-100 bg-[#f9fbfd] p-4";
  const action = "mt-3 inline-block text-sm font-bold text-[#126bc0] hover:underline";
  return <section className="rounded-[26px] border border-[#dce6f1] bg-white p-5 shadow-[0_8px_30px_rgba(24,53,89,.06)] sm:p-6" aria-label="Hành trình yêu cầu">
    <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#477398]">YÊU CẦU #{opp.id} · {opp.pipeline_key}</p><h2 className="mt-1 text-xl font-bold text-[#172b42]">Hành trình yêu cầu</h2><p className="mt-1 text-sm leading-6 text-slate-500">Theo dõi từng bước riêng. Các mục bên dưới không tự xác nhận đã thanh toán, bàn giao hoặc hoàn tất.</p></div>
    <ol className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <li className={cell}><Step number="01" title="Tiếp nhận & tư vấn" /><p className="mt-2 text-sm font-semibold text-slate-700">Giai đoạn: {opp.stage_name}</p><p className="mt-1 text-xs leading-5 text-slate-500">Việc tiếp theo: {opp.next_action || "Chưa cập nhật"}<br />Phụ trách: {opp.owner_name || "Chưa phân công"}{opp.next_action_date ? ` · Hạn ${opp.next_action_date.slice(0, 10)}` : " · Chưa có hạn"}</p><a className={action} href="#hoat-dong">{canEdit ? "Cập nhật việc tiếp theo →" : "Xem hoạt động →"}</a></li>
      <li className={cell}><Step number="02" title="Báo giá" /><p className="mt-2 text-xs leading-5 text-slate-500">Tối đa 500 báo giá liên kết trực tiếp và nằm trong quyền xem của bạn.</p>{error ? <p className="mt-2 text-xs text-rose-700" role="alert">Không tải được báo giá liên kết. Vui lòng tải lại trang.</p> : quotes === null ? <p className="mt-2 text-xs text-slate-400">Đang tải báo giá…</p> : quotes.length ? <ul className="mt-2 space-y-1">{quotes.map(q => <li key={q.id}><Link className="text-sm font-semibold text-[#126bc0] hover:underline" href={`/dashboard/bao-gia/${q.id}`}>{q.quote_no} · {quoteLabels[q.state || q.status] || q.status}</Link></li>)}</ul> : <p className="mt-2 text-xs text-slate-500">Chưa có báo giá liên kết trong dữ liệu được xem.</p>}{canEdit && !opp.is_lost && <Link className={action} href={`/dashboard/bao-gia/moi?${quoteQuery}`}>Tạo báo giá cho yêu cầu →</Link>}</li>
      <li className={cell}><Step number="03" title="Thanh toán" /><p className="mt-2 text-xs leading-5 text-slate-500">Chưa liên kết thanh toán với yêu cầu. Hiện hóa đơn cần hồ sơ có mã đăng ký.</p>{isAdmin ? <Link className={action} href="/dashboard/ke-toan/hoa-don">Mở danh sách hóa đơn →</Link> : <p className="mt-3 text-xs text-slate-500">Admin/kế toán quản lý thông tin thanh toán.</p>}</li>
      <li className={cell}><Step number="04" title="Hồ sơ thực hiện" /><p className="mt-2 text-xs leading-5 text-slate-500">Hồ sơ chưa được liên kết trực tiếp với yêu cầu. Kiểm tra riêng trước khi xử lý.</p><Link className={action} href="/dashboard/ho-so">Mở danh sách hồ sơ →</Link></li>
      <li className={cell}><Step number="05" title="Duyệt & bàn giao" /><p className="mt-2 text-xs leading-5 text-slate-500">Admin duyệt trong hồ sơ. Chưa có bước xác nhận bàn giao riêng trên yêu cầu.</p></li>
      <li className={cell}><Step number="06" title="Duy trì & quay lại" /><p className="mt-2 text-xs leading-5 text-slate-500">Theo dõi hạn ở hồ sơ; tạo yêu cầu mới khi khách cần thêm dịch vụ hoặc gia hạn. Yêu cầu mới chưa tự liên kết với hồ sơ cũ.</p><Link className={action} href={`/dashboard/crm/co-hoi/moi?${nextQuery}`}>Tạo yêu cầu mới cho khách →</Link><br /><Link className={action} href="/dashboard/canh-bao">Xem cảnh báo gia hạn →</Link></li>
    </ol>
  </section>;
}
function Step({ number, title }: { number: string; title: string }) { return <div className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e9f3fc] text-xs font-bold text-[#126bc0]">{number}</span><h3 className="font-bold text-[#172b42]">{title}</h3></div>; }
