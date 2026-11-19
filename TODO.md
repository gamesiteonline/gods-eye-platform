# GOD'S EYE — Delivery TODO

This list records product outcomes and their acceptance conditions from the approved specification and original product brief. Items remain open until evidence demonstrates the complete outcome. Demo/simulator behavior does not satisfy a real-provider, real-camera, enrolled-device, security, platform-build, or backup/restore requirement unless the criterion explicitly permits demo mode.

## 1. Original branding, responsive command experience, and honest demo mode

- [ ] Create original GOD'S EYE identity: professional geometric eye-inspired intelligence symbol, application logo, favicon, splash screen, login background, application icon, and loading animation. Include brand text `GOD'S EYE`, `GLOBAL INTELLIGENCE PLATFORM`, `SEE THE WORLD. UNDERSTAND EVERYTHING.` and developer credit `FAHAD MOHAMED`.
- [ ] Implement premium cinematic/futuristic/professional design with deep black and midnight navy, electric cyan and ice-blue highlights, subtle violet accents, red critical alerts, amber warnings, restrained translucent glass panels, thin glowing borders, smooth transitions, technical typography, sophisticated visualizations and consistent Lucide icons. Create original components, not a copy of the film UI.
- [ ] Avoid generic admin dashboard templates, excessive rounded cards, cartoon graphics, unnecessary gradients, oversized empty spaces, emoji as icons, inaccessible contrast, continuous gratuitous motion and dead primary buttons.
- [ ] Implement a full-screen desktop command layout with left sidebar, central globe, right contextual intelligence panel, top search, system health, notifications, profile, collapsible panels and globe full-screen mode. Adapt Android/mobile to touch and smaller screens rather than shrinking the desktop layout. Provide configurable graphics settings.
- [ ] Implement splash, login, password recovery and two-factor authentication screens, then all requested application modules with working navigation and loading, empty, error/retry and permission-denied states. Never present a mock login as secure production authentication.
- [ ] Provide a usable, clearly labelled `DEMO MODE` without external credentials, with fictional non-personal locations, simulated asset telemetry, simulated camera feeds, sample incidents, notifications, satellite demonstration records only where licensed, sample reports and analysis. Keep demo data separate from real organization records. Simulated data is never labelled live; connection status must accurately show Connected, Disconnected, Awaiting configuration, Authentication failed, Demo mode, or error as appropriate.
- [ ] Maintain `README.md`, `DEVELOPMENT_PROGRESS.md`, `CHANGELOG.md`, known limitations, current completion evidence and exact resume commands. Never claim an external service is connected, a feature is tested, or a release is complete without evidence.

## 2. Global Intelligence — interactive 3D Earth

- [ ] Build a full-screen interactive CesiumJS 3D Earth with realistic, properly attributed imagery; atmospheric rendering; configurable terrain; smooth rotation/zoom; country/city/place search; coordinates; day/night visualization; optional cloud layers; and configurable graphics settings.
- [ ] Support smooth navigation across global, regional, city and facility views. Display current coordinates, geographic search results, provider attribution, imagery capture/acquisition dates and data mode. Never call historical imagery live; disclose missing/unavailable street-level detail and provider coverage limits.
- [ ] Provide selectable layers for satellite imagery, terrain, roads, buildings, cameras, devices, vehicles, drones, incidents, geofences, weather and historical observations. Layers can be enabled/disabled; any enabled marker opens a detailed information panel. Support distance and area measurement, location information panels, geographic navigation, marker filtering and geofence/history overlays.
- [ ] Separate imagery/provider adapters from UI. Record provider/layer/item identity, observation/acquisition and retrieval time, coverage, resolution when available, attribution and licensing. Do not invent an imagery date, resolution, current view, or provider response.
- [ ] Acceptance: on desktop and supported mobile browser, globe renders, rotates, tilts/zooms, navigates to global/regional/city/facility camera presets, displays coordinates, searches an address/place and coordinates, toggles available layers, opens marker details, measures distance/area and gives useful no-result/provider-error behavior. Image source/date/attribution/mode is visible whenever imagery appears.

## 3. Location Intelligence

- [ ] Search places, addresses and coordinates; display location information; save locations with names/descriptions; show associated authorized devices/cameras; create geographic zones; measure distances/areas; review location events; display historical records and records associated with the location.
- [ ] Use PostGIS for geographic queries. Provide map-linked location detail and authorization-aware related-asset lookups.
- [ ] Acceptance: permitted operator can create, edit, save and archive a location; supported point/polygon searches and spatial radius/intersection queries return correct results; authorized associated devices/cameras/events show with source/time; another organization or insufficiently privileged user is denied by the API.

## 4. Satellite Intelligence

- [ ] Implement configurable, separately attributable providers including NASA Earthdata GIBS, Copernicus Data Space and USGS Landsat where supported; provide an adapter/configuration point for other properly licensed imagery. Document account registration, API credentials, usage quotas/costs, coverage, product limitations, attribution and license requirements.
- [ ] Browse available imagery, select geographic areas, search historical observations, show acquisition dates, image metadata, resolution/coverage when supplied, source/collection/product, provider attribution and licensing, compare historical images, manage layers, and download only permitted imagery.
- [ ] Distinguish actual satellite imagery from simulated demonstrations. Never invent a live satellite feed, date, resolution, coverage, imagery availability or provider status. Leave UI/integration status at awaiting configuration when credentials are absent. Export is disabled unless provider/terms allow it and a real configured request succeeds.
- [ ] Acceptance: provider/AOI/time search produces provider-linked real records with available acquisition/publish/retrieval times, footprint, resolution/cloud/product metadata, source URL and applicable attribution/terms; unknown metadata is explicitly unknown. Historical comparison uses dated records, not claims of simultaneous/live capture. Contract tests cover GIBS time selection, CDSE catalogue/process and USGS STAC metadata; real integration tests run only after credentials/terms are configured.

## 5. Authorized Camera Network

- [ ] Register, edit, group, deactivate and (permission permitting) delete authorized cameras. Store facility, coordinates, health, online/offline state, supported protocol, access permissions and retention settings. Maintain camera event history.
- [ ] Support configured RTSP ingestion through a backend-secure gateway, compatible ONVIF integration, WebRTC playback and HLS fallback where compatible. Provide camera preview, full-screen view, multi-camera layout and recording playback only where a real supported recording implementation exists.
- [ ] Camera credentials and private RTSP URLs never appear in the browser, logs, normal API responses or reports. Use authenticated gateway playback and scoped short-lived stream sessions. Provide connection test, status and safe error states. Never call a camera connected until a real connection test passes.
- [ ] Include an explicitly labelled camera simulator for development/demo. It must not pass real camera acceptance.
- [ ] Acceptance: authorized admin CRUD/grouping is permission checked and audited; configured camera returns a verifiable connection-test status/last test; real owned camera streams through gateway only when tested; unauthorized/expired stream token fails; credentials are not leaked; simulator always displays `SIMULATED`.

## 6. Authorized device and asset tracking, Android companion

- [ ] Support enrolled Android/company-owned devices, registered vehicles, GPS trackers and authorized IoT equipment. Record device identity, owner, authorization state, current/last-reported location, report time, battery and connection only when available, history, map, grouping, geofence events and revocation.
- [ ] Implement an Android companion that requests explicit OS permissions, clearly shows active location sharing, allows pause/revocation, authenticates to the backend, sends authorized updates, handles disconnection, safely retries failed synchronization and avoids excessive battery use. Do not implement hidden tracking or unauthorized phone-number/IMEI location discovery.
- [ ] Device enrollment must use a controlled one-time enrollment or equivalent authenticated provisioning flow; credentials are revocable. Telemetry is validated, timestamped and idempotent; an offline queue is bounded/encrypted and cannot continue sending after pause/revoke.
- [ ] Acceptance: valid enrolled device report appears on map/history; invalid/revoked/replayed/duplicate telemetry is rejected; authorized geofence crossings are available to event system; Android permission denial is respected; sharing indicator is visible; pausing stops transmission; sync after outage does not duplicate records; no personal device is tracked without explicit enrollment and consent.

## 7. Drone intelligence and geofencing

- [ ] Register drone and operator; display flight status, authorized GPS telemetry, altitude/units/reference, battery, signal, flight history, map visualization, geofence warnings and flight records.
- [ ] Integrate appropriate manufacturer APIs or compatible authorized telemetry protocols such as MAVLink where credentials/equipment exist. Focus first on monitoring and visualization; do not imply universal remote flight control.
- [ ] Geofence uses valid PostGIS geometry, linked authorized assets and configurable enter/exit/dwell/cooldown behavior. Events are source-attributed and idempotent.
- [ ] Acceptance: registered, authorized aircraft telemetry renders with received/observed timestamps and known metrics; unapproved aircraft/source, replay and malformed updates are rejected; configured geofence crossing produces one correctly timed event and warning; simulator data remains explicitly simulated.

## 8. Intelligence analysis and AI assistant

- [ ] Implement event analysis, timeline visualization, relationship graphs, geographic event clustering, evidence organization, historical comparison, duplicate-event detection, pattern analysis, incident correlation, source-reliability indicators and analyst notes.
- [ ] Allow operators to relate authorized assets, locations, events and reports. Distinguish verified evidence from algorithmic suggestions; duplicate suggestions include their basis and do not silently merge/delete records.
- [ ] Provide natural-language questions about only the current operator's authorized records, including camera connection failures, today's incidents, low-battery enrolled devices, events in a selected geographic area, incident reports, selected registered asset history and duplicate incident records.
- [ ] AI uses authenticated backend queries, respects permissions, cites internal record IDs/timestamps, does not invent information, distinguishes facts from suggestions and requires operator approval for consequential actions. Provide offline deterministic/rule-based capabilities without an external AI API. Do not let a model issue arbitrary SQL, bypass permissions, expose evidence, or execute unapproved actions.
- [ ] Acceptance: deterministic timeline/correlation/relationship views resolve to authorized source records; suggestions carry provenance and confidence; AI answers return citations, explicit no-data when empty, and inference labels; cross-organization requests return no inaccessible data; prompt injection/untrusted evidence cannot broaden query scope; model-unconfigured rule-based mode works.

## 9. Incident Management

- [ ] Create incidents; assign severity and responsible operators; attach evidence, locations, related cameras/devices; add comments; maintain a timeline; transition status; resolve and generate reports.
- [ ] Preserve states `New`, `Investigating`, `Escalated`, `Resolved`, and `Archived`. Record actor, timestamp and allowed transition for each change. Evidence is private by default and access is audited.
- [ ] Acceptance: permitted operator creates and assigns incident, attaches authorized evidence/resources and comments, transitions through allowed states, resolves/archives, and sees an accurate incident timeline/report. Unauthorized cross-tenant attachments and status changes are denied.

## 10. Live events and notifications

- [ ] Emit/capture events for camera disconnected/restored, enrolled device entering geofence/stopping reports/low battery, drone warnings, unauthorized login and storage warnings as applicable. Use WebSockets or suitable realtime event transport.
- [ ] Provide in-app notifications, history, severity filtering, acknowledgement, timestamps, user-specific notification routing and optional email. Events must derive from real sources when labelled live and retain source mode/time.
- [ ] Acceptance: authenticated user receives only authorized tenant/user events, filters/acknowledges them, reconnects from a cursor without silent gaps/duplicates, sees severity and source timestamps; unauthorized room subscription is rejected; optional email can be unconfigured without breaking in-app alerts; all demo events remain labeled simulated.

## 11. Reporting and export

- [ ] Provide PDF and CSV exports for incident, asset, camera, geographic event, device history, audit and intelligence summary reports where applicable. Include GOD'S EYE branding, unique report reference, generation date, responsible operator, relevant map, event timeline, source/evidence references and report status.
- [ ] Acceptance: authorized user can create/download reports; exports are built from authorized stored records and reflect accurate timezone/date range/source metadata; PDF includes required brand/reference/date/operator/map/timeline/source/evidence/status; CSV is correctly escaped and protected against spreadsheet formula injection; exports are size-limited, access-controlled, and audit-logged.

## 12. Administration, authentication, security and audit

- [ ] Implement organization/user management, roles, permissions, membership, integrations, device/camera management, system configuration, audit logs, storage monitoring, backup configuration and security settings.
- [ ] Implement MFA, RBAC, resource-level permissions, organization isolation, secure sessions, password hashing only through configured identity provider, TLS, secure secret management, audit logging, API rate limiting, device enrollment/revocation, secure streaming, retention, backup/restore, input validation and dependency security checks.
- [ ] Use privacy-first access limited to authorized assets/cameras/devices. Never trust browser-supplied IDs/roles/organization claims. No secrets in frontend, Android packages, public repositories, log lines or client responses. Camera and provider secrets stay server-side.
- [ ] Acceptance: two-organization authorization tests prove insufficient roles and forged IDs cannot access data; database tenant rules are tested under connection pooling; MFA operates for privileged production users when configured; integration secrets are redacted; audit captures important operator actions; rate limits/validation reject abuse; backup and restoration are tested in isolation with integrity verification; dependency/security checks pass before a production claim.

## 13. Database, APIs, infrastructure, cross-platform release and documentation

- [ ] PostgreSQL/PostGIS normalized UUID-keyed schema/migrations and appropriate indexes for organizations, users, roles, permissions, user_roles, organization_members, devices, assets, asset_groups, telemetry, cameras, camera_groups, camera_events, locations, geofences, satellites, imagery_records, drones, drone_telemetry, incidents, incident_assignments, alerts, notifications, evidence, intelligence_reports, report_files, integrations and audit_logs. Add timestamps/ownership; geographic GiST indexes; tenant isolation/RLS where applicable; fictional demonstration seed data without real personal information.
- [ ] Build structured versioned API endpoints for auth/users/organizations/permissions/globe/locations/cameras/camera-streams/devices/assets/telemetry/geofences/satellites/imagery/drones/incidents/alerts/intelligence/reports/notifications/integrations/audit. Implement authentication/authorization, input validation, pagination/filtering, error handling, Swagger/OpenAPI, rate limiting, secure logging and sanitization.
- [ ] Document Docker/Compose, TLS/reverse proxy, environment config, self-host/cloud deployment, backups, external dependencies and credentials. Do not put secrets in browser code, APK, or public repo. If a service needs a key, provide adapter/configuration/status/validation/docs without inventing the key.
- [ ] Implement responsive web app, Capacitor Android project with appropriate native permissions, Tauri Windows/Linux builds where supported, and a mobile-first experience. Do not claim APK/desktop packages exist until built and smoke-tested.
- [ ] Required documentation: `README.md`, `DEVELOPMENT_PROGRESS.md`, `CHANGELOG.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DEPLOYMENT_GUIDE.md`, `ANDROID_BUILD_GUIDE.md`, `DESKTOP_BUILD_GUIDE.md`, `CAMERA_INTEGRATION_GUIDE.md`, `SATELLITE_INTEGRATION_GUIDE.md`, `USER_MANUAL.md`, `ADMINISTRATOR_MANUAL.md`.
- [ ] Acceptance: administrator can create organization/users; unauthorized role cannot access restricted data; globe/search/locations work; authorized camera registration works and actual stream succeeds only with compatible configured hardware; enrolled Android consent location appears on Earth; geofence notification can be acknowledged; incident/evidence/report/audit flows work; supported browser and Android app authenticate; demo mode works without integration credentials; backup restore is verified; production build passes tests and contains no secrets. Record exact supported desktop/mobile platforms and blockers.
- [ ] Automated tests include unit, integration, API, database isolation, UI, enrollment, stream gateway, geofence, backup/restore, performance and security scans. Run relevant tests at every implementation phase; inspect and fix errors; don't ignore TypeScript failures; do not remove working features without reason; do not leave primary buttons inert or security-critical TODOs.

## 14. Phased outcomes and tracked implementation order

- [ ] Phase 0 — Foundation: pnpm workspace, locked dependencies, lint/type/test/build scripts, diagnostics, route manifest, safe environment schema, branded app shell, demo-mode convention, API health, progress/changelog/readme. Outcome: reproducible clean install/build, server health, valid synchronized route manifest, no secrets.
- [ ] Phase 1 — Branding and command UI: logo/favicon/splash, responsive navigation, desktop/mobile shells, login/recovery/MFA integration points, loading/empty/error/denial/configuration states and demo organization fixtures. Outcome: coherent responsive interface; no dead primary action; no fake secure login.
- [ ] Phase 2 — Earth and geographic explorer: CesiumJS globe, search, coordinates, layers, attribution/date labels, marker detail, measurements, place save and PostGIS spatial-query contracts. Outcome: M01/M02 interaction criteria; map provider errors are honest.
- [ ] Phase 3 — Backend/data/auth: Postgres/PostGIS Compose, migrations, tenant isolation, auth/MFA adapter, REST/WebSocket foundation, OpenAPI, audit, validation and tests. Outcome: M12/API criteria; forbidden cross-tenant access is rejected.
- [ ] Phase 4 — Assets/telemetry/geofence/events: enrollment/revocation, telemetry, history, geofence evaluation, WebSocket notifications and acknowledgements. Outcome: M05/M06/M10 backend tests pass; simulation is labeled.
- [ ] Phase 5 — Incidents/evidence/analysis/reports: authorized storage, incident state workflow, evidence, timeline/relationships, analyst suggestions, PDF/CSV. Outcome: M07/M09/M11 criteria pass.
- [ ] Phase 6 — Cameras: secure credentials/gateway, camera CRUD/status, RTSP/ONVIF test against authorized equipment, WebRTC/HLS and multi-view. Outcome: M04 real integration criteria pass; simulator cannot satisfy real integration.
- [ ] Phase 7 — Satellite adapters: GIBS, CDSE, USGS Landsat catalogues and metadata, historical comparison, attribution, terms and bounded exports. Outcome: M03 criteria and real configured smoke test pass for every claimed provider.
- [ ] Phase 8 — Android/drone: Capacitor consent/pause/revoke/offline-safe sharing, device history, authorized read-only drone telemetry. Outcome: native consent and authorized telemetry tested on available target/hardware.
- [ ] Phase 9 — AI/admin/operations: permission-aware assistant and rule fallback, admin/org/role/settings, audit/retention, optional notifications, tested encrypted backup/restore. Outcome: M08/M10/M12 security, citation, admin and restore criteria pass.
- [ ] Phase 10 — Desktop/release: Tauri Windows/Linux packaging, deployment/reverse proxy/TLS/hardening, platform builds, performance/security/dependency checks, manuals and release checklist. Outcome: only verified modules/platforms are declared release-ready; limitations and setup requirements are explicit.

## 15. Development-session rules

Before any code change, inspect this project and preserve working/concurrent work. Do not reinitialize the existing project. Complete approved plan first (this document), then keep TODO status current. After each outcome, run relevant tests/build, examine failures, fix them, and update `DEVELOPMENT_PROGRESS.md`. If provider credentials/hardware are absent, implement the adapter/configuration/status path and continue independent modules. Never invent API keys or services. If work spans sessions, write exact completed outcomes, test commands/results, blockers and next commands. Save intended changes to the canonical project remote/checkpoint workflow; a local working-tree change alone is not a delivered checkpoint.
