-- Backward-compatible expansion after 001 and 002. Apply this BEFORE releasing
-- the RPC issuer: legacy direct INSERT and the new RPC share the same trigger.
-- No extension, scheduler, IP header, new secret or external service is needed.
-- All origins share 60 insertions per fixed one-minute window (adjacent window
-- bursts are possible) and at most 300 outstanding rows. The database controls
-- five-minute expiry. Existing unexpired 002 challenges are preserved.
-- Cleanup commits with successful inserts. Denied/rolled-back legacy inserts
-- roll back cleanup too; idle periods retain bounded rows, not growing history.
-- The RPC also commits cleanup after quota denial. Consumption from 002 stays
-- unchanged, and an application rollback to direct insertion remains supported.
begin;

create table public.vetmate_google_issuance_budget (
  singleton boolean primary key default true check (singleton),
  window_started_at timestamptz not null,
  issued integer not null default 0 check (issued between 0 and 60)
);
insert into public.vetmate_google_issuance_budget (window_started_at)
values (clock_timestamp());
alter table public.vetmate_google_issuance_budget enable row level security;
revoke all on public.vetmate_google_issuance_budget from public, anon, authenticated, service_role;

-- This trigger is the ONLY quota accountant. Neither a caller-controlled expiry
-- nor switching between INSERT and RPC can avoid the budget or outstanding cap.
create function public.vetmate_limit_google_challenge()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  budget public.vetmate_google_issuance_budget%rowtype;
  issued_at timestamptz;
  outstanding bigint;
  first_expiry timestamptz;
begin
  if new.nonce_hash is null or new.nonce_hash !~ '^[a-f0-9]{64}$'
    or new.csrf_hash is null or new.csrf_hash !~ '^[a-f0-9]{64}$'
    or new.origin is null or new.origin not in (
      'http://localhost:3000', 'http://localhost:3001', 'https://vetmate.vercel.app'
    ) then
    raise exception 'Invalid sign-in challenge.' using errcode = '22023';
  end if;

  -- All issuers lock the same permanent row, using a fresh clock after waiting.
  select * into strict budget from public.vetmate_google_issuance_budget
    where singleton = true for update;
  issued_at := clock_timestamp();

  delete from public.vetmate_google_challenges where expires_at <= issued_at;
  if budget.window_started_at <= issued_at - interval '1 minute' then
    update public.vetmate_google_issuance_budget
      set window_started_at = issued_at, issued = 0 where singleton = true
      returning * into budget;
  end if;
  if budget.issued >= 60 then
    raise exception using errcode = 'P4290', message = 'Sign-in challenge limit reached.',
      detail = greatest(1, ceil(extract(epoch from (
        budget.window_started_at + interval '1 minute' - issued_at
      )))::integer)::text;
  end if;

  select count(*), min(expires_at) into outstanding, first_expiry
    from public.vetmate_google_challenges;
  if outstanding >= 300 then
    raise exception using errcode = 'P4290', message = 'Sign-in challenge limit reached.',
      detail = least(300, greatest(1, ceil(extract(epoch from (first_expiry - issued_at)))::integer))::text;
  end if;

  new.expires_at := issued_at + interval '5 minutes';
  update public.vetmate_google_issuance_budget set issued = issued + 1 where singleton = true;
  return new;
end;
$$;

revoke all on function public.vetmate_limit_google_challenge() from public, anon, authenticated, service_role;
create trigger vetmate_google_challenge_issuance
before insert on public.vetmate_google_challenges
for each row execute function public.vetmate_limit_google_challenge();

-- 0 = issued; 1..300 = seconds until retry. The nested block rolls back the
-- failed insert and its trigger changes before translating ONLY quota errors.
create function public.vetmate_issue_google_challenge(
  p_nonce_hash text, p_csrf_hash text, p_origin text
) returns integer
language plpgsql security definer set search_path = '' as $$
declare retry_detail text;
begin
  begin
    insert into public.vetmate_google_challenges (nonce_hash, csrf_hash, origin, expires_at)
      values (p_nonce_hash, p_csrf_hash, p_origin, clock_timestamp() + interval '5 minutes');
  exception when sqlstate 'P4290' then
    get stacked diagnostics retry_detail = pg_exception_detail;
    -- Lock before cleanup, maintaining the trigger's lock order.
    perform 1 from public.vetmate_google_issuance_budget where singleton = true for update;
    delete from public.vetmate_google_challenges where expires_at <= clock_timestamp();
    return least(300, greatest(1, retry_detail::integer));
  end;
  return 0;
end;
$$;

revoke all on function public.vetmate_issue_google_challenge(text,text,text) from public, anon, authenticated;
grant execute on function public.vetmate_issue_google_challenge(text,text,text) to service_role;
-- Keep the deployed issuer working. All its inserts now fire the same trigger.
grant insert, delete on public.vetmate_google_challenges to service_role;
-- Default Supabase grants must not allow changing expiry or manipulating the
-- table/trigger. The privileged trigger and RPC perform their own internal work.
revoke update, truncate, references, trigger on public.vetmate_google_challenges from service_role;
delete from public.vetmate_google_challenges where expires_at <= clock_timestamp();
commit;
