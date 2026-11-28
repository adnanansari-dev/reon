-- Apply separately only after old deployments are fenced and rollback rehearsed.
-- Preserve data and the revocation-aware bridge. Never restore the raw 001 RPC.
begin;
revoke execute on function public.vetmate_current_user(text) from service_role;
revoke all on public.vetmate_sessions from service_role;
commit;
