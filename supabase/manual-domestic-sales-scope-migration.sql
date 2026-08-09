-- Adds a Domestic Sales scope and assigns it only to the existing Sales2/Sales3 accounts.
alter table public.app_users
  drop constraint if exists app_users_lead_scope_check;

alter table public.app_users
  add constraint app_users_lead_scope_check
  check (lead_scope in ('all', 'domestic', 'standard', 'indiamart', 'export'));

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

update public.app_users
set lead_scope = 'domestic'
where lower(email) in (
  'sales2@responsiveindustries.com',
  'sales3@responsiveindustries.com'
)
and role = 'sales_user';
