-- Adds Closed as a terminal lead stage without changing any existing lead records.
alter type public.lead_status
  add value if not exists 'Closed' after 'Lost';
