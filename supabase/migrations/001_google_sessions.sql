-- Run once in a new VetMate Supabase project. No grants to browser roles.
begin;

create table public.vetmate_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  contact_phone text check (char_length(contact_phone) <= 30),
  personal_info_saved boolean not null default false,
  requested_role text check (requested_role in ('livestock_keeper', 'vet')),
  completed_at timestamptz,
  check (completed_at is null or (length(trim(full_name)) > 0 and requested_role is not null))
);
create table public.vetmate_sessions (
  token_hash text primary key check (length(token_hash) = 64),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_session_id uuid not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index on public.vetmate_sessions(user_id);
alter table public.vetmate_profiles enable row level security;
alter table public.vetmate_sessions enable row level security;
revoke all on public.vetmate_profiles, public.vetmate_sessions from public, anon, authenticated;
grant select, insert, update on public.vetmate_profiles to service_role;
grant select, insert, update, delete on public.vetmate_sessions to service_role;

-- Privileged session lookup is callable only by the VetMate server. A provider
-- logout, deleted user, or either VetMate timeout invalidates the cookie.
create function public.vetmate_current_user(p_hash text)
returns table(user_id uuid, email text, full_name text, contact_phone text, personal_info_saved boolean, requested_role text, completed_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  return query
    select u.id, u.email::text, p.full_name, p.contact_phone, p.personal_info_saved, p.requested_role, p.completed_at
    from public.vetmate_sessions s
    join auth.sessions a on a.id = s.provider_session_id and a.user_id = s.user_id
    join auth.users u on u.id = s.user_id
    join public.vetmate_profiles p on p.user_id = u.id
    where s.token_hash = p_hash and s.created_at > now() - interval '90 days'
      and s.last_seen_at > now() - interval '30 days' and u.email_confirmed_at is not null
      and (u.banned_until is null or u.banned_until <= now())
      and (a.not_after is null or a.not_after > now());
  if found then
    update public.vetmate_sessions set last_seen_at = now()
      where token_hash = p_hash and last_seen_at < now() - interval '10 minutes';
  end if;
end;
$$;
revoke all on function public.vetmate_current_user(text) from public, anon, authenticated;
grant execute on function public.vetmate_current_user(text) to service_role;

-- Empty by default: signing in or selecting a role never grants AI access.
create table public.vetmate_chat_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_request_at timestamptz,
  usage_day date,
  requests_today integer not null default 0
);
alter table public.vetmate_chat_access enable row level security;
revoke all on public.vetmate_chat_access from public, anon, authenticated;
create function public.vetmate_reserve_chat(p_user uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.vetmate_chat_access
  set last_request_at = now(), usage_day = current_date,
      requests_today = case when usage_day = current_date then requests_today + 1 else 1 end
  where user_id = p_user
    and (last_request_at is null or last_request_at < now() - interval '10 seconds')
    and (usage_day is distinct from current_date or requests_today < 10);
  return found;
end;
$$;
revoke all on function public.vetmate_reserve_chat(uuid) from public, anon, authenticated;
grant execute on function public.vetmate_reserve_chat(uuid) to service_role;
commit;
