-- HireRight Tech · AI Interviewer
-- Run this once in the Supabase SQL editor (Dashboard → SQL Editor → New query).
-- The app talks to these tables only from the server, using the service role key,
-- so row level security is enabled with no public policies.

create extension if not exists pgcrypto;

create table if not exists public.applicants (
  id                 uuid primary key default gen_random_uuid(),
  full_name          text,
  phone              text,
  email              text,
  college            text,
  graduation_year    integer check (graduation_year between 1980 and 2100),
  city               text,
  notice_period      text,
  preferred_language text not null default 'english'
                       check (preferred_language in ('english', 'hindi')),
  notes              text,
  status             text not null default 'new',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table if not exists public.interviews (
  id                  uuid primary key default gen_random_uuid(),
  applicant_id        uuid not null references public.applicants (id) on delete cascade,
  channel             text not null check (channel in ('web', 'phone')),
  status              text not null default 'initiated',
  conversation_id     text unique,
  call_sid            text,
  started_at          timestamptz,
  duration_secs       integer,
  call_outcome        text,
  recommendation      text,
  technical_score     integer,
  communication_score integer,
  summary             text,
  call_successful     text,
  has_audio           boolean not null default false,
  data                jsonb not null default '{}'::jsonb,
  rationales          jsonb not null default '{}'::jsonb,
  transcript          jsonb not null default '[]'::jsonb,
  error               text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists interviews_applicant_id_idx on public.interviews (applicant_id);
create index if not exists interviews_created_at_idx on public.interviews (created_at desc);
create index if not exists applicants_created_at_idx on public.applicants (created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists applicants_set_updated_at on public.applicants;
create trigger applicants_set_updated_at
  before update on public.applicants
  for each row execute function public.set_updated_at();

drop trigger if exists interviews_set_updated_at on public.interviews;
create trigger interviews_set_updated_at
  before update on public.interviews
  for each row execute function public.set_updated_at();

alter table public.applicants enable row level security;
alter table public.interviews enable row level security;
