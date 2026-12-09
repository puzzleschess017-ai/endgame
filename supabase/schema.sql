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

-- ---------------------------------------------------------------------------------------------
-- Visit counts for the owner's stats page (/admin). Only counts per day, kind and source ("instagram", ...):
-- no person, no IP address, no cookie. The website counts through the server, which calls count_event.
-- ---------------------------------------------------------------------------------------------
create table if not exists public.site_counts (
  day date not null,
  event text not null,
  source text not null,
  n integer not null default 0,
  primary key (day, event, source)
);

alter table public.site_counts enable row level security;
revoke all on public.site_counts from anon, authenticated;

create or replace function public.count_event(p_event text, p_source text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_event is null or p_event not in ('visit', 'open', 'solved', 'prompt', 'signup') then
    return;
  end if;
  if p_source is null or p_source not in ('instagram', 'tiktok', 'youtube', 'google', 'other', 'direct') then
    p_source := 'other';
  end if;
  insert into public.site_counts (day, event, source, n)
  values ((now() at time zone 'utc')::date, p_event, p_source, 1)
  on conflict (day, event, source) do update set n = public.site_counts.n + 1;
end;
$$;

revoke all on function public.count_event(text, text) from public;
grant execute on function public.count_event(text, text) to anon, authenticated;

-- Who may open the stats page: their sign-in email. Add more with an insert.
create table if not exists public.site_admins (email text primary key);
alter table public.site_admins enable row level security;
revoke all on public.site_admins from anon, authenticated;
insert into public.site_admins (email) values ('puzzleschess017@gmail.com') on conflict do nothing;

-- Everything the stats page shows, in one answer; refused for anyone who is not in site_admins.
create or replace function public.admin_overview(p_days integer default 30) returns jsonb
language plpgsql security definer set search_path = '' stable as $$
declare
  me text := lower(coalesce(auth.jwt() ->> 'email', ''));
  since date := (now() at time zone 'utc')::date - greatest(1, least(coalesce(p_days, 30), 365));
begin
  if me = '' or not exists (select 1 from public.site_admins a where lower(a.email) = me) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'counts', coalesce((
      select jsonb_agg(jsonb_build_object('day', c.day, 'event', c.event, 'source', c.source, 'n', c.n) order by c.day)
      from public.site_counts c where c.day >= since), '[]'::jsonb),
    'users', coalesce((
      select jsonb_agg(x.info order by (x.info ->> 'created_at') desc)
      from (
        select jsonb_build_object(
          'email', u.email,
          'name', p.name,
          'tier', p.tier,
          'created_at', u.created_at,
          'last_sign_in_at', u.last_sign_in_at,
          'last_active', (select max(d.updated_at) from public.user_data d where d.user_id = u.id),
          'puzzles', coalesce(act.puzzles, 0),
          'correct', coalesce(act.correct, 0),
          'wrong', coalesce(act.wrong, 0),
          'xp', coalesce((
            select case when jsonb_typeof(d.value -> 'total') = 'number' then (d.value ->> 'total')::numeric else 0 end
            from public.user_data d where d.user_id = u.id and d.key = 'ctg_xp_v1'), 0)
        ) as info
        from auth.users u
        left join public.profiles p on p.id = u.id
        left join lateral (
          select sum(case when jsonb_typeof(e.value -> 'puzzles') = 'number' then (e.value ->> 'puzzles')::numeric else 0 end) as puzzles,
                 sum(case when jsonb_typeof(e.value -> 'correct') = 'number' then (e.value ->> 'correct')::numeric else 0 end) as correct,
                 sum(case when jsonb_typeof(e.value -> 'wrong') = 'number' then (e.value ->> 'wrong')::numeric else 0 end) as wrong
          from public.user_data d, jsonb_each(case when jsonb_typeof(d.value) = 'object' then d.value else '{}'::jsonb end) e
          where d.user_id = u.id and d.key = 'ctg_activity_v1' and jsonb_typeof(e.value) = 'object'
        ) act on true
      ) x), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.admin_overview(integer) from public;
grant execute on function public.admin_overview(integer) to authenticated;
