-- Additive, server-only one-time challenges for Google Identity Services.
begin;
create table public.vetmate_google_challenges (
  nonce_hash text primary key check (nonce_hash ~ '^[a-f0-9]{64}$'),
  csrf_hash text not null check (csrf_hash ~ '^[a-f0-9]{64}$'),
  origin text not null check (origin in ('http://localhost:3000', 'http://localhost:3001', 'https://vetmate.vercel.app')),
  expires_at timestamptz not null
);
create index on public.vetmate_google_challenges(expires_at);
alter table public.vetmate_google_challenges enable row level security;
revoke all on public.vetmate_google_challenges from public, anon, authenticated;
grant insert, delete on public.vetmate_google_challenges to service_role;

create function public.vetmate_consume_google_challenge(p_nonce_hash text, p_csrf_hash text, p_origin text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare deleted_count bigint;
begin
  delete from public.vetmate_google_challenges
  where nonce_hash = p_nonce_hash and csrf_hash = p_csrf_hash
    and origin = p_origin and expires_at > now();
  get diagnostics deleted_count = row_count;
  return deleted_count = 1;
end;
$$;
revoke all on function public.vetmate_consume_google_challenge(text,text,text) from public, anon, authenticated;
grant execute on function public.vetmate_consume_google_challenge(text,text,text) to service_role;
commit;
