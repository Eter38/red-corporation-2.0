-- RED CORPORATION 2.0
-- Execute no Supabase: SQL Editor > New query > cole tudo > Run.
create extension if not exists pgcrypto;

create table if not exists public.user_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  record_type text not null check (record_type in ('characters','campaigns','library','weapons','cyberware','vehicles')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists user_records_owner_type_idx
on public.user_records(user_id, record_type);

alter table public.user_records enable row level security;

drop policy if exists "Users can read own records" on public.user_records;
create policy "Users can read own records"
on public.user_records for select
using (auth.uid() = user_id);

drop policy if exists "Users can create own records" on public.user_records;
create policy "Users can create own records"
on public.user_records for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update own records" on public.user_records;
create policy "Users can update own records"
on public.user_records for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own records" on public.user_records;
create policy "Users can delete own records"
on public.user_records for delete
using (auth.uid() = user_id);

grant select, insert, update, delete on public.user_records to authenticated;
