-- Rate limiting for "Report this profile": the server stores a salted daily
-- hash of the sender's IP (never the raw IP) and counts recent reports with it.

alter table public.reports
  add column ip_hash text not null default '' check (char_length(ip_hash) <= 64);
create index reports_ip_created_idx on public.reports (ip_hash, created_at desc);
