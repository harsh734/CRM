-- Adds shared application and quotation/commercial tracking fields for all lead types.

alter table public.lead_master
  add column if not exists application_segment text,
  add column if not exists quotation_sent boolean not null default false,
  add column if not exists pricing_basis text,
  add column if not exists quoted_rate text,
  add column if not exists quotation_shared_by text,
  add column if not exists quotation_revision text,
  add column if not exists negotiation_status text,
  add column if not exists competitor_reference text,
  add column if not exists outcome_reason text,
  add column if not exists commercial_notes text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'lead_master_application_segment_check'
  ) then
    alter table public.lead_master
      add constraint lead_master_application_segment_check
      check (
        application_segment is null
        or application_segment in (
          'Healthcare',
          'Hospitality',
          'Education',
          'Commercial Office',
          'Retail',
          'Residential',
          'Industrial',
          'Sports',
          'Public Infrastructure',
          'Other'
        )
      );
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'lead_master_negotiation_status_check'
  ) then
    alter table public.lead_master
      add constraint lead_master_negotiation_status_check
      check (
        negotiation_status is null
        or negotiation_status in (
          'Not Started',
          'Under Discussion',
          'Revision Requested',
          'Commercially Accepted',
          'On Hold'
        )
      );
  end if;
end
$$;
