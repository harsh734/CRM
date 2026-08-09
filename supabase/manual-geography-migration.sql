-- Adds structured geography without deleting or rewriting any existing location values.
alter table public.lead_master
  add column if not exists country_code text,
  add column if not exists region_code text,
  add column if not exists city text;

comment on column public.lead_master.country is
  'Canonical country name selected from the CRM geography dataset.';
comment on column public.lead_master.country_code is
  'ISO 3166-1 alpha-2 country code used for reliable geographic filtering.';
comment on column public.lead_master.region is
  'Canonical state, province, or region name selected from the CRM geography dataset.';
comment on column public.lead_master.region_code is
  'Administrative region code within country_code.';
comment on column public.lead_master.city is
  'City or town selected from the geography dataset or explicitly entered as not listed.';
comment on column public.lead_master.location is
  'Detailed street, area, landmark, district, or legacy location text shown as Address.';

create index if not exists lead_master_country_code_idx
  on public.lead_master (country_code)
  where country_code is not null;

create index if not exists lead_master_region_code_idx
  on public.lead_master (country_code, region_code)
  where country_code is not null and region_code is not null;

create index if not exists lead_master_city_idx
  on public.lead_master (lower(city))
  where city is not null;
