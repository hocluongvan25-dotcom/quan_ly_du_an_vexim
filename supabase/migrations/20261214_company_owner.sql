-- Existing companies remain unassigned until an administrator assigns them.
alter table public.companies add column if not exists created_by bigint references public.staff_users(id);
notify pgrst, 'reload schema';
