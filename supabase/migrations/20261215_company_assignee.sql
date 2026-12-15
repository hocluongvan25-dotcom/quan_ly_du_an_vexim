-- Deploy in a maintenance window before application code; see docs/phan-quyen-du-lieu.md.
-- Existing created_by is the current access owner. Copy it only when this column
-- is first introduced, so re-running never undoes later unassignments/reassignments.
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'companies' and column_name = 'owner_id') then
    alter table public.companies add column owner_id bigint references public.staff_users(id) on delete set null;
    update public.companies set owner_id = created_by where created_by is not null;
  end if;
end $$;
notify pgrst, 'reload schema';
