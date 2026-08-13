-- Run this after supabase_add_missing_beat_columns.sql to ensure the beats table matches the app.
-- This migration standardizes legacy column names into canonical names:
-- bmp -> bpm, prize -> price, music_key -> key, audio_url -> preview_url.

alter table public.beats
  add column if not exists cover_url text,
  add column if not exists preview_url text,
  add column if not exists updated_at timestamptz;

alter table public.beats
  alter column created_at set default now(),
  alter column updated_at set default now();

alter table public.beats
  alter column featured set default false;

alter table public.beats
  alter column plays set default 0,
  alter column downloads set default 0,
  alter column buy_clicks set default 0;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'beats' and column_name = 'bmp'
  ) then
    execute $sql$
      update public.beats
      set bpm = coalesce(
        bpm,
        nullif(regexp_replace(bmp::text, '[^0-9]', '', 'g'), '')::integer
      )
      where bpm is null
    $sql$;
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'beats' and column_name = 'prize'
  ) then
    execute 'update public.beats set price = coalesce(price, prize::text) where price is null';
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'beats' and column_name = 'music_key'
  ) then
    execute 'update public.beats set key = coalesce(key, music_key) where key is null';
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'beats' and column_name = 'audio_url'
  ) then
    execute 'update public.beats set preview_url = coalesce(preview_url, audio_url) where preview_url is null';
  end if;
end $$;

update public.beats
set featured = coalesce(featured, false),
    plays = coalesce(plays, 0),
    downloads = coalesce(downloads, 0),
   buy_clicks = coalesce(buy_clicks, 0),
   created_at = coalesce(created_at, now()),
   updated_at = coalesce(updated_at, now())
where featured is null
   or plays is null
   or downloads is null
  or buy_clicks is null
  or created_at is null
  or updated_at is null;

create index if not exists idx_beats_created_at on public.beats (created_at desc);
create index if not exists idx_beats_featured on public.beats (featured);

comment on column public.beats.cover_url is 'Public URL for the cover image';
comment on column public.beats.preview_url is 'Public URL for the beat audio preview';
comment on column public.beats.updated_at is 'Last time the beat record was updated';

-- Optional hard cleanup after validating no old consumers depend on legacy columns:
-- alter table public.beats drop column if exists bmp;
-- alter table public.beats drop column if exists prize;
-- alter table public.beats drop column if exists music_key;
-- alter table public.beats drop column if exists audio_url;
