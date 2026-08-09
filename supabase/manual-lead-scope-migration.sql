-- Adds register-level access scopes while preserving every existing user as all-access.
alter table public.app_users
  add column if not exists lead_scope text not null default 'all';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'app_users_lead_scope_check'
      and conrelid = 'public.app_users'::regclass
  ) then
    alter table public.app_users
      add constraint app_users_lead_scope_check
      check (lead_scope in ('all', 'domestic', 'standard', 'indiamart', 'export'));
  end if;
end
$$;

create index if not exists idx_app_users_lead_scope on public.app_users(lead_scope);

-- Keep the migration self-contained for projects created before the RLS helper upgrade.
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
