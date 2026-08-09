create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.app_users
  where id = auth.uid()
    and is_active = true
  limit 1
$$;

create or replace function public.current_user_full_name()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select full_name
  from public.app_users
  where id = auth.uid()
    and is_active = true
  limit 1
$$;

create or replace function public.current_lead_scope()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(lead_scope, 'all')
  from public.app_users
  where id = auth.uid()
    and is_active = true
  limit 1
$$;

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

create or replace function public.scope_allows_lead_source(candidate_source text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case public.current_lead_scope()
    when 'all' then true
    when 'domestic' then candidate_source <> 'Export'
    when 'export' then candidate_source = 'Export'
    when 'indiamart' then candidate_source = 'IndiaMART'
    when 'standard' then candidate_source not in ('IndiaMART', 'Export')
    else false
  end
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.app_users
    where id = auth.uid()
      and is_active = true
  )
$$;

alter table public.app_users enable row level security;
alter table public.lead_master enable row level security;
alter table public.import_batches enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists app_users_select_self on public.app_users;
create policy app_users_select_self
on public.app_users
for select
to authenticated
using (
  public.is_active_user()
  and auth.uid() = id
);

drop policy if exists app_users_select_super_admin on public.app_users;
create policy app_users_select_super_admin
on public.app_users
for select
to authenticated
using (
  public.is_active_user()
  and public.current_app_role() = 'super_admin'
);

drop policy if exists app_users_insert_super_admin on public.app_users;
create policy app_users_insert_super_admin
on public.app_users
for insert
to authenticated
with check (
  public.is_active_user()
  and public.current_app_role() = 'super_admin'
);

drop policy if exists app_users_update_super_admin on public.app_users;
create policy app_users_update_super_admin
on public.app_users
for update
to authenticated
using (
  public.is_active_user()
  and public.current_app_role() = 'super_admin'
)
with check (
  public.is_active_user()
  and public.current_app_role() = 'super_admin'
);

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

drop policy if exists lead_master_select_sales_assigned on public.lead_master;
drop policy if exists lead_master_select_sales_scoped on public.lead_master;
create policy lead_master_select_sales_scoped
on public.lead_master
for select
to authenticated
using (
  public.is_active_user()
  and public.current_app_role() = 'sales_user'
  and public.scope_allows_lead_source(source)
);

drop policy if exists lead_master_insert_admin on public.lead_master;
create policy lead_master_insert_admin
on public.lead_master
for insert
to authenticated
with check (
  public.is_active_user()
  and public.current_app_role() in ('super_admin', 'admin')
);

drop policy if exists lead_master_insert_sales_export on public.lead_master;
create policy lead_master_insert_sales_export
on public.lead_master
for insert
to authenticated
with check (
  public.is_active_user()
  and public.current_app_role() = 'sales_user'
  and public.current_lead_scope() = 'export'
  and source = 'Export'
  and lower(coalesce(assigned_person_name, '')) = lower(coalesce(public.current_user_full_name(), ''))
);

drop policy if exists lead_master_update_admin on public.lead_master;
create policy lead_master_update_admin
on public.lead_master
for update
to authenticated
using (
  public.is_active_user()
  and public.current_app_role() in ('super_admin', 'admin')
)
with check (
  public.is_active_user()
  and public.current_app_role() in ('super_admin', 'admin')
);

drop policy if exists lead_master_update_sales_assigned on public.lead_master;
create policy lead_master_update_sales_assigned
on public.lead_master
for update
to authenticated
using (
  public.is_active_user()
  and public.current_app_role() = 'sales_user'
  and public.scope_allows_lead_source(source)
  and lower(coalesce(assigned_person_name, '')) = lower(coalesce(public.current_user_full_name(), ''))
)
with check (
  public.is_active_user()
  and public.current_app_role() = 'sales_user'
  and public.scope_allows_lead_source(source)
  and lower(coalesce(assigned_person_name, '')) = lower(coalesce(public.current_user_full_name(), ''))
);

drop policy if exists import_batches_select_admin on public.import_batches;
create policy import_batches_select_admin
on public.import_batches
for select
to authenticated
using (
  public.is_active_user()
  and public.current_app_role() in ('super_admin', 'admin')
);

drop policy if exists import_batches_insert_admin on public.import_batches;
create policy import_batches_insert_admin
on public.import_batches
for insert
to authenticated
with check (
  public.is_active_user()
  and public.current_app_role() in ('super_admin', 'admin')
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

drop policy if exists audit_logs_select_admin on public.audit_logs;
create policy audit_logs_select_admin
on public.audit_logs
for select
to authenticated
using (
  public.is_active_user()
  and public.current_app_role() in ('super_admin', 'admin')
);
