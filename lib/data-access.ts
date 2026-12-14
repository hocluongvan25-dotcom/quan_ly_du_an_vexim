import type { SessionUser } from "./types";

/** Unassigned records are visible only to administrators. */
export function canAccessOwned(user: SessionUser, ownerId: number | null | undefined): boolean {
  return user.role === "admin" || (ownerId != null && ownerId === user.id);
}

export function scopeCompanyStats<T extends { certificates: Array<{ created_by: number | null; standard: string }>; leads: unknown[]; services: string[]; totalCertificates: number; totalLeads: number }>(user: SessionUser, stats: T): T {
  if (user.role === "admin") return stats;
  const certificates = stats.certificates.filter((c) => canAccessOwned(user, c.created_by));
  return { ...stats, certificates, leads: [], services: Array.from(new Set(certificates.map((c) => c.standard))), totalCertificates: certificates.length, totalLeads: 0 };
}
