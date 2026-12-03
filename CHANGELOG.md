# Changelog

## Unreleased — implementation in progress

The repository contains a pinned pnpm workspace, strict TypeScript web/API projects, lint/test/build scripts, synchronized route manifest and safe environment template. The React shell and responsive command view include the interactive Cesium globe, date-labelled historical NASA GIBS imagery, honest simulated demo records, marker/layer controls, live WGS-84 pointer/click coordinate readout, coordinate and demo-record search, local-only demo saves and distance/area measurement. Unknown paths show a route-recovery view. GIBS status is labelled `SAMPLE OK` to mean a server-side sample check—not a guarantee that every browser-rendered tile is available. An eye-inspired app/favicon/platform logo is configured. NestJS provides live/readiness endpoints, fictional demo overview, an actual NASA GIBS dated sample check at `/api/v1/integrations/nasa-gibs/check` and Swagger/OpenAPI. Setup, architecture, current trust boundaries, security limitations and complete acceptance tracking are documented.

Verification on 2026-11-19: production build and API compile succeeded; TypeScript, strict lint and tests succeeded (two test files, four cases); HTTP smoke checks reached the web, an unmatched SPA path, all 12 declared page routes via the JSON manifest, health, demo, NASA GIBS and Swagger through the port-3000 proxy. NASA's response at that time was HTTP 200 for a historical 2026-11-18 sample tile. No live camera, database, enrolled device, native app, AI-backed workflow, production authentication or production release was claimed.

## 2026-11-20 — Phase 1/2 implementation in progress

Preserved the existing React/Vite/Cesium + NestJS architecture. Added and applied three Supabase migrations for Auth-backed organization/admin/operator membership, RLS-scoped PostGIS locations, invitation and audit routines, authenticated invoker-rights GeoJSON reads, and trigger RPC grant hardening. Added saved-location DTO/service/API integration and user-scoped query-cache keys cleared on sign-out. Added bounded server-side Photon search, local coordinates, persistent external-query disclosure, configurable HTTPS OSM viewport tiles/attribution, dated NASA GIBS split comparison, map provider/error states, Cesium mobile render-cost reduction and layer-order correction. README, architecture, security, acceptance tracker and provider validation notes record current behavior and limits.

Live API smoke checks on 2026-11-20: Supabase readiness `ready/demo` with database connected; Auth configured with no signed-in user; Photon Paris search returned five attributed results; OSM layer configuration returned the HTTPS default; anonymous saved-location GET returned 401 with a valid UUID. No test account, email or business row was created. Authenticated tenant-isolation flows, visual/browser/mobile acceptance, terrain/buildings (awaiting Cesium ion configuration), MFA, backups and release remain open. Five expected Auth-only SECURITY DEFINER advisor warnings are documented; no clean security-scan claim is made.

Final sequential validation passed after fixing one Cesium effect dependency: `corepack pnpm typecheck`; `corepack pnpm lint` (zero warnings); `corepack pnpm test` (4 files / 9 tests); and `corepack pnpm build` (Vite production bundle and API TypeScript compile). No visual browser or Android-device end-to-end review was performed.


## 2026-12-03 — browser-first Earth increment

- Added a browser full-screen Earth control with an accessible return/exit path and larger touch targets.
- Added native Cesium marker clustering with a separate deterministic styling helper and unit tests.
- Exposed NASA GIBS sample-check loading/failure distinctly from actual imagery-tile availability; updated provider counts/labels.
- Reordered module placeholders to the approved Earth → authentication/security → sequential module roadmap and labels future capabilities as not implemented.
- Reconciled active documentation toward a responsive-browser-only product; no native packages are in scope.
- Validation passed after the final code changes: TypeScript typecheck, zero-warning lint, 5 test files / 11 tests, production build, and `git diff --check`. Preview HTTP smoke checks returned 200 for the app shell, route manifest, API liveness/readiness and the NASA GIBS sample-check endpoint.
- At the smoke check, readiness reported demo mode, API available, database and object storage awaiting configuration. NASA GIBS reported one connected historical sample tile dated 2026-12-02; this is not visual tile acceptance or live imagery.
- No visual/mobile end-to-end acceptance was performed. Six-role authorization, account lifecycle, tenant-isolation testing and live database/object-storage configuration remain open. This entry is implementation progress, not a completed production release.
