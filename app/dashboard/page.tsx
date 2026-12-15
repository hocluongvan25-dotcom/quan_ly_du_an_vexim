"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatDate, formatVnd, remainingDays, statusLabel, getValidityYears } from "@/lib/utils";
import { certificateRecordState } from "@/lib/certificate-workflow";
import { AlertTriangle, FileBadge2, ShieldCheck, Wallet } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import TodayWork from "@/components/dashboard/TodayWork";
import type { Certificate } from "@/lib/types";

type Stats = {
  total: number;
  count: number;
};

export default function DashboardPage() {
  const { t, locale } = useI18n();
  const [items, setItems] = useState<Certificate[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [recordsError, setRecordsError] = useState(false);
  const [role, setRole] = useState<string>("");
  const [userName, setUserName] = useState<string>("");

  useEffect(() => {
    fetch("/api/certificates")
      .then(async (r) => { const d = await r.json(); if (!r.ok || !Array.isArray(d.items)) throw new Error("Không tải được hồ sơ"); return d; })
      .then((d) => setItems(d.items))
      .catch(() => setRecordsError(true))
      .finally(() => setRecordsLoading(false));
    fetch("/api/revenue")
      .then((r) => r.json())
      .then((d) => {
        if (d.total !== undefined) setStats(d);
      })
      .catch(() => {});
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setRole(d.user?.role || "");
        setUserName(d.user?.name || "");
      });

  }, []);

  // Cùng định nghĩa với bộ lọc ở trang danh sách hồ sơ (certificateRecordState)
  const valid = items.filter((i) => certificateRecordState(i) === "valid");
  const expiring = items.filter((i) => certificateRecordState(i) === "expiring");

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-700">
          {t("nav.hello")}, {userName}
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-navy-900">{t("nav.today")}</h1>
        <p className="mt-1 text-sm text-navy-900/60">{locale === "en" ? "Start with the next action, then follow each customer request." : "Bắt đầu từ việc cần làm, sau đó theo dõi từng yêu cầu của khách hàng."}</p>
      </div>

      <TodayWork />
      <div><h2 className="text-lg font-bold text-[#172b42]">{locale === "en" ? "Records overview" : "Tổng quan hồ sơ"}</h2><p className="mt-1 text-sm text-slate-500">{locale === "en" ? "Based on records you can access." : "Dữ liệu theo quyền truy cập của bạn."}</p></div>
      {recordsLoading ? <p className="text-sm text-slate-500">{locale === "en" ? "Loading records…" : "Đang tải hồ sơ…"}</p> : recordsError ? <p className="text-sm text-rose-700" role="alert">{locale === "en" ? "Could not load records. Please refresh." : "Không tải được hồ sơ. Vui lòng tải lại trang."}</p> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={<FileBadge2 className="h-5 w-5" />}
          label={t("dashboard.totalRecords")}
          value={String(items.length)}
          hint={t("dashboard.totalHint", {
            fda: items.filter((i) => i.standard === "FDA").length,
            gacc: items.filter((i) => i.standard === "GACC").length,
          })}
          href="/dashboard/ho-so"
        />
        <Stat
          icon={<ShieldCheck className="h-5 w-5" />}
          label={t("dashboard.valid")}
          value={String(valid.length)}
          hint={t("dashboard.validHint")}
          href="/dashboard/ho-so?status=valid"
        />
        <Stat
          icon={<AlertTriangle className="h-5 w-5" />}
          label={t("dashboard.expiring")}
          value={String(expiring.length)}
          hint={t("dashboard.expiringHint")}
          href="/dashboard/ho-so?status=expiring"
        />
        <Stat
          icon={<Wallet className="h-5 w-5" />}
          label={role === "admin" ? t("dashboard.recordedRevenue") : t("dashboard.role")}
          value={role === "admin" ? (stats ? formatVnd(stats.total) : "—") : t("dashboard.specialist")}
          hint={role === "admin" ? (stats ? t("dashboard.publishedRecords", { count: stats.count }) : (locale === "en" ? "Revenue data unavailable" : "Chưa tải được dữ liệu doanh thu")) : t("dashboard.specialistHint")}
        />
      </div>

      <div>
        <section className="rounded-3xl bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">{t("dashboard.needsAttention")}</h2>
            <Link href="/dashboard/ho-so" className="text-sm font-semibold text-teal-700">
              {t("dashboard.viewAll")}
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-navy-900/45">
                <tr>
                  <th className="pb-2">{t("dashboard.certificate")}</th>
                  <th className="pb-2">{t("dashboard.company")}</th>
                  <th className="pb-2">{t("dashboard.standard")}</th>
                  <th className="pb-2">{t("dashboard.contract")}</th>
                  <th className="pb-2">{t("dashboard.expiry")}</th>
                  <th className="pb-2">{t("dashboard.remaining")}</th>
                </tr>
              </thead>
              <tbody>
                {[...items].filter((c) => c.status === "published" || c.status === "expired").sort((a, b) => remainingDays(a.expires_at) - remainingDays(b.expires_at)).slice(0, 8).map((c) => {
                  const left = remainingDays(c.expires_at);
                  const vy = getValidityYears(c);
                  return (
                    <tr key={c.id} className="border-t border-navy-900/5">
                      <td className="py-3">
                        <Link href={`/dashboard/ho-so/${c.id}`} className="font-semibold text-navy-900">
                          {c.certificate_no}
                        </Link>
                        <div className="text-[11px] text-navy-900/45">{statusLabel(c.status, left)}</div>
                      </td>
                      <td className="py-3">{c.company_name}</td>
                      <td className="py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            c.standard === "FDA" ? "bg-navy-900 text-white" : "bg-teal-100 text-teal-700"
                          }`}
                        >
                          {c.standard}
                        </span>
                      </td>
                      <td className="py-3">
                        <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs font-bold text-gold-700">
                          {vy} {vy === 1 ? t("common.year") : t("common.years")}
                        </span>
                      </td>
                      <td className="py-3">{formatDate(c.expires_at)}</td>
                      <td className={`py-3 font-semibold ${left < 0 ? "text-rose-600" : left <= 90 ? "text-amber-600" : "text-emerald-600"}`}>
                        {left < 0 ? t("dashboard.expired") : `${left} ${t("common.days")}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

      </div>
      </>}
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  hint,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  /** Bấm vào ô thống kê để mở danh sách hồ sơ đã lọc sẵn theo con số này. */
  href?: string;
}) {
  const body = (
    <>
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
        {icon}
      </div>
      <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-navy-900/45">{label}</div>
      <div className="mt-1 font-display text-2xl font-extrabold text-navy-900">{value}</div>
      <div className="mt-1 text-xs text-navy-900/50">{hint}</div>
    </>
  );
  if (!href) return <div className="rounded-3xl bg-white p-5 shadow-card">{body}</div>;
  return (
    <Link href={href} className="rounded-3xl bg-white p-5 shadow-card transition hover:shadow-lg hover:ring-1 hover:ring-navy-900/10">
      {body}
    </Link>
  );
}
