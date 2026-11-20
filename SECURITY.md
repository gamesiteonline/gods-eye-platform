# Security status

## Current state — authenticated development foundation; not a production release

Phase 1 now includes server-side Supabase Auth endpoints, verified-user lookup on protected requests, HTTP-only session cookies, administrator/operator organization membership, tenant-scoped Postgres/PostGIS tables with RLS, audit triggers and secure location persistence. The session cookie defaults to `Secure; HttpOnly; SameSite=None` for HTTPS Preview/production. Browser code never receives the Supabase key; the API uses a user-scoped session client, not a service-role key. Three additive migrations are recorded in the connected Supabase project. The read-only saved-location RPC uses `SECURITY INVOKER` and retains caller RLS.

Verification deliberately created no test accounts, sent no email and inserted no test business rows. The Auth-session endpoint reports configured with no user signed in, and a valid-UUID anonymous saved-location API read returned HTTP 401. These checks do not substitute for real signup/sign-in, two-organization denial, MFA or privileged-user testing. Demo assets remain fictional and isolated. Public Photon place searches disclose their external destination; do not submit confidential locations. NASA GIBS images are historical, and a successful sample-tile check does not guarantee every scene or tile. OSM tiles are requested only for the viewed map and retain visible attribution.

Do not use this development build for sensitive or operational data, and do not point it at a real camera/device network. MFA, production monitoring, retention, private object storage, camera-stream security, telemetry enrollment and backup/restore are not implemented or tested.

## Required before production data

Before production, independently test full Supabase sign-up/email confirmation/sign-in/session expiry and two-organization isolation; privileged-role policy and MFA; production TLS, CSRF and rate-limit behavior; audited sensitive actions; secret redaction and dependency/security scans; scoped media sessions; signed/replay-resistant/revocable telemetry; private evidence storage; retention/deletion policy; monitoring and incident response; and encrypted backup with an isolated restore drill. Keep DEMO MODE separated from real records. See the approved technical specification and `TODO.md` for the full acceptance clauses.

## Supabase security-advisor note

After hardening trigger/event-trigger grants, the current advisor still reports five generic warnings for `SECURITY DEFINER` functions callable by `authenticated`: `create_organization`, the three organization/profile predicate helpers used by RLS, and `redeem_organization_invitation`. Their execution grants exclude `anon`; the functions use a fixed empty `search_path` and enforce the current authenticated identity or are required by RLS/RPC workflows. Treat these as reviewed-but-visible findings, not as a clean security scan; re-review if their bodies or grants change. The advisor's general remediation is documented at [Supabase database linter 0029](https://supabase.com/docs/guides/database/database-linter?lint=0029_anon_security_definer_function_executable) and [linter 0029 for authenticated execution](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable).
