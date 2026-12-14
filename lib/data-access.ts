import type { SessionUser } from "./types";

/** Unassigned records are visible only to administrators. */
export function canAccessOwned(user: SessionUser, ownerId: number | null | undefined): boolean {
  return user.role === "admin" || (ownerId != null && ownerId === user.id);
}

export function scopeCompanyStats<T extends {
  certificates: Array<{ created_by: number | null; standard: string }>;
  quotes: Array<{ created_by: number | null }>;
  opportunities: Array<{ owner_id: number | null }>;
  invoices: unknown[];
  services: string[];
  totalCertificates: number;
  totalQuotes: number;
  totalOpportunities: number;
}>(user: SessionUser, stats: T): T {
  if (user.role === "admin") return stats;
  const certificates = stats.certificates.filter((c) => canAccessOwned(user, c.created_by));
  const quotes = stats.quotes.filter((q) => canAccessOwned(user, q.created_by));
  const opportunities = stats.opportunities.filter((o) => canAccessOwned(user, o.owner_id));
  return { ...stats, certificates, quotes, opportunities, invoices: [], services: Array.from(new Set(certificates.map((c) => c.standard))), totalCertificates: certificates.length, totalQuotes: quotes.length, totalOpportunities: opportunities.length };
}
