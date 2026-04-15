-- Quorum database schema
-- Run this in the Supabase SQL editor

create extension if not exists "pgcrypto";

-- Trips
create table if not exists trips (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  destination text not null,
  creator_email text not null,
  status      text not null default 'collecting'
                check (status in ('collecting', 'generating', 'ready')),
  created_at  timestamptz not null default now()
);

-- Participants
create table if not exists participants (
  id              uuid primary key default gen_random_uuid(),
  trip_id         uuid not null references trips(id) on delete cascade,
  name            text not null,
  arrival         timestamptz not null,
  departure       timestamptz not null,
  must_dos        text not null default '',
  hard_nos        text not null default '',
  budget          text not null check (budget in ('$', '$$', '$$$', '$$$$')),
  transportation  text not null check (transportation in ('walking', 'public-transit', 'uber-lyft', 'rental-car')),
  energy_style    text not null check (energy_style in ('early-bird', 'normal', 'night-owl')),
  submitted_at    timestamptz not null default now()
);

-- Itineraries
create table if not exists itineraries (
  id            uuid primary key default gen_random_uuid(),
  trip_id       uuid not null references trips(id) on delete cascade,
  generated_at  timestamptz not null default now(),
  content       jsonb not null
);

-- Indexes
create index if not exists participants_trip_id_idx on participants(trip_id);
create index if not exists itineraries_trip_id_idx on itineraries(trip_id);

-- RLS: allow anonymous read/write (no auth in MVP)
alter table trips enable row level security;
alter table participants enable row level security;
alter table itineraries enable row level security;

create policy "Public trips access" on trips for all using (true) with check (true);
create policy "Public participants access" on participants for all using (true) with check (true);
create policy "Public itineraries access" on itineraries for all using (true) with check (true);
