-- Run this in the Supabase SQL editor to restore the missing beat columns.

alter table public.beats
  add column if not exists bpm integer,
  add column if not exists key text,
  add column if not exists price text,
  add column if not exists featured boolean not null default false,
  add column if not exists plays integer not null default 0,
  add column if not exists downloads integer not null default 0,
  add column if not exists buy_clicks integer not null default 0,
  add column if not exists created_at timestamptz not null default now();

comment on column public.beats.bpm is 'Tempo in beats per minute';
comment on column public.beats.key is 'Musical key for the beat';
comment on column public.beats.price is 'Display price for the beat';
comment on column public.beats.featured is 'Marks the beat as featured on the homepage';
