-- Adds optional export-enquiry fields without changing existing lead records or RLS policies.
alter table public.lead_master
  add column if not exists export_sub_source text,
  add column if not exists export_sub_source_other text,
  add column if not exists country text,
  add column if not exists region text,
  add column if not exists quantity text,
  add column if not exists quantity_unit text,
  add column if not exists currency text,
  add column if not exists estimated_value numeric(16, 2),
  add column if not exists destination_port text,
  add column if not exists incoterm text,
  add column if not exists sample_status text,
  add column if not exists quotation_number text,
  add column if not exists quotation_date date,
  add column if not exists payment_terms text,
  add column if not exists expected_closing_date date,
  add column if not exists expected_dispatch_date date;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'lead_master_export_sub_source_check'
      and conrelid = 'public.lead_master'::regclass
  ) then
    alter table public.lead_master
      add constraint lead_master_export_sub_source_check
      check (
        export_sub_source is null
        or export_sub_source in ('Website', 'Email', 'Exhibition', 'Distributor', 'Referral', 'Direct', 'Other')
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'lead_master_estimated_value_check'
      and conrelid = 'public.lead_master'::regclass
  ) then
    alter table public.lead_master
      add constraint lead_master_estimated_value_check
      check (estimated_value is null or estimated_value >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'lead_master_sample_status_check'
      and conrelid = 'public.lead_master'::regclass
  ) then
    alter table public.lead_master
      add constraint lead_master_sample_status_check
      check (
        sample_status is null
        or sample_status in ('Not Required', 'Requested', 'Prepared', 'Sent', 'Approved')
      );
  end if;
end
$$;

create index if not exists lead_master_export_received_idx
  on public.lead_master (date_received desc, created_at desc)
  where source = 'Export';

create index if not exists lead_master_export_country_idx
  on public.lead_master (country)
  where source = 'Export' and country is not null;

create index if not exists lead_master_export_sub_source_idx
  on public.lead_master (export_sub_source)
  where source = 'Export' and export_sub_source is not null;
