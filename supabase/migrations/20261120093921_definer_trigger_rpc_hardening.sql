-- Trigger/event-trigger routines are invoked by PostgreSQL hooks, not by client RPCs.
-- Keep their SECURITY DEFINER execution paths while removing direct API invocation grants.
revoke all on function public.sync_auth_user_profile() from public, anon, authenticated;
revoke all on function public.write_audit_log() from public, anon, authenticated;
revoke all on function public.prevent_last_organization_admin_removal() from public, anon, authenticated;
revoke all on function public.rls_auto_enable() from public, anon, authenticated;
