# GOD'S EYE — Technical Implementation Specification and Development Roadmap

**Product:** GOD'S EYE — Global Intelligence Platform<br>
**Tagline:** SEE THE WORLD. UNDERSTAND EVERYTHING.<br>
**Developer credit:** FAHAD MOHAMED<br>
**Specification status:** Pre-development; no product implementation is included in this document.<br>
**Reference date for provider facts and quoted plan prices:** 19 November 2026. Recheck prices, quotas, licensing and API availability before enabling any provider or procurement.

## 1. Product scope and non-negotiable behavior

GOD'S EYE is a geographic intelligence, authorized monitoring, asset management and analytics application. It must combine a professional interactive 3D Earth, location exploration, properly licensed satellite imagery, enrolled device/vehicle/drone telemetry, authorized camera management, incident and event operations, evidence-based analysis, reporting and administration. Delivery targets are responsive web, Android and Windows/Linux desktop. The modules in this specification preserve the full scope of the original product prompt: Global Intelligence, Location Intelligence, Satellite Intelligence, Camera Network, Device and Asset Tracking, Drone Intelligence, Intelligence Analysis, AI Intelligence Assistant, Incident Management, Live Events and Notifications, Reporting, and Administration.

All monitoring is limited to public information, properly licensed provider data, explicitly enrolled devices and authorized equipment. No access-control bypass, private camera discovery/access, covert tracking, phone-number or IMEI location lookup, unauthorized biometric identification, or hidden location sharing is permitted. Device location sharing requires clear consent, OS permission, visible active status, and user pause/revocation. Network camera discovery must be explicitly initiated by an authorized administrator and scoped to authorized networks; no internet-wide scanning.

The application must run in a visibly labelled `DEMO MODE` without external service credentials. Demo records are fictional, segregated from connected-organization data, and may not be presented as live intelligence. Every source carries a status (`connected`, `disconnected`, `awaiting configuration`, `authentication failed`, `demo mode`, or `error`) and a source mode (`live`, `historical`, `simulated`, or `unknown`). Timestamps distinguish observation/acquisition time from provider publication, platform ingestion, and display time. Satellite imagery is never labelled live. A stream, provider, device, data point or integration is described as connected only after a real connection test succeeds.

This is a complete multi-release engineering scope, not a claim that all provider integrations, native builds and production security assurances can be completed in one session. The roadmap keeps every requested module. Release notes must state what actually works, what is demo-only, what requires credentials or authorized hardware, what is not yet implemented, and what has passed tests. Do not call an unimplemented adapter a completed integration.

## 2. System architecture and trust boundaries

### 2.1 Runtime components

The initial repository is empty except for its Git metadata. Use a pnpm TypeScript monorepo. The primary runtime is:

1. `apps/web` serves the React/Vite operator UI. It calls versioned relative `/api/v1/...` HTTP endpoints and a same-origin WebSocket endpoint. It contains no camera credentials, database credentials, provider client secrets, storage secrets, or elevated auth keys.
2. `apps/api` is a NestJS service. It validates every request, authenticates the session or device credential, derives the organization and roles from trusted server context, authorizes each resource operation, writes audit records, and brokers calls to configured providers. Browser-supplied `userId`, `organizationId`, role, device identity, or permissions are never trusted as authority.
3. PostgreSQL with PostGIS is the system of record. It is a separately configured service, started locally through Docker Compose or supplied through a deployment-controlled secret. The managed Webdev database is not PostgreSQL/PostGIS and is intentionally not substituted. Until a valid database connection exists, connected-mode operations report the missing dependency; DEMO MODE is separate and clearly marked.
4. An S3-compatible object store holds evidence and report files. Database rows hold metadata, ownership, retention and object references, not large binary blobs. Camera recordings require a separately configured, authorized recording store and retention policy.
5. `services/video-gateway` later brokers configured RTSP/ONVIF inputs through MediaMTX or a compatible gateway. The browser receives only an authorized short-lived playback URL/token; it never receives RTSP URLs or camera passwords.
6. `services/telemetry` accepts authenticated, enrolled device/vehicle/drone messages, validates payloads and timestamps, rejects replay/duplicate messages, persists telemetry, evaluates geofences, and emits events.
7. `services/event-engine` correlates normalized source events, applies deterministic alert rules, and delivers authorized notifications through WebSockets. Redis/NATS are optional later transports, never the durable source of truth.
8. Provider adapters isolate satellite catalogs/raster services, geocoding, optional weather and optional AI. They expose connection status, quota/error metadata, attribution, terms URL, capture/observation time and source identity.

All external service calls originate from a server-side adapter except a documented, restricted browser-safe Cesium token or public tile endpoint that is required by Cesium's client renderer. Browser tokens must be non-secret, least-privilege, scoped to the required assets and origins where supported, quota-monitored, and never confused with secret API credentials.

### 2.2 Repository structure

```text
apps/
  web/                         React, TypeScript, Vite, Tailwind, CesiumJS operator UI
  api/                         NestJS REST/WebSocket API, auth, authorization and OpenAPI
  android/                     Capacitor Android project and explicit location-consent workflow
  desktop/                     Tauri Windows/Linux project and packaging configuration
packages/
  shared-types/                Shared TypeScript types and API/event contracts
  validation/                  Zod schemas and shared validation rules
  ui/                          Accessible design-system primitives and layout components
  map-engine/                  Cesium viewer, layer, marker, search and attribution abstractions
  shared-services/             Typed HTTP/WebSocket clients and error/status mapping
database/
  migrations/                  PostgreSQL/PostGIS DDL and forward migrations
  seeds/demo/                  Fictional, isolated demonstration records
services/
  video-gateway/               MediaMTX integration configuration and gateway adapter
  telemetry/                   Device/drone intake, deduplication and geofence evaluation
  event-engine/                Event normalization, rules and notification fan-out
  background-workers/          Reports, provider catalogue refresh and retention work
infrastructure/
  docker/                      Dockerfiles and local Compose overlays
  nginx/                       HTTPS reverse proxy and restrictive stream/API routing
  deployment/                  Self-host deployment and environment examples
docs/                          Architecture, API, security, integration and operator manuals
tests/
  unit/ integration/ api/ e2e/ security/ fixtures/
scripts/                        Migration, seed, test and release utilities
public/
  favicon.svg                  Original geometric eye mark
  manus-routes.json             Complete page-route manifest for Preview
.env.example                    Safe variable names and non-secret placeholders only
pnpm-workspace.yaml             Workspace and reviewed lifecycle-script policy
package.json                    Pinned package manager and root scripts
README.md
DEVELOPMENT_PROGRESS.md
CHANGELOG.md
TODO.md                          Created and acceptance clauses entered only after plan approval
```

Physical package boundaries may adapt to framework build needs but the responsibilities above remain separate. `apps/android` and `apps/desktop` are implementation phases, not claims that native builds already exist.

### 2.3 Service responsibilities and event contract

The web app owns presentation and user interaction. The API owns access control, persistence orchestration, audit, provider mediation and report authorization. PostgreSQL/PostGIS owns durable structured state and spatial operations. Object storage owns evidence and report binaries. MediaMTX owns authorized media protocol conversion/playback, not user authorization. Telemetry validates source identity and message signatures before persistence. The event engine receives normalized domain events, evaluates deterministic rules and routes authorized notifications. External providers remain isolated behind adapters that can be disabled independently.

A normalized event contains `eventId`, `organizationId`, `type`, `severity`, `occurredAt`, `receivedAt`, `sourceType`, `sourceId`, `sourceMode`, optional `location`, `relatedResourceIds`, `evidenceIds`, `ruleId`, `confidence`, and an explicit `simulated` boolean. Client subscription rooms are established from authenticated server identity, not client-provided organization names. Replayed or duplicate events are idempotently ignored. All user-visible times are shown in a chosen local zone with UTC available in details.

## 3. Technical stack and deployment choices

### 3.1 User-requested stack

- Frontend: React, TypeScript, Vite, Tailwind CSS, CesiumJS, Zustand for local UI state, TanStack Query for API state, React Router, Lucide icons, Recharts, Zod.
- API: Node.js, NestJS, TypeScript, REST, WebSockets, Swagger/OpenAPI.
- Data: PostgreSQL, PostGIS, UUID identifiers, migrations, GiST spatial indexes, organization isolation and database-level tenant policies where configured.
- Identity: Supabase Auth or a documented OIDC-compatible equivalent; MFA required for production operator/admin accounts. The provider performs password hashing. A demo session is not production authentication.
- Binary storage: Supabase Storage or S3-compatible storage with private-by-default objects and time-limited authorized access.
- Events: WebSockets initially; Redis or NATS only when scale/reliability warrants it.
- Video: MediaMTX gateway for authorized RTSP input and WebRTC/HLS playback; ONVIF only for devices/networks under the operator's authority.
- Mobile/desktop: Capacitor Android and Tauri Windows/Linux after API contracts stabilize.
- Hosting: Docker/Compose, HTTPS reverse proxy, environment-based runtime configuration, health/readiness endpoints, persistent database/object storage and documented backup/restore.

Pin Node/pnpm/dependencies and commit a lockfile. Configure permitted lifecycle scripts before installation. Diagnostics must be registered for TypeScript before the first application-code write. Keep ports configurable with `PORT`; local Compose may map web/API/PostGIS ports without hard-coded production URLs.

### 3.2 Development and production topologies

Development Compose contains `web`, `api`, `postgres-postgis`, optional `redis`, and optional `mediamtx`; object storage may use a local S3-compatible service in a dedicated development profile. Default local development launches only the components needed for the active phase. Demo mode must be usable with all external services stopped.

Production deployment has a TLS reverse proxy, static/UI service, API service, PostgreSQL/PostGIS on persistent encrypted storage, private object storage, provider egress controls, backups, health monitoring and optional Redis/NATS/MediaMTX. A single-machine Compose deployment is a documented small-install option, not high availability. Production database and media endpoints are private; only the gateway's authorized playback endpoint is reachable by clients. The initialized managed Webdev Server may host the app/API while PostgreSQL is configured externally. The deployed build must not require development credentials during compilation. Preview/API URLs are relative; avoid host-derived absolute browser URLs. The Preview is embedded cross-origin, so authentication cookie and frame policies must not break this environment.

### 3.3 Secret/environment contract

`.env.example` documents purpose, required phase, and whether each value is public or secret. It contains placeholders only. Application startup validates values, rejects malformed configuration, reports missing optional integrations as `awaiting configuration`, and redacts secret values from logs. Proposed names:

- Core: `NODE_ENV`, `PORT`, `WEB_ORIGIN`, `API_BASE_PATH`, `APP_MODE=demo|connected`, `LOG_LEVEL`, `DEFAULT_TIMEZONE`.
- Database/cache: `DATABASE_URL` (server secret), `REDIS_URL` (optional server secret), `DB_POOL_MAX`, `DB_SSL_MODE`.
- Authentication: `AUTH_ISSUER_URL`, `AUTH_CLIENT_ID`, `AUTH_CLIENT_SECRET` (secret), `AUTH_AUDIENCE`, `SESSION_SECRET` (secret), provider-specific Supabase/OIDC URL and client settings, `SUPABASE_SERVICE_ROLE_KEY` (server-only secret when used), MFA policy settings.
- Object storage: `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (server secrets), `S3_FORCE_PATH_STYLE`, `EVIDENCE_MAX_BYTES`.
- Cesium: `CESIUM_ION_TOKEN` is server-held when ion REST is needed; a deliberately restricted, browser-safe `VITE_CESIUM_ION_TOKEN` may be used only for client-side ion asset requests. It must never grant account administration or unrestricted uploads. Document quota and terms.
- Imagery: `NASA_GIBS_BASE_URL` (public endpoint configuration), `CDSE_BASE_URL`, `CDSE_CLIENT_ID`, `CDSE_CLIENT_SECRET` (provider credentials where the chosen API requires OAuth), `SENTINELHUB_CLIENT_ID`, `SENTINELHUB_CLIENT_SECRET`, `USGS_STAC_BASE_URL`, `IMAGERY_DOWNLOAD_MAX_BYTES`, `IMAGERY_CACHE_TTL_SECONDS`.
- Search/weather: `GEOCODER_PROVIDER`, `GEOCODER_BASE_URL`, provider credentials where required, `WEATHER_PROVIDER`, `WEATHER_API_KEY` (optional secret).
- Video/device/drone: `MEDIAMTX_API_URL`, `MEDIAMTX_API_USER`, `MEDIAMTX_API_PASSWORD`, `CAMERA_SECRET_ENCRYPTION_KEY` (secret), `DEVICE_ENROLLMENT_SIGNING_KEY` (secret), `TELEMETRY_INGEST_AUDIENCE`, `MAVLINK_ADAPTER_URL`, source-specific auth material.
- AI/notifications: `AI_PROVIDER`, `AI_API_KEY` (optional secret), `AI_MODEL`, `EMAIL_PROVIDER`, SMTP/provider secrets, `NOTIFICATION_FROM_ADDRESS`.
- Retention/ops: `LOCATION_RETENTION_DAYS`, `CAMERA_EVENT_RETENTION_DAYS`, `AUDIT_RETENTION_DAYS`, `EVIDENCE_RETENTION_DAYS`, `BACKUP_S3_BUCKET`, backup encryption/credential settings, `RATE_LIMIT_*`.

The exact list is finalized with adapters. Never expose a secret by prefixing it with `VITE_`, adding it to an Android asset bundle, writing it into source control, or returning it through a status endpoint. Startup output may show a credential's configured/not-configured state but not its value.

## 4. Imagery, mapping and third-party integration design

### 4.1 Realistic 3D Earth and layer policy

The map engine presents a CesiumJS globe with atmosphere, terrain where configured, imagery layers, optional 3D buildings and clearly attributed content. It supports rotation, tilt, zoom, global-to-region-to-city/facility camera transitions, coordinate display, country/city/address/coordinate search, layer visibility/order/opacity where supported, marker filtering, point detail panels, distance/area measurement, geofences, historical event overlays, day/night visualization, optional clouds, weather overlay and graphics/quality settings.

Do not promise street-level photorealistic detail globally. Coverage, acquisition date, resolution, terrain level of detail and buildings vary by provider and region. Display imagery source, collection/layer, capture/acquisition date or date range, resolution when supplied, coverage/source metadata, attribution text and license/terms link. If the layer is not a dated scene (for example a mosaicked basemap), state that the exact capture date may be unknown rather than inventing one. Cesium terrain and building coverage must be described as provider-dependent. Add attribution using provider-required HTML/text and ensure it remains visible on desktop and mobile.

Use provider adapters so a deployment can choose: (a) public NASA GIBS map visualizations for suitable dated thematic and natural-color visual layers; (b) Copernicus Data Space catalogue and processing services for Sentinel collections; (c) USGS Landsat STAC/COG catalog and downloads; (d) Cesium ion terrain/global imagery/3D assets under the account's terms; and (e) a separately licensed commercial source when the operator has an applicable contract. The demo cannot use a simulated layer that visually pretends to be a provider response.

### 4.2 Satellite provider assessment and choice

**NASA Earthdata GIBS — first public visualization adapter.** Official GIBS documents WMTS, WMS, TWMS and XYZ/TMS access, multiple projections, layer catalogues and time dimensions. It is well suited to rendering available NASA scientific/natural-colour visualization layers with dated requests and source attribution. It is a visualization service with predetermined products/resolutions; it is not a universal raw scene search or an instantaneous, high-resolution, live Earth camera. Adapter tasks: query/maintain capabilities and product catalog; select supported layer/projection/time; expose provider date and layer metadata; surface service failures and outdated/missing dates. Check each layer's actual temporal availability and data-specific citation. No client secret is assumed for public GIBS tiles, but provider policy, quotas and usage should be rechecked before high-volume production. [1] [2]

**Copernicus Data Space Ecosystem (CDSE) — archive catalogue and Sentinel processing adapter.** CDSE exposes catalogue services including OData/STAC/Sentinel Hub Catalog, processing through Sentinel Hub REST/OGC, and openEO for scalable workflows. Sentinel Hub supports catalogue search, rendered/process imagery, statistics and batch processing, rather than only static pre-rendered tiles. OAuth/application registration and API-specific credentials/quotas must be configured and verified server-side. The CDSE advertises free access/free tiers for some data/services, but processing tiers/quotas are limited and account-dependent; do not assume unlimited usage or quote a fixed cost without checking the account's current quota page. Sentinel-2 page states data are systematically available without charge, but product/access restrictions can apply. Attribute public/distributed source use as required, such as `Copernicus Sentinel data [Year]` and `Contains modified Copernicus Sentinel data [Year]` when adapted. Show acquisition time, product level, cloud coverage if provided, nominal resolution, AOI/coverage and processing details. Sentinel observations are archive acquisitions and cannot be presented as live video. [3] [4] [5] [6]

**USGS Landsat Collection 2 STAC — historic/global scene discovery and COG access.** USGS documents its LandsatLook STAC API as a REST catalog supporting spatial/temporal search, metadata and Cloud Optimized GeoTIFF assets. Landsat Collection 2 includes Level-1 coverage from Landsats 1–9 and Level-2/3 science products for covered mission/product ranges; acquisition, product level, processing and coverage are taken from returned metadata. Requester-pays or transfer/compute charges may apply in particular cloud delivery paths, so check the selected asset link, hosting platform and account terms before downloading at scale. The adapter performs bounded searches, limits result and download size, preserves original source/product identifiers, and records exact asset URLs and attribution. It does not convert historical scene searches into a claimed current feed. [7] [8]

**Cesium ion — optional terrain, hosted imagery and 3D content adapter.** Cesium World Terrain provides global quantized-mesh terrain, but resolution varies substantially by location; Cesium documents values ranging from sub-meter/single-meter areas to tens of meters and about a kilometre at whole-Earth coverage. Cesium ion's global imagery may include third-party commercial data (for example Bing/Google/Azure assets), and ion pricing sets plan-dependent streaming/session quotas and license terms. On the research date the pricing page showed a free Community plan for individual/personal or noncommercial evaluation and commercial plan prices beginning at US$149/month individual and US$524/month team; exact license eligibility, commercial integrations, fees, thresholds and quotas must be reconfirmed with Cesium before production procurement or distribution outside an organization's internal use. Do not bundle a token or use commercial third-party imagery without rights. Keep this provider optional; if no valid token/license exists, show a configured status and honestly identify the remaining globe imagery limitation. [9] [10]

**Selection:** implement GIBS as the first unauthenticated visualization adapter where the chosen layers/projections are compatible with Cesium's imagery provider. Implement CDSE STAC/catalogue and image processing as an authenticated server-side adapter after credentials and quota are set. Implement USGS STAC search and approved COG access as the first historical-scene search adapter. Use Cesium ion only as an optional configured provider for terrain, global imagery or 3D content. Provider choice is per deployment; no spend or account registration is authorized by this specification.

**Imagery metadata record:** provider, provider collection/layer/product ID, provider item ID, source/product URL, `acquiredAtStart`, `acquiredAtEnd`, `publishedAt` if supplied, `retrievedAt`, spatial footprint, CRS, resolution/GSD if supplied, cloud percentage if supplied, processing level, modality, attribution, license/terms URL, data mode (`historical` or `mosaic`), freshness description, provider request ID, and permitted export/retention status. Missing values are `null`/`unknown`, never fabricated. API logs redact bearer tokens and signed URLs.

### 4.3 Other external integrations and truthful status

- **Geocoding:** adapter interface accepts place/address and coordinate queries, returns provider, result label, coordinates, confidence/precision and attribution. Respect the chosen service's attribution, query volume, caching and acceptable-use rules; do not use a public demo endpoint at production scale.
- **Cameras:** administrator registers supported endpoint and facility/position, stores credentials encrypted server-side, runs a connection test, and sees `awaiting configuration`, `connected`, `authentication failed`, `disconnected`, or `error`. RTSP/ONVIF credentials are never returned to clients. MediaMTX stream paths are ACL-protected. Test camera fixtures are labeled simulator; simulated feed is not a working camera integration.
- **Devices:** one-time enrollment token, device certificate or secure OIDC/device credential; signed messages include device ID, sequence/idempotency key, timestamp, coordinates, accuracy and only explicitly permitted sensor fields. Revocation blocks future updates. Android location sharing has visible foreground disclosure and runtime permission; pause stops sharing promptly and queued messages are encrypted and bounded.
- **Drone:** read-only telemetry adapter first (manufacturer API or authorized MAVLink bridge); no universal remote flight-control surface. Bind source/operator/aircraft authorization, geofence and timestamp metadata; reject unapproved aircraft identifiers.
- **Weather:** provider and license are configured independently; timestamps and forecast-vs-observation mode are displayed. No weather layer is silently synthesized.
- **AI:** authenticated backend query plans over authorized internal records only; no direct arbitrary SQL, no cross-tenant retrieval, no unapproved external export of sensitive evidence. The model is optional. Rule-based summaries work without it. Every answer links record IDs/source dates and labels generated inferences; consequential operations require human confirmation.
- **Email/push:** optional, separate provider integration; in-app notifications remain functional without it.

## 5. Data model and database design

Use PostgreSQL UUID primary keys, UTC `timestamptz`, `created_at`/`updated_at`, actor/source fields, organization ownership, foreign keys and explicit deletion/retention policy. Use PostGIS `geography(Point,4326)` or a documented geometry type consistently and GiST indexes for spatial lookup. Store elevations/altitudes with units and reference datum. Add indexes for tenant/time/status and lookup keys. Use append-only records for audit and telemetry history unless a documented retention process archives them.

Required logical tables and core fields:

- `organizations`: UUID, name, slug, status, settings, retention profile.
- `users`: identity-provider subject UUID, normalized profile reference, enabled state, MFA/enrollment timestamps; avoid storing auth-provider passwords.
- `roles`, `permissions`, `role_permissions`, `user_roles`, `organization_members`: tenant membership, role grants, scope and grant/revocation actor/time.
- `asset_groups`, `assets`, `devices`: stable asset/device identity, type, owner reference, enrollment/authorization/revocation state, last-seen status, group, device public-key/certificate reference (not raw secret), battery when supplied.
- `telemetry`: organization, source/asset/device, observed and received timestamps, idempotency key, Point geography, altitude/accuracy/battery/signal fields, source protocol, integrity metadata, simulated flag; partition/archive policy at scale.
- `cameras`, `camera_groups`, `camera_events`: facility, Point geography, protocol/reference, encrypted credential secret reference, health/test times, gateway path reference, permissions and retention profile. No raw RTSP password in normal database query responses.
- `locations`: name, description, Point/polygon geography, tags, creator and access scope.
- `geofences`: polygon geography, rules, linked assets/devices, enabled state, hysteresis/dwell configuration and version. Store event suppression/cooldown state separately where required.
- `satellites`, `imagery_records`: provider/platform/mission, product/layer/item IDs, acquisition/publish/retrieve times, footprint geometry, resolution/units, license, attribution, metadata JSON and cache/export policy.
- `drones`, `drone_telemetry`: operator and aircraft registration/authorization, telemetry time/source, position, altitude reference, battery/signal/flight state and flight record linkage.
- `incidents`, `incident_assignments`, `incident_comments`, `incident_timeline`: organization, severity, status, assigned operator, location, descriptions and immutable action history.
- `alerts`, `notifications`, `notification_receipts`: rule/source/severity, per-user delivery, created/acknowledged time, delivery channel and idempotency key.
- `evidence`, `report_files`: private object key, hash, MIME/size, original source/time, uploader, chain-of-custody events, retention and access audit.
- `intelligence_relationships`, `analyst_notes`: typed links between authorized records, author, basis, reliability/confidence and fact-vs-inference label.
- `intelligence_reports`: reference number, report type/status, creator/operator, filters/time range, source record IDs, generated/exported times and immutable snapshot metadata.
- `integrations`: provider/type/config reference, sanitized connection state, last test, last error code, terms URL, configured-by and status timestamps. Secret values live in secret management or a dedicated encrypted secret store.
- `audit_logs`: organization/actor/session/action/resource/request correlation, outcome, timestamp, safe redacted before/after summary and originating subsystem.

Tenant-owned tables carry `organization_id` and a tenant index. Application queries always apply tenant scope. PostgreSQL row-level security (RLS) provides defence in depth: transaction-local organization and subject context set only by trusted API middleware; tenant tables use policies for select/insert/update/delete; database credentials used by the app must not have an unrestricted bypass role. Migration/maintenance roles are separate. Ensure service workers establish the same context. RLS is not claimed as effective until tests demonstrate that forged tenant IDs, pooled connection reuse and privileged roles cannot leak records. Object access policies derive organization/resource permission server-side and use short-lived URLs only after authorization.

## 6. API and realtime contract

Prefix REST with `/api/v1`. JSON request/response shapes use shared Zod schemas, UUIDs, ISO-8601 UTC timestamps, RFC7807-style error responses, cursor pagination, bounded filters and explicit request IDs. Mutating and ingestion calls use idempotency keys. All endpoints require authentication except readiness/liveness and explicitly public provider discovery metadata. OpenAPI is generated and served at a protected/documented `/api/docs` path.

Core endpoint groups (final request/response schemas are added with the implementation phase):

- `/api/v1/health/live`, `/api/v1/health/ready`, `/api/v1/openapi.json`.
- `/api/v1/auth/session`, `/api/v1/auth/logout`, `/api/v1/auth/mfa/*`, `/api/v1/auth/invitations` (or provider-owned auth redirects/callbacks).
- `/api/v1/me`, `/api/v1/organizations`, `/api/v1/organizations/:orgId/members`, `/api/v1/roles`, `/api/v1/permissions`, `/api/v1/users`.
- `/api/v1/globe/layers`, `/api/v1/globe/search`, `/api/v1/globe/feature-info`; `/api/v1/locations` CRUD and `/api/v1/locations/:id/events`.
- `/api/v1/geofences` CRUD/test and `/api/v1/geofences/:id/events`.
- `/api/v1/satellites`, `/api/v1/imagery/search`, `/api/v1/imagery/:provider/:itemId`, `/api/v1/imagery/:id/export`; support AOI, time interval, product/layer and bounded pagination. Every item carries acquisition/attribution/license metadata.
- `/api/v1/cameras` CRUD/grouping, `/api/v1/cameras/:id/test`, `/api/v1/cameras/:id/status`, `/api/v1/cameras/:id/stream-session`, `/api/v1/cameras/:id/events`, `/api/v1/camera-streams/:token`; stream tokens are short-lived and scoped. No API returns raw stream credentials.
- `/api/v1/devices` and `/api/v1/assets` CRUD/enrollment/revocation/groups; `/api/v1/devices/:id/telemetry` and `/api/v1/assets/:id/history`. Separate device-ingest route requires device credential/signature, timestamp validation, rate limit and idempotency.
- `/api/v1/drones`, `/api/v1/drones/:id/telemetry`, `/api/v1/drones/:id/flights`.
- `/api/v1/incidents` CRUD/status/assignment; `/api/v1/incidents/:id/comments`, `/timeline`, `/evidence`; evidence upload is a short-lived presigned flow and checks file size/type/hash.
- `/api/v1/events` filtered/paginated history; `/api/v1/alerts`; `/api/v1/notifications` list and `/api/v1/notifications/:id/acknowledge`.
- `/api/v1/intelligence/query`, `/api/v1/intelligence/relationships`, `/api/v1/intelligence/notes`, `/api/v1/intelligence/correlations`; AI is query-only by default and returns cited records plus inference labels.
- `/api/v1/reports` create/list/status/download; CSV and PDF exports enforce permission and record the export audit event.
- `/api/v1/integrations` sanitized status/configuration/test; `/api/v1/audit` privileged, paginated read-only audit query; `/api/v1/system` admin health/storage/backup metadata.

WebSocket: authenticated `/ws/v1/events`. Server derives organization/user rooms from validated claims and subscribes only to authorized event topics. Messages carry the normalized event envelope. Enforce message size, allowed event types, origin/session checks, reauthentication or session expiry, backpressure and reconnect cursor. Do not accept client-chosen tenant room names.

## 7. Screens, experience and design system

Desktop command view uses collapsible left module navigation, a central globe/map canvas, contextual right-hand intelligence drawer and compact top search/system health/notification/profile rail. Panels can collapse; the Earth can enter full-screen. Android uses touch-targeted sheets/bottom navigation and explicitly requested location permissions. Every implemented route provides loading, empty, error/retry, permission-denied and no-configuration states. A route manifest at `GET /manus-routes.json` lists actual application page routes and stays aligned with source.

Screens retained from the user's request: splash/brand load, login/password recovery/MFA; command dashboard and 3D globe; geographic explorer; satellite explorer/history comparison; camera list/detail/multi-view; device/asset management/history; drone monitoring; intelligence analysis/relationships; AI assistant; incidents and evidence; events and notification history; reports; users/roles/organizations; integration management; audit/security; settings. Routes may be incrementally enabled, but no visible primary action may be a dead button. Hide or disable actions with a clear permission/configuration reason.

Design is cinematic and original rather than copied from the film: deep black and midnight navy, electric cyan `#52E7F5`/ice blue for active instrumentation, subtle violet, amber warnings, red critical alerts, restrained translucent surfaces, hairline borders, coordinate ticks, deliberate technical typography and consistent Lucide icons. The logo is a geometric iris/coordinate ring with original wordmark. Keep data labels dense but readable; avoid generic rounded-card grids, gratuitous gradients, cartoon graphics, emoji and continuous motion. Use reduced-motion support, keyboard-operable controls, semantic HTML, visible focus, accessible color contrast, touch-sized mobile controls and text labels in addition to color.

## 8. Security, privacy, reliability and operational controls

- **Authentication and sessions:** production uses a configured identity provider, MFA for privileged roles, secure session expiry/revocation and CSRF protection where cookie-based. Use secure cookies on HTTPS Preview (`SameSite=None; Secure`) where cross-site embedded Preview requires them; keep local HTTP handling separate. Never set frame restrictions that prevent the authorized Preview iframe; retain appropriate production CSP and origin allowlists.
- **Authorization:** deny by default; role-based grants are combined with organization membership and resource-level checks at the API and object-storage boundary. Test negative access paths, not just successful UI hiding.
- **Secrets and encryption:** TLS for transport; encryption at rest through managed disks/KMS or documented deployment keys; encrypt camera credentials and sensitive integration values with a rotatable key; redact logs; no secrets in frontend, bundles, Git, error messages or exported reports.
- **Telemetry/location:** only enrolled assets; minimize fields; bind consent and authorization; distinguish observed and received timestamps; provide pause/revoke/deletion and retention settings; no direct tracking of personal phone identifiers.
- **Video:** isolate gateway/network; only configured endpoints; outbound egress allowlist where practical; temporary scoped playback tokens; prevent open proxies/SSRF, unsafe URL schemes and credential injection; no arbitrary remote RTSP URL from an untrusted user.
- **API:** Zod validation, output encoding, safe SQL parameters, bounded pagination/filter/file sizes, rate limits by user/device/IP, request timeouts, CORS allowlist, security headers, dependency audit and structured redacted logs. Protect provider fetches against SSRF and restrict redirect destinations.
- **Evidence/audit:** private-by-default object access; hash uploaded content; malware/file-type checks before preview; record evidence access/export and operator changes; separate immutable audit log permissions from normal operators.
- **Resilience:** readiness probes check required dependencies without leaking secrets; degraded-provider state rather than app crash; retry with bounded exponential backoff/jitter; idempotency on ingesters; dead-letter/error record for failed jobs; health and storage thresholds; database/object-store backup monitoring and restore runbook.
- **Retention:** configurable retention for telemetry, location, camera events, recordings, evidence, notifications and audit records. Legal hold and deletion precedence must be explicit before production. Avoid collecting or retaining data merely because an adapter can.
- **Security validation:** threat model includes cross-tenant leakage, forged IDs, token theft, CSRF, SSRF, XSS, SQL injection, insecure file upload, replayed telemetry, compromised device, stream URL sharing, notification leakage, prompt injection/AI data exfiltration and backup exposure. Security tests must verify controls before production readiness is claimed.

## 9. Measurable module acceptance criteria

These are behavior criteria, not promises that provider credentials or hardware already exist. An outcome that depends on credentials is considered implemented only when its real configured path has passed the specified test; an honest `awaiting configuration` flow is a valid demo-stage result but not proof of integration completion.

### M01 — Global Intelligence / 3D Earth

- Globe renders in a supported desktop browser and mobile browser, responds to rotate/tilt/zoom and can move to global, region, city and facility camera presets.
- Search accepts place/address and latitude/longitude, displays selected coordinates, handles zero results and provider errors, and avoids invented results.
- Layer panel can toggle imagery/terrain/buildings and application layers (roads, cameras, devices, vehicles, drones, incidents, geofences, weather, historical observations) when configured; selected marker opens a detail panel.
- Distance/area measurement and geofence/history overlays have observable functional results.
- Imagery source/date/attribution and source mode are visible. Historical data is never marked live; unavailable street-level/detail data is identified.
- Test: component tests for state/layers; browser interaction test for rotate/search/select/toggle/measurement; provider-adapter contract tests and a real-provider smoke test only after credentialed setup.

### M02 — Location Intelligence

- Authorized operator can search and save a named location with description and supported point/polygon, view coordinates, associated permitted assets/cameras and related events, and edit/archive with permission.
- Spatial radius/intersection query returns correct fixtures using PostGIS; unauthorized organization cannot read location.
- Test: PostGIS integration tests for point/area/distance and tenant scope; API/UI test for search/save/detail/permission denial.

### M03 — Satellite Intelligence

- Search supports provider, AOI, time window and result limit. Each real result records provider item/product, acquisition/publish/retrieve times when supplied, footprint, resolution/cloud/level when supplied, source link, attribution and terms/license. Unknown metadata remains unknown.
- Compare view compares two dated imagery sources/records without claiming they are simultaneous/live. Export is disabled unless provider terms permit and provider connection succeeds.
- With provider credentials absent, UI shows `awaiting configuration` and the DEMO MODE catalog is clearly synthetic, not a real scene.
- Test: contract fixtures for GIBS time selection, CDSE catalog/process, USGS STAC metadata and license fields; real-provider test records response and timestamp, not secret values; oversized/download-not-allowed cases are rejected.

### M04 — Camera Network

- Authorized admin can create/update/group/deactivate a registered camera with point/facility, access scope and retention configuration. Delete/deactivate is permission checked and audited.
- A configured endpoint connection test produces verified status, last-success/failure and safe diagnostic. Browser/API responses never include RTSP credentials.
- Only gateway-authenticated, scoped, short-lived stream sessions play; multi-view includes only cameras the user can view. Simulator has persistent `SIMULATED` label and cannot pass real camera integration acceptance.
- Test: RBAC CRUD tests; secret-redaction scan; URL/SSRF validation tests; MediaMTX/ONVIF integration test against owned camera fixture; unauthorized token and expired token fail.

### M05 — Device and Asset Tracking

- Authorized admin enrolls, groups, observes and revokes a company-owned/enrolled device or asset. Owner, authorization state, current/last reported location, observation time, battery and connection are shown only when reported.
- Device accepts valid authenticated telemetry once; rejects invalid signature, unauthorized/revoked device, replay, malformed coordinates and duplicate idempotency key; last-known position appears on globe.
- Android sharing requires runtime permission, visible active state and user-controlled pause/revoke. No location is transmitted after pause; offline queue is bounded and sync is idempotent.
- Test: ingest API signature/replay/authorization tests; geospatial history tests; Android permission/pause/offline tests on emulator/device; revoke then send must be denied.

### M06 — Geofencing and Drone Intelligence

- Admin saves a valid spatial geofence and assigns authorized assets. Enter/exit/dwell rule evaluates accepted telemetry, applies configured hysteresis/cooldown, emits one idempotent event per crossing and stores source/time/geometry.
- Authorized drone record shows operator, flight status, telemetry time/position, altitude with datum/units, battery/signal when supplied, flight history and geofence warning. No unsupported remote control is presented.
- Test: PostGIS boundary cases, repeated point deduplication, timing/out-of-order telemetry, authorized MAVLink/manufacturer fixture and replay protection.

### M07 — Intelligence Analysis

- Analyst can filter/time-sort events, view map/timeline/cluster, relate authorized assets/locations/incidents/evidence, add a note with author/source/reliability and distinguish verified source records from algorithmic suggestions.
- Duplicate suggestions show matching fields/rationale and never merge/delete records without operator action.
- Test: deterministic event-correlation fixtures and authorization filters; all graph nodes/edges link to existing permitted records and carry provenance.

### M08 — AI Intelligence Assistant

- Natural-language query runs only through authenticated backend tools/queries and only over current user's accessible tenant records. Answer cites record IDs and times and labels inference/suggestions separately from facts.
- Low-battery, camera failures, today's incidents, area event summary, asset history and duplicate suggestion questions return grounded data; no result means explicit no-data, not invention.
- Optional external AI is absent by default; rule-based summaries work without it. AI cannot write/resolve/notify/stream/track or export without an explicit operator-confirmed workflow.
- Test: cross-tenant authorization; prompt-injection and untrusted evidence tests; citation linkage; no-provider fallback; consequential action confirmation.

### M09 — Incident Management

- Permitted operator creates incident with severity, location, assignee, status `New`, then transitions through `Investigating`, `Escalated`, `Resolved`, `Archived`; attaches authorized cameras/devices/evidence and comments; timeline records each action/actor/time.
- State transitions enforce permission and configured transition rules. Evidence access is tenant/resource gated and audited.
- Test: transition matrix, assignment permissions, upload validation/hash, cross-tenant attachment rejection, report linkage.

### M10 — Live Events and Notifications

- Real accepted events can include camera disconnected/restored, geofence entry, device stopped reporting, low battery, drone warning, unauthorized login and storage warning. Events include severity, source mode and timestamps.
- Authorized users receive tenant/user-specific WebSocket events and paginated history; can severity-filter and acknowledge; reconnect retrieves missed events by cursor. Email is optional.
- Test: auth-bound WebSocket rooms, cross-org isolation, replay/cursor behavior, acknowledgment permission/idempotency and simulator labeling.

### M11 — Reporting and Data Export

- Permitted operator exports incident, asset, camera, geographic event, device-history, audit and intelligence-summary reports as PDF and CSV where the format applies.
- PDF carries GOD'S EYE brand, reference number, generation date, operator, relevant map/timeline, source/evidence references and report status. Each export has an authorization and audit event. CSV protects against formula injection and quotes fields.
- Test: schema/content tests for each report type, timezone/date boundary, unauthorized field omission, export size cap, file hash/download authorization, CSV formula-injection and PDF render smoke test.

### M12 — Administration, security and operations

- Authorized administrator manages organization/users/roles/permissions/integrations/devices/cameras/settings, views audit/storage/backup health and can revoke enrollment/integration access. A lower role cannot perform/admin-read restricted actions.
- Integration status is truthful and safe; no secret value appears in UI/log/API response.
- Backup/restore creates an encrypted restorable database backup and object references/files, restores into an isolated target, verifies row/file hashes and an application query, and documents recovery point/time. A successful backup command alone is not a restore test.
- Test: least-privilege/RLS matrix across two organizations, audit immutability/coverage, redaction, backup restore and dependency security scan.

### M13 — Cross-platform and release integrity

- Browser UI works at desktop/mobile breakpoints with touch/keyboard/reduced-motion and clear operational states. Native projects are not called complete until Android/Windows/Linux artifacts are actually built and smoke-tested.
- Android consent and sharing state behave as M05; native login uses configured auth and authorized features. Tauri package uses the same API contracts and does not embed server secrets.
- Production frontend/API builds pass checks; secret scan finds no committed/runtime build secret; deployment health/readiness works; DEMO MODE works with credentials unset.
- Test: production build, dependency audit, browser smoke run, Android emulator/device build/test, Windows/Linux build on supported CI runners, backup/restore and deployment smoke test. Mark unsupported targets/failed toolchain honestly.

## 10. Automated test and quality strategy

Use Vitest or Jest for TypeScript unit tests, Supertest for NestJS API tests, Testcontainers or Docker Compose for isolated PostgreSQL/PostGIS integration tests, and Playwright for key browser workflows once a meaningful UI exists. Keep tests deterministic with fictional fixtures. Provider tests use recorded schema fixtures and mock transport by default; separately tagged real-provider smoke tests run only when valid credentials and terms are available, and must never log secrets. Map tests separate Cesium interaction contracts from remote provider availability.

Required test groups: shared-schema validation; RBAC/resource authorization; tenant isolation/RLS under pooled transactions; PostGIS spatial/geofence edge cases; telemetry signature/replay/idempotency; integration status and credential redaction; file upload/storage/report authorization; report exports; WebSocket tenant rooms/reconnect; AI retrieval scoping; browser navigation/loading/empty/error/access-denied; consent/pause/revoke; production build and secret/dependency scans; backup and restore. A test outcome is documented with exact command, date, result and any blocked dependency in `DEVELOPMENT_PROGRESS.md`; do not claim a test ran if it did not.

## 11. Phase-by-phase development roadmap

Each phase is independently reviewable and must leave the application in a buildable state. The phase list is not a reduction of the product modules; later phases retain unfinished criteria explicitly.

### Phase 0 — Foundation, repository and run instructions

**Features:** workspace structure, pinned package manager, TypeScript/lint/format/test/build scripts, diagnostics, environment validation, route manifest, initial brand shell, DEMO MODE convention, progress/changelog/README, architecture/security boundaries.<br>
**Files/services:** root `package.json`, `pnpm-workspace.yaml`, `tsconfig`, `eslint`/formatter config, `.env.example`, `public/manus-routes.json`, `apps/web`, `apps/api` health skeleton, `docs/`, root progress/changelog/README. No production data service required.<br>
**Dependencies:** initialized managed Webdev resource; Node/pnpm; TypeScript diagnostics.<br>
**Completion criteria:** clean install; type/lint/test/build commands exist and work; server listens on configured `PORT`; health responds; `/manus-routes.json` is valid and matches actual route source; demo/no-credential state is explicit; no secrets committed.<br>
**Tests:** install/lockfile reproducibility, typecheck/lint/unit smoke, health and route-manifest HTTP check, secret scan.<br>
**Known limitations:** no operational product modules, provider credentials, database or native artifacts yet; do not call it a release candidate.

### Phase 1 — Brand, responsive command shell and demo records

**Features:** original eye identity/favicon; splash/login presentation without fake secure auth; responsive desktop/mobile command layout, navigation, top search/status, collapsible context panels, loading/empty/error/permission states, fictional demo source labels.<br>
**Files/services:** `apps/web/src/app`, routes/pages, design tokens, `packages/ui`, static brand files, demo fixture module.<br>
**Dependencies:** Phase 0.<br>
**Completion criteria:** every listed route is navigable or explicitly marked planned/disabled; primary visible actions do something or explain configuration/permission requirement; no demo counters imply live connectivity.<br>
**Tests:** router/keyboard/accessibility/component tests; viewport smoke tests for desktop and mobile.<br>
**Known limitations:** authentication UI is not production identity; no protected production records.

### Phase 2 — Cesium globe, map engine and geographic exploration (M01/M02 foundation)

**Features:** interactive globe, camera presets, coordinates, place/address/coordinate search adapter, layer model, marker details, distance/area tool, optional terrain/buildings, imagery attribution/time/source drawer, geofence/historical layer slots and graphics settings. Start with provider adapters and honest fallback.<br>
**Files/services:** `packages/map-engine`, web globe/search/layer components, API `/globe` and `/locations` contracts, imagery/provider metadata types.<br>
**Dependencies:** Phase 1; public map provider terms/attribution review; Cesium client token only if required and restricted.<br>
**Completion criteria:** M01's local UI criteria and M02 saved-location workflow function; map survives provider failure with an explanatory error; dated imagery always shows source metadata.<br>
**Tests:** globe interactions, provider/layer toggles, coordinate parsing, keyboard search, measurement; tagged provider smoke test if configured.<br>
**Known limitations:** high-resolution/street-level image and 3D building/terrain coverage varies; commercial ion imagery/quota may require a separate approved account; no imagery source is described as live.

### Phase 3 — PostgreSQL/PostGIS, API contracts, identity and tenancy

**Features:** NestJS modules, OpenAPI, health, migrations, normalized schema, audit, provider configuration status, user/org/role/permission model, OIDC/Supabase adapter boundary, MFA/session controls, organization authorization/RLS, PostgreSQL Compose setup.<br>
**Files/services:** `apps/api/src/{auth,organizations,authorization,audit,health}`, `packages/shared-types`, `packages/validation`, `database/migrations`, Compose services, auth/deployment docs.<br>
**Dependencies:** Phase 0 and schemas from Phases 1–2; PostGIS-capable external database; identity provider configuration to verify real login.<br>
**Completion criteria:** migrations start from empty PostGIS; seeded demo tenant is fictional; authenticated organization context is server-derived; denied role and cross-org requests return appropriate non-leaking errors; Swagger matches implemented routes.<br>
**Tests:** two-tenant RLS/authorization suite, pooled-connection tenant reset, MFA flow when provider configured, migration up/down or documented forward-only rollback strategy, secret redaction.<br>
**Known limitations:** production authentication remains provider-gated until credentials and MFA policy are provisioned; no managed PostgreSQL is included by the Webdev project.

### Phase 4 — Locations, assets, telemetry, PostGIS geofences and events (M02/M05/M06/M10)

**Features:** location CRUD/search/history; explicit asset/device enrollment/revocation; authenticated telemetry endpoint and history; battery/signal if reported; geofence create/assign/evaluate/alert; normalized event rules, websocket notifications and acknowledgment.<br>
**Files/services:** API `locations/assets/devices/telemetry/geofences/events/notifications`; `services/telemetry`, `services/event-engine`; database migration for telemetry/event/notification indexes; web location/device/event/notification routes.<br>
**Dependencies:** Phase 3 database, auth/tenant contracts and Phase 2 map.<br>
**Completion criteria:** M02, M05 server-side and M06 geofence criteria, M10 history/ack criteria pass with authorized test devices; simulated telemetry remains visibly simulated.<br>
**Tests:** signed token/device authentication, replay/idempotency, PostGIS enter/exit and border cases, hysteresis/cooldown, tenant websocket rooms, revocation and permission denial.<br>
**Known limitations:** real Android background telemetry waits for Phase 8; no device is monitored until an authorized owner enrolls it.

### Phase 5 — Incident operations, evidence, analysis and reports (M07/M09/M11)

**Features:** incident lifecycle/assignment/comments/timeline; private evidence upload/hash/access audit; geographic/timeline views and relationship records; deterministic duplicate/correlation suggestions with provenance; CSV/PDF report generation.<br>
**Files/services:** API `incidents/evidence/intelligence/reports`; storage adapter; report worker/templates; web incident/analysis/report routes; schema for assignments/comments/timeline/relationships/files.<br>
**Dependencies:** Phases 2–4; configured object storage for connected evidence/report files.<br>
**Completion criteria:** M07, M09 and M11 pass against real application records; all generated references resolve to authorized records; unauthorized evidence cannot be read/downloaded.<br>
**Tests:** state transition matrix, upload types/limits/hash, private signed URL expiry, relationship permission, duplicate fixture determinism, CSV formula injection, PDF content/audit.<br>
**Known limitations:** evidence object storage requires configured S3-compatible provider; analytical suggestions do not equal verified conclusions.

### Phase 6 — Authorized camera management and stream gateway (M04)

**Features:** camera CRUD/group/facility map and health; encrypted credentials; authorized connection test; MediaMTX adapter; scoped WebRTC playback and HLS fallback where supported; single/multi-view, camera events and retention; clearly marked simulator.<br>
**Files/services:** `services/video-gateway`, MediaMTX Compose profile, API `cameras/camera-streams`, web camera list/viewer/multi-view, camera guide and secret handling.<br>
**Dependencies:** Phase 3 auth/secret management, Phase 2 map, external MediaMTX, user-authorized camera/RTSP network endpoint, TLS/object retention choices.<br>
**Completion criteria:** M04 real-camera test passes with an authorized fixture; credentials never leave server; simulator remains distinguishable; denied/expired playback tokens fail.<br>
**Tests:** owned RTSP/ONVIF fixture, protocol test, network/SSRF/secret redaction, reconnect/offline health, per-camera RBAC, WebRTC/HLS player compatibility.<br>
**Known limitations:** unsupported vendor codecs/proprietary features/recording formats are provider-specific; recording is not assumed until storage/retention tested.

### Phase 7 — Satellite catalogue and imagery integrations (M03)

**Features:** GIBS timed-layer visualization; CDSE STAC/catalogue and Sentinel processing adapter; USGS Landsat STAC search and bounded COG metadata/access; attribution/terms, acquisition time/coverage/resolution, history comparison, connection/status and export-policy controls.<br>
**Files/services:** `apps/api/src/integrations/imagery/{gibs,cdse,usgs}`, provider env validation, web satellite explorer, migrations for provider integration and imagery records, satellite integration guide.<br>
**Dependencies:** Phase 2 map; Phase 3 provider-secret management; optional account registration and quotas; licensing and data terms confirmed by operator.<br>
**Completion criteria:** M03 metadata/status/search pass per configured provider; successful real adapter requests are recorded as test evidence; missing credentials show awaiting configuration; provider failures never become invented imagery.<br>
**Tests:** response fixtures per provider, time/coverage/product parsing, credential redaction, licensing export rule, request/download bounds; real smoke requests only after setup.<br>
**Known limitations:** archival acquisition latency, cloud cover, revisits, spatial resolution and available products vary; no real-time satellite imagery feed is provided by these archive/catalogue choices.

### Phase 8 — Capacitor Android authorized enrollment and telemetry; drone telemetry (M05/M06)

**Features:** Android authentication, explicit consent/permissions, visible foreground sharing indicator, pause/revoke, encrypted bounded offline queue, retry/backoff and battery-aware location sampling; drone/operator registration, authorized read-only MAVLink/manufacturer adapter, flight records and map.<br>
**Files/services:** `apps/android`, native permission adapters, API device enrollment/drone modules, `services/telemetry`, Android build guide, MAVLink adapter and operational docs.<br>
**Dependencies:** Phase 3 auth/device credentials; Phase 4 telemetry; Android SDK/build environment; explicitly authorized test device/drone or simulation labelled as such.<br>
**Completion criteria:** M05 native sharing criteria and M06 drone criteria pass on supported Android target/authorized telemetry fixture; revoked/paused device cannot send accepted positions.<br>
**Tests:** permission grant/deny/revoke, background/foreground behavior per Android policy, offline/reconnect/replay, battery sampling sanity, aircraft authorization, telemetry protocol validation and APK smoke install.<br>
**Known limitations:** OS/vendor background-execution constraints vary; no universal remote flight control; no real drone integration claim without an approved tested source.

### Phase 9 — Permission-aware AI, notifications, admin and operations (M08/M10/M12)

**Features:** rule-based assistant and optional LLM adapter; cited query results; explicit confirmation for consequential actions; user/role/org/admin pages; integration status; audit filters; retention controls; storage/backup monitoring and tested restore.<br>
**Files/services:** API intelligence/administration/backup modules; LLM provider adapter; AI prompt/tool policy; admin/settings UI; backup worker/runbook; security, administrator and user docs.<br>
**Dependencies:** Phases 3–5; authorized internal records; optional AI/email provider credentials; durable object/database destinations and key management.<br>
**Completion criteria:** M08, M10 and M12 criteria; rule mode works with model off; least privilege verified; encrypted backup restored in isolation with documented hash/query evidence.<br>
**Tests:** retrieval tenant scope, injection cases, source citations, human confirmation, admin RBAC, notifications, redaction, backup/restore, retention deletion and legal-hold semantics.<br>
**Known limitations:** LLM outputs remain probabilistic suggestions, not evidence; external AI use requires operator data-policy approval and credentials.

### Phase 10 — Tauri desktop, release hardening and production operations (M13)

**Features:** Windows/Linux desktop packages; responsive browser polish; final deployment topology, reverse proxy/TLS, health/readiness, monitoring, rate limits, retention, backups, restore, installation and operator/admin guides; build/release checklist and known-limits register.<br>
**Files/services:** `apps/desktop`, production Dockerfiles/Compose, `infrastructure/nginx`, deployment and desktop guides, release scripts/checklist, docs/architecture/API/security/schema/user/admin/integration manuals.<br>
**Dependencies:** stable API contracts and completed target modules; CI runners/Windows and Linux build tools; operator-owned domains/certificates/database/storage/identity/provider accounts.<br>
**Completion criteria:** production builds pass; browser plus requested platform packages are actually built and smoke-tested; security/dependency/secret tests pass; M13 and all claimed module outcomes pass; backups restore; README and progress accurately list omissions and credentials.<br>
**Tests:** clean build from lockfile; API and web integration; platform install/run; TLS/proxy/cookie/route checks; load and performance baseline; two-tenant security suite; provider real smoke tests where configured; restore drill.<br>
**Known limitations:** public hosting, commercial imagery rights, network cameras, Android distribution/signing, Windows signing, provider credentials and deployment infrastructure require operator configuration/authorization; never mark release complete for unavailable targets.

## 12. Documentation deliverables

Maintain `README.md`, `DEVELOPMENT_PROGRESS.md`, `CHANGELOG.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DEPLOYMENT_GUIDE.md`, `ANDROID_BUILD_GUIDE.md`, `DESKTOP_BUILD_GUIDE.md`, `CAMERA_INTEGRATION_GUIDE.md`, `SATELLITE_INTEGRATION_GUIDE.md`, `USER_MANUAL.md`, `ADMINISTRATOR_MANUAL.md` and this implementation specification. Explain every external dependency, status behavior, required credential, licensing review, optional cost/quota, self-host setup, supported target, test result and known limitation. Keep actual completion status and next commands so another session can resume without repeating completed work.

## 13. Provider references

[1]: https://nasa-gibs.github.io/gibs-api-docs/access-basics/ "NASA GIBS access basics and WMTS, WMS, TMS services"
[2]: https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api "NASA Earthdata GIBS API overview"
[3]: https://dataspace.copernicus.eu/analyse/apis "Copernicus Data Space Ecosystem APIs"
[4]: https://dataspace.copernicus.eu/analyse/apis/openeo-api "Copernicus Data Space openEO API and free-tier limits"
[5]: https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-2 "Copernicus Sentinel-2 mission and data collection"
[6]: https://documentation.dataspace.copernicus.eu/FAQ.html "Copernicus Data Space FAQ, attribution, account quotas and data access"
[7]: https://www.usgs.gov/landsat-missions/spatiotemporal-asset-catalog-stac "USGS Landsat STAC API"
[8]: https://www.usgs.gov/landsat-missions/landsat-collection-2 "USGS Landsat Collection 2 products and coverage"
[9]: https://cesium.com/platform/cesium-ion/pricing/ "Cesium ion current plans, usage quotas and licensing"
[10]: https://cesium.com/platform/cesium-ion/content/cesium-world-terrain/ "Cesium World Terrain coverage, resolution and attribution"
[11]: https://docs.sentinel-hub.com/api/latest/api/overview/billing/ "Sentinel Hub API quotas and subscription billing"
[12]: https://www.sentinel-hub.com/develop/api/ "Sentinel Hub API service types and capabilities"
