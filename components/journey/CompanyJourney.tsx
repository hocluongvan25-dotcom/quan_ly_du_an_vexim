"use client";
import Link from "next/link";
import { ArrowRight, ClipboardList, FileCheck2, FileText, Sparkles, Wallet, PackageCheck, RefreshCw } from "lucide-react";
import { buildCompanyJourney, type JourneyStandard } from "@/lib/company-journey";

type Data = Parameters<typeof buildCompanyJourney>[1];
type Opportunity = Data["opportunities"][number];
type Props = { standard: JourneyStandard; onStandardChange: (standard: JourneyStandard) => void; data: Data; intakeHref: (standard: string) => string; quoteHref: (opportunity?: Opportunity) => string; certificateHref: (standard: string) => string };

export default function CompanyJourney({ standard, onStandardChange, data, intakeHref, quoteHref, certificateHref }: Props) {
  const j = buildCompanyJourney(standard, data);
  return (
    <section className="mt-7 overflow-hidden rounded-[26px] border border-[#dce5f1] bg-white shadow-[0_8px_30px_rgba(24,53,89,.06)]" aria-label="Hành trình theo dịch vụ">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7 sm:py-6">
        <div><div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.17em] text-[#477398]"><Sparkles className="h-3.5 w-3.5" /> Không gian vận hành</div><h2 className="mt-2 text-xl font-bold tracking-tight text-[#172b42] sm:text-2xl">Hành trình khách hàng</h2><p className="mt-1 text-sm text-slate-500">Chọn dịch vụ, sau đó theo dõi từng yêu cầu riêng biệt.</p></div>
        <div className="flex rounded-2xl bg-[#edf3f9] p-1" role="group" aria-label="Chọn dịch vụ">
          {(["FDA", "GACC"] as const).map((item) => <button key={item} type="button" aria-pressed={standard === item} onClick={() => onStandardChange(item)} className={`min-w-[76px] rounded-xl px-4 py-2 text-sm font-bold transition ${standard === item ? "bg-white text-[#0b65b9] shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>{item}</button>)}
        </div>
      </div>
      <div className="p-5 sm:p-7">
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label="Thứ tự công việc tham khảo">
          {[{ title: "Tiếp nhận & tư vấn", icon: ClipboardList }, { title: "Báo giá", icon: FileText }, { title: "Thanh toán", icon: Wallet }, { title: "Hồ sơ thực hiện", icon: FileCheck2 }, { title: "Duyệt & bàn giao", icon: PackageCheck }, { title: "Duy trì & quay lại", icon: RefreshCw }].map((item, index) => <li key={item.title} className="flex items-center gap-3 rounded-2xl bg-[#f4f8fc] px-4 py-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#2878b8]"><item.icon className="h-[18px] w-[18px]" /></span><div><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Bước 0{index + 1}</span><p className="text-sm font-bold text-[#1c344d]">{item.title}</p></div></li>)}
        </ol>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-[#172b42]">Yêu cầu {standard}</h3><p className="mt-1 text-xs text-slate-500">Mỗi cơ hội được theo dõi riêng; không suy ra tiến độ từ hồ sơ khác.</p></div><Link href={intakeHref(standard)} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#126bc0] px-4 text-sm font-bold text-white">Thêm yêu cầu <ArrowRight className="h-4 w-4" /></Link></div>
        {j.opportunities.length ? <div className="mt-3 grid gap-3 lg:grid-cols-2">{j.opportunities.map((opportunity) => <article key={opportunity.id} className="rounded-2xl border border-[#dce8f3] bg-[#f9fcff] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-bold text-[#477398]">CƠ HỘI #{opportunity.id}</span><span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-[#234867]">{opportunity.stage_name}</span></div><p className="mt-3 text-sm font-semibold text-[#172b42]">Việc tiếp theo: {opportunity.next_action || "Chưa cập nhật"}</p><p className="mt-1 text-xs text-slate-500">Phụ trách: {opportunity.owner_name || "Chưa cập nhật"}{opportunity.next_action_date ? ` · Hạn: ${opportunity.next_action_date}` : " · Chưa có hạn"}</p><div className="mt-4 flex flex-wrap gap-3"><Link className="text-sm font-bold text-[#126bc0]" href={`/dashboard/crm/co-hoi/${opportunity.id}`}>Mở cơ hội →</Link>{!opportunity.is_lost && <Link className="text-sm font-semibold text-slate-600" href={quoteHref(opportunity)}>Tạo báo giá →</Link>}</div></article>)}</div> : <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">Chưa có cơ hội {standard} trong dữ liệu bạn được xem.</p>}
        <div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl border border-slate-100 p-4"><div className="text-sm font-bold text-[#172b42]">Báo giá cùng tên doanh nghiệp: {j.quotes.length}</div><p className="mt-1 text-xs text-slate-500">Xem từng báo giá trong danh sách bên dưới.</p></div><div className="rounded-2xl border border-slate-100 p-4"><div className="text-sm font-bold text-[#172b42]">Hồ sơ cùng tên doanh nghiệp: {j.certificates.length}</div><Link className="mt-1 inline-block text-xs font-semibold text-[#126bc0]" href={certificateHref(standard)}>Tạo hồ sơ mới →</Link></div></div>
      </div>
      <div className="border-t border-amber-100 bg-amber-50/60 px-5 py-3 text-xs leading-5 text-amber-900 sm:px-7">Báo giá và hồ sơ hiện được tìm theo tên doanh nghiệp, chưa xác nhận thuộc cơ hội nào. Kiểm tra từng bản ghi trước khi thực hiện bước tiếp theo.</div>
    </section>
  );
}
