# Development Progress

## 2026-11-19 — first interactive Web/API foundation

The approved specification is in implementation. The current runnable slice includes the responsive React operations shell; CesiumJS Earth view; dated, attributed NASA GIBS MODIS Terra imagery; fictional/demo-only API records; marker details and category-layer visibility; live WGS-84 pointer/click coordinate readout; search of supported coordinate and demo-name queries; local-browser saves for demo locations; distance/approximate-area measurements; an unknown-route recovery page; NestJS health and demo endpoints; a runtime NASA sample-tile probe; and Swagger/OpenAPI. The public manifest declares all 12 application page routes.

At live preview smoke-test time, the web shell, an unmatched SPA path, and `/manus-routes.json` returned HTTP 200. API liveness, readiness, fictional overview, `/api/v1/integrations/nasa-gibs/check`, and `/api/docs` also returned HTTP 200. The NASA GIBS sample check returned `connected`, HTTP 200, with `sampleDate: 2026-11-18` and `mode: historical`. This is a single real daily historical tile, not a live video or a claim that every scene/layer is available. The UI says `SAMPLE OK` for this server-side check; browser tile rendering may still vary. On readiness, the API explicitly reports PostgreSQL and object storage as `awaiting configuration`; the top-level status is ready for demo mode only.

Validation completed against the current source: `corepack pnpm typecheck` passed; `corepack pnpm lint` succeeded with zero warnings; `corepack pnpm test` passed two files/four tests (NASA helper and route-manifest contracts); and `corepack pnpm build` succeeded (strict web/API typecheck, Vite production build and API compile; 2,180 modules transformed). The UI controls and Cesium rendering have not yet had a browser/mobile end-to-end or visual test. A clean dependency install from an empty cache has not been tested.

## Boundaries and open work

This is not production-ready and must not receive sensitive operational data. It has no production login/MFA, organization/tenant isolation, PostgreSQL/PostGIS persistence, connected camera gateway, enrolled Android device, live device/drone telemetry, event history store, evidence storage, reports/export, permission-aware AI, security scanning or verified backup/restore. Other satellite catalog/search adapters, terrain/building/weather/geocoding providers, production map settings and native Android/desktop packages are not implemented. Most module routes are honest status workspaces rather than complete products. The demo operator badge is not authentication and simulated fixtures never establish a connected sensor.

See `TODO.md` for the complete acceptance clauses and phased delivery sequence, `plan.md` for the approved detailed specification, `ARCHITECTURE.md` for the current trust boundaries, and `SECURITY.md` before connecting any service.

## Resume commands

```bash
cd /home/ubuntu/godseye
corepack pnpm install
corepack pnpm dev
corepack pnpm typecheck
corepack pnpm test
corepack pnpm lint
corepack pnpm build
```

Vite uses the configured Web Preview port 3000 and proxies `/api` to NestJS on 3001. Demo mode uses no integration credentials. Record new command evidence after a change; do not promote unresolved outcomes in `TODO.md` to complete without evidence.
