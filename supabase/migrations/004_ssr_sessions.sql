-- Additive installation after 001-003. Legacy grants stay until 005.
begin;
create table public.vetmate_ssr_sessions (
 session_id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null, last_active_at timestamptz not null,
 revoked_at timestamptz
);
create index on public.vetmate_ssr_sessions(user_id);
alter table public.vetmate_ssr_sessions enable row level security;
revoke all on public.vetmate_ssr_sessions from public, anon, authenticated, service_role;
create table public.vetmate_ssr_revocations (
 user_id uuid primary key references auth.users(id) on delete cascade, revoked_before timestamptz not null
);
alter table public.vetmate_ssr_revocations enable row level security;
revoke all on public.vetmate_ssr_revocations from public,anon,authenticated,service_role;
create function public.vetmate_register_ssr(p_user uuid, p_session uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare started timestamptz;
begin
 perform 1 from auth.users where id=p_user for update;
 select created_at into started from auth.sessions where id=p_session and user_id=p_user
   and (not_after is null or not_after>clock_timestamp());
 if started is null or exists(select 1 from public.vetmate_ssr_revocations where user_id=p_user and started<=revoked_before) then return false; end if;
 -- Opportunistic per-user retention, under the same user lock. Never remove
 -- younger idle/revocation tombstones; old provider sessions cannot register.
 if started<=clock_timestamp()-interval '90 days' then return false; end if;
 delete from public.vetmate_ssr_sessions s where s.user_id=p_user and s.created_at<=clock_timestamp()-interval '90 days'
 and not exists(select 1 from auth.sessions a where a.id=s.session_id and a.created_at>clock_timestamp()-interval '90 days');
 insert into public.vetmate_ssr_sessions(session_id,user_id,created_at,last_active_at)
 values(p_session,p_user,started,clock_timestamp()) on conflict do nothing;
 return exists(select 1 from public.vetmate_ssr_sessions where session_id=p_session and user_id=p_user
   and revoked_at is null and created_at>clock_timestamp()-interval '90 days'
   and last_active_at>clock_timestamp()-interval '30 days');
end; $$;
create function public.vetmate_authorize_ssr(p_user uuid,p_session uuid)
returns table(user_id uuid,email text,full_name text,contact_phone text,personal_info_saved boolean,requested_role text,completed_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare s public.vetmate_ssr_sessions%rowtype; checked_at timestamptz;
begin
 -- Same lock order as registration and both logout scopes.
 perform 1 from auth.users where id=p_user for update;
 select * into s from public.vetmate_ssr_sessions where session_id=p_session and vetmate_ssr_sessions.user_id=p_user for update;
 checked_at:=clock_timestamp();
 if s.session_id is null or s.revoked_at is not null then return; end if;
 if s.created_at<=checked_at-interval '90 days' or s.last_active_at<=checked_at-interval '30 days'
 or not exists(select 1 from auth.sessions a join auth.users u on u.id=a.user_id
 where a.id=p_session and a.user_id=p_user and u.email_confirmed_at is not null
 and (u.banned_until is null or u.banned_until<=checked_at) and (a.not_after is null or a.not_after>checked_at)) then
 update public.vetmate_ssr_sessions set revoked_at=checked_at where session_id=p_session;
 return;
 end if;
 update public.vetmate_ssr_sessions set last_active_at=checked_at where session_id=p_session;
 return query select p.user_id,u.email::text,p.full_name,p.contact_phone,p.personal_info_saved,p.requested_role,p.completed_at
 from public.vetmate_profiles p join auth.users u on u.id=p.user_id where p.user_id=p_user;
end; $$;
create function public.vetmate_revoke_ssr(p_user uuid,p_session uuid,p_global boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform 1 from auth.users where id=p_user for update;
 if p_global then
 insert into public.vetmate_ssr_revocations values(p_user,clock_timestamp()) on conflict(user_id) do update set revoked_before=excluded.revoked_before;
 end if;
 delete from public.vetmate_sessions where user_id=p_user and (p_global or provider_session_id=p_session);
 update public.vetmate_ssr_sessions set revoked_at=coalesce(revoked_at,clock_timestamp())
 where user_id=p_user and (p_global or session_id=p_session);
end; $$;
revoke all on function public.vetmate_register_ssr(uuid,uuid), public.vetmate_authorize_ssr(uuid,uuid), public.vetmate_revoke_ssr(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.vetmate_register_ssr(uuid,uuid), public.vetmate_authorize_ssr(uuid,uuid), public.vetmate_revoke_ssr(uuid,uuid,boolean) to service_role;
-- Wrap legacy authorization without changing its signature or grants. This
-- bridge is required even on rollback: never restore the unguarded 001 function.
alter function public.vetmate_current_user(text) rename to vetmate_legacy_current_user;
revoke all on function public.vetmate_legacy_current_user(text) from public,anon,authenticated,service_role;
create function public.vetmate_current_user(p_hash text)
returns table(user_id uuid,email text,full_name text,contact_phone text,personal_info_saved boolean,requested_role text,completed_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare owner_id uuid; provider_id uuid; started timestamptz;
begin
 select s.user_id,s.provider_session_id,a.created_at into owner_id,provider_id,started
 from public.vetmate_sessions s join auth.sessions a on a.id=s.provider_session_id and a.user_id=s.user_id where s.token_hash=p_hash;
 if owner_id is null or started<=clock_timestamp()-interval '90 days' then return; end if;
 perform 1 from auth.users where id=owner_id for update;
 if exists(select 1 from public.vetmate_ssr_revocations r where r.user_id=owner_id and started<=r.revoked_before) then return; end if;
 if exists(select 1 from public.vetmate_ssr_sessions s where s.session_id=provider_id)
 and not exists(select 1 from public.vetmate_authorize_ssr(owner_id,provider_id)) then return; end if;
 return query select * from public.vetmate_legacy_current_user(p_hash);
end; $$;
revoke all on function public.vetmate_current_user(text) from public,anon,authenticated;
grant execute on function public.vetmate_current_user(text) to service_role;
-- Optional owner-run maintenance; no scheduler or paid service required.
create function public.vetmate_prune_ssr_sessions() returns integer
language plpgsql set search_path='' as $$
declare removed integer;
begin
 delete from public.vetmate_ssr_sessions s where s.session_id in (
 select x.session_id from public.vetmate_ssr_sessions x
 where x.created_at<=clock_timestamp()-interval '90 days'
 and not exists(select 1 from auth.sessions a where a.id=x.session_id and a.created_at>clock_timestamp()-interval '90 days') limit 1000);
 get diagnostics removed=row_count; return removed;
end; $$;
revoke all on function public.vetmate_prune_ssr_sessions() from public,anon,authenticated,service_role;
commit;
