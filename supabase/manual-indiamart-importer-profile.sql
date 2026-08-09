begin;

alter table public.app_users
  add column if not exists can_import_indiamart boolean not null default false;

create or replace function public.current_can_import_indiamart()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(can_import_indiamart, false)
  from public.app_users
  where id = auth.uid()
    and is_active = true
  limit 1
$$;

drop policy if exists lead_master_select_privileged on public.lead_master;
create policy lead_master_select_privileged
on public.lead_master
for select
to authenticated
using (
  public.is_active_user()
  and public.current_app_role() in ('super_admin', 'admin')
);

drop policy if exists lead_master_select_viewer_scoped on public.lead_master;
create policy lead_master_select_viewer_scoped
on public.lead_master
for select
to authenticated
using (
  public.is_active_user()
  and public.current_app_role() = 'viewer'
  and public.scope_allows_lead_source(source)
);

drop policy if exists import_batches_select_indiamart_importer on public.import_batches;
create policy import_batches_select_indiamart_importer
on public.import_batches
for select
to authenticated
using (
  public.is_active_user()
  and public.current_app_role() = 'viewer'
  and public.current_can_import_indiamart()
  and imported_by = auth.uid()
);

drop policy if exists import_batches_insert_indiamart_importer on public.import_batches;
create policy import_batches_insert_indiamart_importer
on public.import_batches
for insert
to authenticated
with check (
  public.is_active_user()
  and public.current_app_role() = 'viewer'
  and public.current_can_import_indiamart()
  and imported_by = auth.uid()
);

update public.app_users
set role = 'viewer',
    lead_scope = 'indiamart',
    can_import_indiamart = true,
    updated_at = timezone('utc', now())
where lower(email) = 'mkt5@responsiveindustries.com';

commit;

select
  full_name,
  email,
  role,
  lead_scope,
  can_import_indiamart,
  is_active
from public.app_users
where lower(email) = 'mkt5@responsiveindustries.com';
