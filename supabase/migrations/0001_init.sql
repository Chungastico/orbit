-- Orbit initial schema
create extension if not exists pgcrypto;

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 80),
  company text not null default '' check (char_length(company) <= 80),
  job_title text not null default '' check (char_length(job_title) <= 80),
  linkedin_url text not null check (linkedin_url ~ '^https://([a-z]{2,3}\.)?linkedin\.com/in/[A-Za-z0-9_\-%]+/?$'),
  avatar_url text check (avatar_url is null or avatar_url ~ '^https://'),
  interests text[] not null default '{}' check (cardinality(interests) <= 10),
  industry text check (industry is null or char_length(industry) <= 40),
  looking_for text[] not null default '{}' check (
    cardinality(looking_for) <= 5
    and looking_for <@ array['hiring','job_seeking','investing','fundraising','partnerships','mentoring','learning','selling','buying']::text[]
  ),
  availability text not null default 'open' check (availability in ('open','busy','away')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.presence_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  network_id text not null,
  room_id text check (room_id is null or room_id ~ '^[A-Z0-9]{4,8}$'),
  last_seen timestamptz not null default now(),
  expires_at timestamptz not null,
  is_visible boolean not null default true
);
create index presence_sessions_room_idx on public.presence_sessions (room_id);
create index presence_sessions_network_idx on public.presence_sessions (network_id);
create index presence_sessions_expires_idx on public.presence_sessions (expires_at);

create table public.encounters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  encountered_user_id uuid not null references auth.users(id) on delete cascade,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  unique (user_id, encountered_user_id),
  check (user_id <> encountered_user_id)
);
create index encounters_user_idx on public.encounters (user_id, last_seen desc);

-- Same-scope helper: true if `other` has a visible, non-expired session in the same
-- scope (room if set, else network) as auth.uid().
create or replace function public.orbit_same_scope(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.presence_sessions me
    join public.presence_sessions o on o.user_id = other
    where me.user_id = auth.uid()
      and me.expires_at > now()
      and o.expires_at > now()
      and o.is_visible
      and me.is_visible
      and (
        (me.room_id is not null and o.room_id = me.room_id)
        or (me.room_id is null and o.room_id is null and o.network_id = me.network_id)
      )
  );
$$;
revoke all on function public.orbit_same_scope(uuid) from public;
grant execute on function public.orbit_same_scope(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.presence_sessions enable row level security;
alter table public.encounters enable row level security;

create policy profiles_owner_select on public.profiles for select to authenticated using (user_id = auth.uid());
create policy profiles_owner_insert on public.profiles for insert to authenticated with check (user_id = auth.uid());
create policy profiles_owner_update on public.profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy profiles_owner_delete on public.profiles for delete to authenticated using (user_id = auth.uid());
create policy profiles_scope_select on public.profiles for select to authenticated using (public.orbit_same_scope(user_id));

create policy presence_owner_all on public.presence_sessions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy presence_scope_select on public.presence_sessions for select to authenticated
  using (public.orbit_same_scope(user_id));

create policy encounters_owner_select on public.encounters for select to authenticated using (user_id = auth.uid());
create policy encounters_owner_delete on public.encounters for delete to authenticated using (user_id = auth.uid());

-- Realtime
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.presence_sessions;
  end if;
end $$;
