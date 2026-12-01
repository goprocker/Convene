-- Run in Supabase SQL editor
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default 'Untitled event',
  description text default '',
  date date,
  venue text default '',
  theme text default '#0b6b3a',
  std jsonb not null default '{"name":true,"email":true,"phone":false,"org":false}',
  custom jsonb not null default '[]',
  created_at timestamptz default now()
);
create table if not exists public.responses (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  answers jsonb not null,
  created_at timestamptz default now()
);
alter table public.events enable row level security;
alter table public.responses enable row level security;

-- Anyone can read an event (needed for the public form)
create policy "events public read" on public.events for select using (true);
create policy "events owner insert" on public.events for insert with check (owner = auth.uid());
create policy "events owner update" on public.events for update using (owner = auth.uid());
create policy "events owner delete" on public.events for delete using (owner = auth.uid());

-- Anyone can submit; only the event owner can read responses
create policy "responses public insert" on public.responses for insert
  with check (exists (select 1 from public.events e where e.id = event_id));
create policy "responses owner read" on public.responses for select
  using (exists (select 1 from public.events e where e.id = event_id and e.owner = auth.uid()));
alter publication supabase_realtime add table public.responses;
