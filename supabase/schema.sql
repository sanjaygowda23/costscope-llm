-- CostScope database. Paste into the Supabase SQL editor and run once.
-- Every table has Row Level Security on and no policies, so only the service-role key
-- (used by the server routes) can read or write.

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  lines jsonb not null,
  result jsonb not null,
  pricing_version text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  email text not null,
  company text,
  role text,
  spend_band text,
  wants_call boolean not null default false,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.price_alerts (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  model_ids text[] not null,
  created_at timestamptz not null default now()
);

create table if not exists public.llm_usage (
  day date primary key,
  cost_usd numeric(12, 6) not null default 0,
  calls integer not null default 0
);

create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);
create index if not exists rate_limits_window on public.rate_limits (window_start);

alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.price_alerts enable row level security;
alter table public.llm_usage enable row level security;
alter table public.rate_limits enable row level security;

-- Reserves part of today's LLM budget. The check and the update are one statement, so two
-- requests at the same moment cannot both slip under the cap. Returns false when it would not fit.
create or replace function public.reserve_spend(p_day date, p_amount numeric, p_cap numeric)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  if p_amount < 0 then
    raise exception 'amount must not be negative';
  end if;
  insert into public.llm_usage (day) values (p_day) on conflict (day) do nothing;
  update public.llm_usage
    set cost_usd = cost_usd + p_amount, calls = calls + 1
    where day = p_day and cost_usd + p_amount <= p_cap;
  return found;
end;
$$;

-- Corrects a reservation to the real cost once the provider reports token usage.
create or replace function public.settle_spend(p_day date, p_delta numeric)
returns void
language sql
set search_path = ''
as $$
  update public.llm_usage set cost_usd = greatest(0, cost_usd + p_delta) where day = p_day;
$$;

-- Counts one hit in a fixed window. Returns true while the caller is within the limit.
create or replace function public.hit_rate_limit(p_key text, p_window_start timestamptz, p_max integer)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  hits integer;
begin
  delete from public.rate_limits where window_start < now() - interval '2 days';
  insert into public.rate_limits as r (key, window_start, count)
    values (p_key, p_window_start, 1)
    on conflict (key, window_start) do update set count = r.count + 1
    returning r.count into hits;
  return hits <= p_max;
end;
$$;

-- Stores the report and the lead together, so one can never exist without the other.
create or replace function public.save_report(
  p_slug text, p_lines jsonb, p_result jsonb, p_pricing_version text,
  p_email text, p_company text, p_role text, p_spend_band text, p_wants_call boolean, p_ip_hash text
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  new_id uuid;
begin
  insert into public.reports (slug, lines, result, pricing_version)
    values (p_slug, p_lines, p_result, p_pricing_version) returning id into new_id;
  insert into public.leads (report_id, email, company, role, spend_band, wants_call, ip_hash)
    values (new_id, p_email, p_company, p_role, p_spend_band, p_wants_call, p_ip_hash);
end;
$$;

revoke execute on function public.reserve_spend(date, numeric, numeric) from public, anon, authenticated;
revoke execute on function public.settle_spend(date, numeric) from public, anon, authenticated;
revoke execute on function public.hit_rate_limit(text, timestamptz, integer) from public, anon, authenticated;
revoke execute on function public.save_report(text, jsonb, jsonb, text, text, text, text, text, boolean, text) from public, anon, authenticated;
grant execute on function public.reserve_spend(date, numeric, numeric) to service_role;
grant execute on function public.settle_spend(date, numeric) to service_role;
grant execute on function public.hit_rate_limit(text, timestamptz, integer) to service_role;
grant execute on function public.save_report(text, jsonb, jsonb, text, text, text, text, text, boolean, text) to service_role;
grant select, insert, update, delete
  on public.reports, public.leads, public.price_alerts, public.llm_usage, public.rate_limits to service_role;

-- Supabase gives the public roles access to new tables by default. Row Level Security already
-- returns them no rows; taking the grants away as well means they cannot touch the tables at all.
revoke all
  on public.reports, public.leads, public.price_alerts, public.llm_usage, public.rate_limits
  from public, anon, authenticated;
