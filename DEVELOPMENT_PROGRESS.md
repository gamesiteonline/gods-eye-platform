# Development Progress

## 2026-11-19 — first interactive Web/API foundation

The approved specification is in implementation. The runnable slice includes the responsive React operations shell; CesiumJS Earth view; dated, attributed NASA GIBS MODIS Terra imagery; fictional/demo-only API records; marker details and category-layer visibility; live WGS-84 pointer/click coordinate readout; search of supported coordinate and demo-name queries; local-browser saves for demo locations; distance/approximate-area measurements; an unknown-route recovery page; NestJS health and demo endpoints; a runtime NASA sample-tile probe; and Swagger/OpenAPI. The public manifest declares all 12 application page routes.

At live preview smoke-test time, the web shell, an unmatched SPA path, and `/manus-routes.json` returned HTTP 200. API liveness, readiness, fictional overview, `/api/v1/integrations/nasa-gibs/check`, and `/api/docs` also returned HTTP 200. The NASA GIBS sample check returned `connected`, HTTP 200, with `sampleDate: 2026-11-18` and `mode: historical`. This is a single real daily historical tile, not a live video or a claim that every scene/layer is available. The UI says `SAMPLE OK` for this server-side check; browser tile rendering may still vary. On readiness, the API explicitly reports PostgreSQL and object storage as `awaiting configuration`; the top-level status is ready for demo mode only.

Validation at that checkpoint: `corepack pnpm typecheck` passed; `corepack pnpm lint` succeeded with zero warnings; `corepack pnpm test` passed two files/four tests (NASA helper and route-manifest contracts); and `corepack pnpm build` succeeded (strict web/API typecheck, Vite production build and API compile; 2,180 modules transformed). The UI controls and Cesium rendering had not had a browser/mobile end-to-end or visual test. A clean dependency install from an empty cache had not been tested.

## Historical boundary note — before Phase 1/2 follow-up

This limitation paragraph describes the 2026-11-19 foundation checkpoint and is superseded by the implementation progress below. The application remains a development/demo build, not a production system for sensitive operational data. At that earlier checkpoint it had no login/MFA, organization/tenant isolation, PostgreSQL/PostGIS persistence, connected camera gateway, enrolled Android device, live device/drone telemetry, event history store, evidence storage, reports/export, permission-aware AI, security scanning or verified backup/restore. Other satellite catalog/search adapters, terrain/building/weather/geocoding providers, production map settings and native Android/desktop packages were not implemented. Module routes were honest status workspaces rather than complete products. The demo operator badge was not authentication and simulated fixtures never established a connected sensor.

See `TODO.md` for the complete acceptance clauses and phased delivery sequence, `plan.md` for the approved detailed specification, `ARCHITECTURE.md` for current trust boundaries, and `SECURITY.md` before connecting any service.

## Resume commands

```bash
cd /home/ubuntu/godseye
corepack pnpm install
corepack pnpm dev
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm test
corepack pnpm build
```

Vite uses the configured Web Preview port 3000 and proxies `/api` to NestJS on 3001. Demo mode uses no integration credentials. Record new command evidence after a change; do not promote unresolved outcomes in `TODO.md` to complete without evidence.

## Historical implementation record — 20 November 2026 (phase numbering superseded)

The Phase 1/2 labels below describe work recorded under the earlier plan. The approved roadmap was reordered on 3 December 2026; follow `plan.md` and `TODO.md` for the current Earth-first sequence.

### Earlier identity and PostGIS work

The existing React/Vite/Cesium web app and NestJS API were preserved. Three additive migrations are present locally and recorded in the connected Supabase project: `20261119123539_phase1_identity_spatial`, `20261120093143_saved_location_geojson_read`, and `20261120093921_definer_trigger_rpc_hardening`. They establish six RLS-enabled tables (`organizations`, `user_profiles`, `organization_memberships`, `organization_invitations`, `locations`, `audit_logs`), PostGIS point/polygon validation and a GiST index, Auth profile synchronization, first-organization administrator bootstrap, admin/operator membership and hashed verified-email invitations, database audit triggers, and a bounded authenticated GeoJSON read RPC. Trigger/event-trigger direct API execution privileges were revoked; the saved-location list remains invoker-rights and caller-RLS-scoped.

The API session endpoint reported `configured: true` and no user signed in. Readiness reported `ready` in `demo` mode, database `connected`, and object storage `awaiting configuration`. A valid-UUID anonymous saved-location read returned HTTP 401. No test users, test emails, or business data rows were created. Therefore signed-in account lifecycle, cross-organization denial and privileged-user acceptance remain untested; Phase 1 is not marked complete.

### Earlier geographic search, map layers and saved locations

The live API returned five Photon results for a non-confidential `Paris` request, with OpenStreetMap attribution. The server-side adapter validates query length, deduplicates/caches for five minutes (bounded to 200 entries), spaces provider requests, returns at most five normalized results and converts upstream failures into a generic useful error. Coordinates are parsed locally. The header persistently discloses that submitted place text goes to Photon/OpenStreetMap and coordinates remain local.

The real `/api/v1/globe/layers` endpoint returned the validated HTTPS default OSM tile base; the browser requests visible-view tiles only, keeps visible attribution and links the OSM usage policy. Supabase-backed organization locations are returned as GeoJSON through the authenticated invoker RPC and rendered with attributed selection details; map data query caches are scoped to the current user and removed on sign-out. NASA GIBS comparisons request two dated MODIS Terra scenes; the earlier 2026-11-19 server check is a single dated sample-tile probe, not visual verification of the comparison or every scene. No historical scene is labelled live.

Cesium uses request-render mode, no continuous animation timer, lower mobile resolution/render cost, and correct OSM-above-imagery layer ordering. Terrain/elevation and 3D buildings stay unavailable with an explicit Cesium ion configuration reason. No visual browser, Android-device or performance run was performed, and no two-date map-view render was visually inspected. Phase 2 remains open pending those acceptance checks and configured terrain/building providers.

### Final validation — 20 November 2026

After the Cesium effect dependency fix, the full final sequence passed in one terminal session: `corepack pnpm typecheck`; `corepack pnpm lint` with zero warnings; `corepack pnpm test` (4 files, 9 tests); and `corepack pnpm build` (Vite production bundle and API TypeScript compile). The live API smoke results and remaining Supabase advisor findings are recorded in `PHASE2_PROVIDER_VALIDATION.md` and `SECURITY.md`.

The Supabase advisor reports five generic warnings for authenticated-only `SECURITY DEFINER` functions used by organization bootstrap, verified invitation redemption and RLS helper predicates; it no longer reports anon-executable trigger routines. The functions remain restricted from `anon`; this is a reviewed limitation, not a clean security-scan claim. No production deployment, MFA, object storage, camera/device integrations, native apps, backup/restore or release is claimed.


## 2026-12-03 — resumed browser-only scope and Earth increment

The clean checkout was fast-forward refreshed from `origin/main`. Active planning text was revised toward one responsive web application and the agreed Earth-first sequence. Current incremental implementation adds Cesium demo-marker clustering, Earth full-screen/exit and global-return controls, clearer imagery sample-check state, and roadmap placeholder labels/order. A new API reference lists only routes found in the current NestJS controllers. The six-role authorization remains future work; the API still implements only its existing administrator/operator model.

The current browser-only geolocation requirement is limited to explicit foreground browser permission and user-controlled pause/revoke. No background collection or native client is promised.

### Validation after the final code changes

`corepack pnpm typecheck` passed; `corepack pnpm lint` passed with zero warnings; `corepack pnpm test` passed (5 files, 11 tests); `corepack pnpm build` passed; and `git diff --check` passed. Live Preview HTTP smoke checks returned 200 for `/`, `/manus-routes.json`, `/api/v1/health/live`, `/api/v1/health/ready` and `/api/v1/integrations/nasa-gibs/check`. The readiness response says mode `demo`, API `available`, database `awaiting configuration` and object storage `awaiting configuration`. The NASA GIBS probe returned `connected`, HTTP 200, historical sample date `2026-12-02`; this verifies one server-side sample tile only, not browser rendering or all imagery.

No visual/browser or mobile end-to-end acceptance was performed. Six-role authorization, authenticated account lifecycle and two-organization denial remain unverified; the current API role model is still administrator/operator. Unconfigured database and object storage remain blockers for live authenticated persistence. No deployment or production-readiness claim is made.

### Vercel preparation — 3 December 2026

Added a Vercel Vite static-output configuration with SPA deep-link rewriting and a single `/api/*` NestJS catch-all function. The API is initialized through shared Nest bootstrap code and is compiled with TypeScript decorator metadata into a private generated build directory, separate from the public Vite output. The production Vercel project has not been created or linked.

Validation passed: `corepack pnpm typecheck` (including the serverless handler), `corepack pnpm lint`, `corepack pnpm test` (5 files/11 tests), and `corepack pnpm build`. A local HTTP smoke through the Vercel catch-all returned 200 for API liveness and readiness while preserving `/api/v1/...` paths. Readiness still reports mode `demo`, database `unavailable`, and object storage `awaiting configuration`; these do not establish production persistence. Vercel production environment variables remain unverified. A local Vercel CLI build could not run because the CLI token is invalid; no Vercel project creation or deployment was attempted.
