alter table public.lead_master
add column if not exists assigned_person_name text;

update public.lead_master as lead
set assigned_person_name = user_profile.full_name
from public.app_users as user_profile
where lead.assigned_to = user_profile.id
  and coalesce(lead.assigned_person_name, '') = '';

create index if not exists idx_lead_master_assigned_person_name
on public.lead_master (lower(assigned_person_name));
