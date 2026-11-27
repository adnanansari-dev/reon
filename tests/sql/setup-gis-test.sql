-- FREE LOCAL TEST SETUP ONLY; connect to postgres on 127.0.0.1 as local admin.
-- No Supabase key is needed. Intentionally fails if the test DB already exists.
\set ON_ERROR_STOP on
do $$
begin
  if inet_server_addr() is null or inet_server_addr() not in ('127.0.0.1'::inet, '::1'::inet)
    or current_database() <> 'postgres' then
    raise exception 'Setup is restricted to local PostgreSQL/postgres.';
  end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
end;
$$;
create database vetmate_day022_test;
\connect vetmate_day022_test
grant usage on schema public to anon, authenticated, service_role;
