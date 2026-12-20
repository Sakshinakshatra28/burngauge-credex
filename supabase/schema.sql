-- BurnGauge (Meterline LLM Cost Optimizer) — Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor before deploying to production.

create extension if not exists "pgcrypto";

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  company_name text,
  role text,
  monthly_spend_band text,
  created_at timestamptz not null default now()
);

create index if not exists idx_leads_email on public.leads (email);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  lead_id uuid references public.leads(id) on delete set null,
  workloads jsonb not null,
  analysis jsonb not null,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_reports_slug on public.reports (slug);

-- Lock down direct client/anon access; all reads & writes go through the Express API
-- using SUPABASE_SERVICE_ROLE_KEY so emails and company names are never exposed publicly.
alter table public.leads enable row level security;
alter table public.reports enable row level security;
