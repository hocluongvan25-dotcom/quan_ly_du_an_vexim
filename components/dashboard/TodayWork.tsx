"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, CircleAlert, ClipboardList, Plus, Users } from "lucide-react";
import { groupTodayWork, type TodayOpportunity } from "@/lib/today-work";
import { todayLocalIso } from "@/lib/utils";
import { useI18n } from "@/lib/i18n/context";

export default function TodayWork() {
  const { locale } = useI18n();
  const en = locale === "en";
  const [items, setItems] = useState<TodayOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/crm/opportunities?stage=open", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || data.warning || !Array.isArray(data.items)) throw new Error(data.warning || data.error || "Cannot load");
      setItems(data.items);
    } catch { setError(en ? "Could not load requests. Please try again." : "Không tải được danh sách yêu cầu. Vui lòng thử lại."); }
    finally { setLoading(false); }
  }, [en]);
  useEffect(() => { void load(); }, [load]);
  const groups = groupTodayWork(items, todayLocalIso());
  const columns = [
    { key: "overdue" as const, title: en ? "Overdue" : "Quá hạn", hint: en ? "Handle first" : "Ưu tiên xử lý", icon: CircleAlert, accent: "text-rose-700 bg-rose-50" },
    { key: "due" as const, title: en ? "Due today" : "Đến hạn hôm nay", hint: en ? "Scheduled for today" : "Đã có lịch hôm nay", icon: CalendarClock, accent: "text-blue-700 bg-blue-50" },
    { key: "unscheduled" as const, title: en ? "Needs a next step" : "Chưa đủ việc / hạn", hint: en ? "Add an action and date" : "Bổ sung việc và ngày hẹn", icon: ClipboardList, accent: "text-amber-700 bg-amber-50" },
  ];
  return <section aria-label={en ? "Today’s work" : "Việc hôm nay"} className="overflow-hidden rounded-[26px] border border-[#dce6f1] bg-white shadow-[0_8px_30px_rgba(24,53,89,.06)]">
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
      <div><p className="text-[11px] font-bold uppercase tracking-[.15em] text-[#477398]">{en ? "YOUR WORKSPACE" : "KHÔNG GIAN LÀM VIỆC"}</p><h2 className="mt-1 text-xl font-bold text-[#172b42]">{en ? "What needs attention?" : "Hôm nay cần làm gì?"}</h2><p className="mt-1 text-sm text-slate-500">{en ? "Loaded open requests you can access, grouped by next action." : "Các yêu cầu đang mở được tải theo quyền của bạn, sắp theo việc tiếp theo."}</p></div>
      <div className="flex flex-wrap gap-2"><Link href="/dashboard/doanh-nghiep" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700"><Users className="h-4 w-4" />{en ? "Customers" : "Khách hàng"}</Link><Link href="/dashboard/crm/co-hoi/moi" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#126bc0] px-4 text-sm font-bold text-white"><Plus className="h-4 w-4" />{en ? "New request" : "Tạo yêu cầu"}</Link></div>
    </div>
    {loading ? <p className="p-6 text-sm text-slate-500">{en ? "Loading requests…" : "Đang tải công việc…"}</p> : error ? <div className="p-6 text-sm text-rose-700" role="alert">{error} <button onClick={() => void load()} className="ml-2 font-bold underline">{en ? "Retry" : "Thử lại"}</button></div> : <div className="grid divide-y divide-slate-100 lg:grid-cols-3 lg:divide-x lg:divide-y-0">{columns.map(({ key, title, hint, icon: Icon, accent }) => <section key={key} className="min-w-0 p-5 sm:p-6"><div className="flex items-center gap-3"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}><Icon className="h-5 w-5" /></span><div><h3 className="font-bold text-[#172b42]">{title} <span className="ml-1 text-slate-400">{groups[key].length}</span></h3><p className="text-xs text-slate-500">{hint}</p></div></div>
      {groups[key].length ? <ul className="mt-4 space-y-2">{groups[key].slice(0, 4).map((item) => <li key={item.id}><Link href={`/dashboard/crm/co-hoi/${item.id}`} className="block rounded-xl border border-slate-100 bg-slate-50/70 p-3 hover:border-blue-200 hover:bg-blue-50/50"><span className="block truncate text-sm font-bold text-[#172b42]">{item.company_name}</span><span className="mt-1 block text-xs leading-5 text-slate-600">{item.pipeline_key} · {item.next_action || (en ? "No next action" : "Chưa có việc tiếp theo")}</span><span className="mt-1 block text-[11px] text-slate-500">{item.owner_name || (en ? "Unassigned" : "Chưa phân công")}{item.next_action_date ? ` · ${item.next_action_date.slice(0, 10)}` : ""}</span></Link></li>)}</ul> : <p className="mt-4 text-sm text-slate-400">{en ? "No requests in this group." : "Không có yêu cầu trong nhóm này."}</p>}
      {groups[key].length > 4 && <Link href="/dashboard/crm/pipeline" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-700">{en ? "Open requests" : "Xem danh sách yêu cầu"} <ArrowRight className="h-3 w-3" /></Link>}
    </section>)}</div>}
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500 sm:px-7"><span>{en ? "Renewal alerts are listed separately by expiry date." : "Hồ sơ đến hạn gia hạn được theo dõi riêng theo ngày hết hạn."}</span><Link href="/dashboard/canh-bao" className="font-bold text-blue-700">{en ? "Renewal alerts →" : "Xem cảnh báo gia hạn →"}</Link></div>
  </section>;
}
