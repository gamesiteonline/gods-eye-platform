# Architecture (current foundation)

## Runtime layout

- `apps/web` is the browser interface. React Router provides module routes; TanStack Query reads relative `/api/...` paths; CesiumJS renders the Earth, dated NASA GIBS scenes, configured OSM viewport tiles, and fictional/demo or provider/user-saved markers. Authenticated organization/location query keys are scoped by user, and private caches are removed on sign-out.
- `apps/api` is the NestJS service. It provides health/readiness, demo records, a server-side NASA sample-tile check, a bounded Photon adapter, browser-safe OSM configuration, Supabase Auth/session operations and authorized organization/location APIs. Vite on port 3000 proxies `/api` to the API on port 3001.
- `supabase/migrations` contains additive DDL for six RLS-protected tables, PostGIS indexes/validation, organization/auth/audit routines, and the invoker-rights saved-location GeoJSON reader. The externally connected project tracks the same migrations.
- `packages/` and `services/` are reserved workspace boundaries for shared contracts and ingestion/event workers. They are not yet populated with production services.

## Data and source semantics

The demo endpoint marks its records `sourceMode: simulated`. Simulated records are not evidence and do not indicate a connected device or camera. Photon is queried only after a user-submitted, non-confidential place query; coordinate parsing remains local, and results are capped/cached/paced and attributed. OSM tile URLs are HTTPS-validated server configuration; only visible viewport requests are made and tile/usage attribution remains visible. NASA imagery is a dated historical MODIS Terra source. Its readiness check probes one sample tile, not every view/date and not a live feed. Saved locations are explicit PostGIS writes made through a caller-authenticated organization endpoint; their creator/source/attribution metadata is retained.

## Phase 1 identity and tenant boundary

Supabase Auth sessions are held in an HTTP-only cookie and revalidated by the API using the user's session JWT. The server-side Supabase client uses the user context; it does not require a browser-exposed service-role key. Organization membership and administrator checks are enforced by API methods and RLS. The first verified account can bootstrap one organization as its administrator; one-time operator invitations store only a token hash, expire within seven days and require a verified matching email. Audit rows are written by database triggers. Location geometry is SRID 4326 with validity constraints and GiST index. The Phase 2 reader function is `SECURITY INVOKER`, authenticated-only and capped at 100; it does not bypass caller RLS.

## Trust and release boundary

The demo profile and fictional markers remain separate from real authorized data. Supabase readiness is configured in the current development environment, but no test user, email or business row was created; full auth and two-organization denial tests remain open. Five Supabase advisor warnings persist for intentionally authenticated-only `SECURITY DEFINER` functions needed by the bootstrap/invitation flows and RLS predicates. MFA, object storage, cameras, device/drone enrollment, weather/geofence layers, production rate-limit/security scanning, retention and backup/restore are not release-complete. Terrain and 3D buildings require operator-configured Cesium ion content and currently report awaiting configuration. See `SECURITY.md`, `DEVELOPMENT_PROGRESS.md` and `TODO.md` before using sensitive data.
