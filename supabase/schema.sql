-- Chess Tactics Guide: tables for sign-in. Paste all of this into Supabase, SQL Editor, and press Run.
-- It is safe to run more than once.

-- One row per account: the name shown and the plan ('free' or 'premium').
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  tier text not null default 'free' check (tier in ('free', 'premium')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- A signed-in person can read their own row and change their own name. Nobody can change a plan from the
-- website: that is done by hand in the Supabase Table Editor (or later by the payment provider).
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (auth.uid() = id);

drop policy if exists "change own name" on public.profiles;
create policy "change own name" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name) on public.profiles to authenticated;

-- When an account is created, make its profile with the name typed on the sign-up form.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), ''), 32))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Accounts made before this script ran get a profile too.
insert into public.profiles (id, name)
select u.id, left(coalesce(nullif(trim(u.raw_user_meta_data ->> 'name'), ''), ''), 32)
from auth.users u
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------------------------
-- Results saved on the account (daily activity, finished Woodpecker cycles, personal bests).
-- One row per kind of result per account; the page reads and writes them with the person's own sign-in.
-- ---------------------------------------------------------------------------------------------
create table if not exists public.user_data (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null check (char_length(key) <= 64),
  value jsonb not null check (pg_column_size(value) <= 200000),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.user_data enable row level security;

drop policy if exists "read own data" on public.user_data;
create policy "read own data" on public.user_data for select to authenticated using (auth.uid() = user_id);

drop policy if exists "add own data" on public.user_data;
create policy "add own data" on public.user_data for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "change own data" on public.user_data;
create policy "change own data" on public.user_data for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on public.user_data from anon, authenticated;
grant select, insert, update on public.user_data to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Which Lichess account belongs to which account ("Continue with Lichess"). Only the server reads and writes it
-- (with the service role key): nobody signed in can see or change it.
-- ---------------------------------------------------------------------------------------------
create table if not exists public.lichess_links (
  lichess_id text primary key check (char_length(lichess_id) <= 30),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  username text not null default '',
  created_at timestamptz not null default now()
);

alter table public.lichess_links enable row level security;
revoke all on public.lichess_links from anon, authenticated;

-- Visit counter of the site (server/visits.ts): totals per day only, no cookies, no IP address, nothing about a person.
-- path = page, source = where the visit came from (instagram, youtube, google, direct, internal = a click inside the
-- site...), zone = time zone of the browser (roughly the country), views = pages shown, entries = visits that started there.
-- Only the server writes here (with the service role key); nobody can read it from the website.
create table if not exists public.site_visits (
  day date not null,
  path text not null,
  source text not null,
  zone text not null,
  views integer not null default 0,
  entries integer not null default 0,
  primary key (day, path, source, zone)
);

alter table public.site_visits enable row level security;
revoke all on public.site_visits from anon, authenticated;

create or replace function public.add_site_visits(rows jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.site_visits (day, path, source, zone, views, entries)
  select (r->>'day')::date, left(r->>'path', 100), left(r->>'source', 60), left(r->>'zone', 40),
         greatest(0, (r->>'views')::int), greatest(0, (r->>'entries')::int)
  from jsonb_array_elements(rows) as r
  on conflict (day, path, source, zone) do update
    set views = public.site_visits.views + excluded.views,
        entries = public.site_visits.entries + excluded.entries;
$$;

revoke execute on function public.add_site_visits(jsonb) from public, anon, authenticated;
grant execute on function public.add_site_visits(jsonb) to service_role;
