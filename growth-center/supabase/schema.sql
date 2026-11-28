-- CampusFest 2025 Growth Command Center — Supabase PostgreSQL Schema
-- Run this SQL in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/rcxoeqwiupnrpjnsiyae/sql/new

create table if not exists public.growth_config (
  id text primary key default 'default',
  target_override jsonb,
  sponsor_target_override jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.campaign_overrides (
  campaign_id text primary key,
  campaign_name text,
  channel text,
  target_audience text,
  objective text,
  owner_name text,
  planned_start_at text,
  planned_end_at text,
  status text not null default 'active',
  budget_cap_inr numeric not null default 0,
  added_spend_inr numeric not null default 0,
  added_leads integer not null default 0,
  added_registrations integer not null default 0,
  added_confirmed integer not null default 0,
  added_visitors integer not null default 0,
  notes text not null default '',
  is_custom boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.growth_tasks (
  id text primary key,
  title text not null,
  description text not null default '',
  campaign_id text not null,
  campaign_name text not null,
  owner_name text not null,
  deadline text not null,
  status text not null default 'todo',
  priority text not null default 'P1',
  expected_impact text not null default '',
  source text not null default 'manual',
  created_at timestamptz not null default now()
);

create table if not exists public.sponsor_opp_overrides (
  opportunity_id text primary key,
  stage text not null,
  confirmed_value_inr numeric not null default 0,
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.growth_audit_log (
  id bigserial primary key,
  timestamp timestamptz not null default now(),
  actor text not null,
  action text not null,
  detail text not null
);

alter table public.growth_config enable row level security;
alter table public.campaign_overrides enable row level security;
alter table public.growth_tasks enable row level security;
alter table public.sponsor_opp_overrides enable row level security;
alter table public.growth_audit_log enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.growth_config to anon, authenticated;
grant select, insert, update, delete on public.campaign_overrides to anon, authenticated;
grant select, insert, update, delete on public.growth_tasks to anon, authenticated;
grant select, insert, update, delete on public.sponsor_opp_overrides to anon, authenticated;
grant select, insert, update, delete on public.growth_audit_log to anon, authenticated;
grant usage, select on sequence public.growth_audit_log_id_seq to anon, authenticated;

drop policy if exists "Allow full access growth_config" on public.growth_config;
create policy "Allow full access growth_config" on public.growth_config for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow full access campaign_overrides" on public.campaign_overrides;
create policy "Allow full access campaign_overrides" on public.campaign_overrides for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow full access growth_tasks" on public.growth_tasks;
create policy "Allow full access growth_tasks" on public.growth_tasks for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow full access sponsor_opp_overrides" on public.sponsor_opp_overrides;
create policy "Allow full access sponsor_opp_overrides" on public.sponsor_opp_overrides for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow full access growth_audit_log" on public.growth_audit_log;
create policy "Allow full access growth_audit_log" on public.growth_audit_log for all to anon, authenticated using (true) with check (true);
