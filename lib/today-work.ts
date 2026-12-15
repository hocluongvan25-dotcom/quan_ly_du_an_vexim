/** Action items come only from individual, accessible CRM opportunities. */
export type TodayOpportunity = {
  id: number; company_name: string; pipeline_key: string; stage_name: string;
  owner_name?: string; next_action: string; next_action_date: string | null;
};
export function groupTodayWork(items: TodayOpportunity[], today: string) {
  const overdue: TodayOpportunity[] = [], due: TodayOpportunity[] = [], unscheduled: TodayOpportunity[] = [];
  for (const item of items) {
    const date = item.next_action_date?.slice(0, 10);
    const parsed = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : null;
    const validDate = !!parsed && !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
    if (validDate && date! < today) overdue.push(item);
    else if (validDate && date === today) due.push(item);
    else if (!item.next_action?.trim() || !validDate) unscheduled.push(item);
  }
  overdue.sort((a, b) => (a.next_action_date || '').localeCompare(b.next_action_date || '') || a.id - b.id);
  due.sort((a, b) => a.id - b.id);
  unscheduled.sort((a, b) => a.id - b.id);
  return { overdue, due, unscheduled };
}
