update public.lead_master
set source = 'Sales Email'
where lower(trim(coalesce(source, ''))) in ('email', 'sales email');

update public.lead_master
set source = 'Website CMS'
where lower(trim(coalesce(source, ''))) in ('cms', 'website cms');
