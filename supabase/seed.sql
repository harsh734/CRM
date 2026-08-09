-- Create your first auth user in the Supabase dashboard first.
-- Replace the placeholder UUID with the auth.users.id of that user.

insert into public.app_users (
  id,
  full_name,
  email,
  role,
  is_active
)
values (
  '00000000-0000-0000-0000-000000000000',
  'Responsive Industries Super Admin',
  'admin@responsiveindustries.com',
  'super_admin',
  true
)
on conflict (id) do update
set
  full_name = excluded.full_name,
  email = excluded.email,
  role = excluded.role,
  is_active = excluded.is_active;
