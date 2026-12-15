/** Group by service for navigation only. Name matches do not establish a record relationship. */
export type JourneyStandard = "FDA" | "GACC";
type Opp = { id: number; pipeline_key: string; stage_name: string; is_won: boolean; is_lost: boolean; next_action?: string; next_action_date?: string | null; owner_name?: string; contact_name?: string; contact_phone?: string; contact_email?: string; updated_at: string };
type Quote = { id: number; template_key: string; status: string; state?: string; issue_date: string };
type Certificate = { id: number; standard: string; status: string; expires_at: string };
export function buildCompanyJourney(standard: JourneyStandard, data: { opportunities: Opp[]; quotes: Quote[]; certificates: Certificate[] }) {
  return {
    opportunities: data.opportunities.filter((o) => o.pipeline_key === standard).slice().sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
    quotes: data.quotes.filter((q) => q.template_key === standard),
    certificates: data.certificates.filter((c) => c.standard === standard),
  };
}
