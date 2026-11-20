# Phase 2 provider and API validation

## Historical imagery baseline — 19 November 2026

At the first foundation checkpoint, the API's NASA GIBS sample check returned `connected`, HTTP 200, for one daily MODIS Terra tile with `sampleDate: 2026-11-18` and `mode: historical`. This was a server-side check of one dated sample tile; it did not verify browser rendering, every tile/date, the two-date comparison UI, or live imagery. See the historical section of `DEVELOPMENT_PROGRESS.md` for the command evidence.

## Application endpoint checks — 20 November 2026

Through the running Vite proxy, `GET /api/v1/globe/layers` returned the configured default `https://tile.openstreetmap.org`, status `available`, and `© OpenStreetMap contributors`. `GET /api/v1/globe/search?q=Paris` returned five real Photon / OpenStreetMap results and attribution; this was a single non-confidential place query. A saved-location read with no session and a syntactically valid UUID returned HTTP 401. A first probe with a malformed UUID correctly stopped at request validation (HTTP 400); the valid-UUID probe reached authentication. No test users, emails or business data rows were created.

The connected Supabase migration history includes the additive Phase 1 identity/spatial schema, Phase 2 `list_organization_locations` read RPC and trigger-RPC grant hardening. A read-only privilege query confirmed the list RPC is `SECURITY INVOKER`, unavailable to `anon` and executable by `authenticated`. Trigger/event-trigger routines remain attached to PostgreSQL hooks but are no longer directly executable by API roles. Supabase's security advisor reports five remaining warnings for authenticated-only `SECURITY DEFINER` functions used by organization bootstrap, verified invitation redemption and RLS predicates; their warning status is documented in `SECURITY.md`. See [Supabase authenticated SECURITY DEFINER linter guidance](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable).

## Acceptance gaps

These checks do not test account creation, actual signed-in membership, cross-organization denial, visual tile rendering, mobile browser/device usability, performance, all scenes/locations, or a rendered two-date comparison. The road endpoint configuration response does not prove OSM tiles rendered successfully in a browser. Provider availability and terms can change. Terrain/elevation and 3D buildings remain unconfigured and are reported by the app as awaiting Cesium ion setup. Do not treat these HTTP smoke checks as production approval.
