create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('super_admin', 'admin', 'sales_user', 'viewer');
  end if;

  if not exists (select 1 from pg_type where typname = 'lead_status') then
    create type public.lead_status as enum (
      'New',
      'Assigned',
      'Contacted',
      'Requirement Confirmed',
      'Quotation Sent',
      'Follow-up',
      'Won',
      'Lost',
      'Closed'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'lead_priority') then
    create type public.lead_priority as enum ('Hot', 'Warm', 'Cold');
  end if;
end
$$;

alter type public.lead_status add value if not exists 'Closed' after 'Lost';

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.app_users (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role public.app_role not null default 'viewer',
  lead_scope text not null default 'all' check (lead_scope in ('all', 'domestic', 'standard', 'indiamart', 'export')),
  can_import_indiamart boolean not null default false,
  is_active boolean not null default true,
  created_by uuid references auth.users(id),
  last_login_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.app_users
  add column if not exists can_import_indiamart boolean not null default false;

create table if not exists public.lead_master (
  id uuid primary key default gen_random_uuid(),
  lead_id text not null unique,
  date_received date not null default current_date,
  source text not null,
  customer_name text,
  company_name text,
  email text,
  phone text,
  location text,
  application_segment text check (application_segment is null or application_segment in ('Healthcare', 'Hospitality', 'Education', 'Commercial Office', 'Retail', 'Residential', 'Industrial', 'Sports', 'Public Infrastructure', 'Other')),
  product_interest text,
  requirement text,
  assigned_to uuid references auth.users(id),
  assigned_person_name text,
  status public.lead_status not null default 'New',
  priority public.lead_priority not null default 'Warm',
  last_followup_date date,
  next_followup_date date,
  notes text,
  export_sub_source text check (export_sub_source is null or export_sub_source in ('Website', 'Email', 'Exhibition', 'Distributor', 'Referral', 'Direct', 'Other')),
  export_sub_source_other text,
  country text,
  country_code text,
  region text,
  region_code text,
  city text,
  quantity text,
  quantity_unit text,
  quotation_sent boolean not null default false,
  currency text,
  estimated_value numeric(16, 2) check (estimated_value is null or estimated_value >= 0),
  pricing_basis text,
  quoted_rate text,
  quotation_shared_by text,
  quotation_revision text,
  negotiation_status text check (negotiation_status is null or negotiation_status in ('Not Started', 'Under Discussion', 'Revision Requested', 'Commercially Accepted', 'On Hold')),
  competitor_reference text,
  destination_port text,
  incoterm text,
  sample_status text check (sample_status is null or sample_status in ('Not Required', 'Requested', 'Prepared', 'Sent', 'Approved')),
  quotation_number text,
  quotation_date date,
  payment_terms text,
  expected_closing_date date,
  expected_dispatch_date date,
  outcome_reason text,
  commercial_notes text,
  is_favorite boolean not null default false,
  favorited_at timestamptz,
  favorited_by uuid references auth.users(id),
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.import_batches (
  id uuid primary key default gen_random_uuid(),
  imported_by uuid references auth.users(id),
  file_name text not null,
  total_rows integer not null default 0,
  imported_rows integer not null default 0,
  duplicate_rows integer not null default 0,
  failed_rows integer not null default 0,
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id),
  actor_email text,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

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

create or replace function public.protect_lead_favorite_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  favorite_changed boolean;
begin
  favorite_changed := case
    when tg_op = 'INSERT' then
      new.is_favorite is distinct from false
      or new.favorited_at is not null
      or new.favorited_by is not null
    else
      new.is_favorite is distinct from old.is_favorite
      or new.favorited_at is distinct from old.favorited_at
      or new.favorited_by is distinct from old.favorited_by
  end;

  if favorite_changed
    and coalesce(auth.role(), '') <> 'service_role'
    and coalesce(public.current_app_role()::text, '') <> 'super_admin'
  then
    raise exception 'Only the Super Admin can change lead favorites.';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_lead_favorite_fields on public.lead_master;
create trigger protect_lead_favorite_fields
before insert or update on public.lead_master
for each row execute function public.protect_lead_favorite_fields();

create index if not exists lead_master_favorite_idx
on public.lead_master (is_favorite, favorited_at desc)
where is_favorite = true;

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

create index if not exists idx_app_users_role on public.app_users(role);
create index if not exists idx_app_users_lead_scope on public.app_users(lead_scope);
create index if not exists idx_app_users_active on public.app_users(is_active);
create index if not exists idx_lead_master_status on public.lead_master(status);
create index if not exists idx_lead_master_priority on public.lead_master(priority);
create index if not exists idx_lead_master_assigned_to on public.lead_master(assigned_to);
create index if not exists idx_lead_master_assigned_person_name on public.lead_master(lower(assigned_person_name));
create index if not exists idx_lead_master_date_received on public.lead_master(date_received);
create index if not exists idx_lead_master_next_followup on public.lead_master(next_followup_date);
create index if not exists idx_lead_master_email on public.lead_master(lower(email));
create index if not exists idx_lead_master_phone on public.lead_master(phone);
create index if not exists idx_lead_master_company on public.lead_master(lower(company_name));
create index if not exists idx_import_batches_created_at on public.import_batches(created_at desc);
create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_actor on public.audit_logs(actor_user_id);

drop trigger if exists trg_app_users_updated_at on public.app_users;
create trigger trg_app_users_updated_at
before update on public.app_users
for each row
execute function public.set_updated_at();

drop trigger if exists trg_lead_master_updated_at on public.lead_master;
create trigger trg_lead_master_updated_at
before update on public.lead_master
for each row
execute function public.set_updated_at();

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
