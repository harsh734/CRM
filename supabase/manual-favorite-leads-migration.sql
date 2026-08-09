begin;

alter table public.lead_master
  add column if not exists is_favorite boolean not null default false,
  add column if not exists favorited_at timestamptz,
  add column if not exists favorited_by uuid references auth.users(id);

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

commit;
