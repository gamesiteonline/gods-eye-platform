# GOD'S EYE — Delivery TODO

This list records product outcomes and their acceptance conditions from the approved specification and original product brief. Items remain open until evidence demonstrates the complete outcome. Demo/simulator behavior does not satisfy a real-provider, real-camera, enrolled-device, security, browser-release, or backup/restore requirement unless the criterion explicitly permits demo mode.

## 1. Original branding, responsive command experience, and honest demo mode

- [ ] Create original GOD'S EYE identity: professional geometric eye-inspired intelligence symbol, application logo, favicon, splash screen, login background, application icon, and loading animation. Include brand text `GOD'S EYE`, `GLOBAL INTELLIGENCE PLATFORM`, `SEE THE WORLD. UNDERSTAND EVERYTHING.` and developer credit `FAHAD MOHAMED`.
- [ ] Implement premium cinematic/futuristic/professional design with deep black and midnight navy, electric cyan and ice-blue highlights, subtle violet accents, red critical alerts, amber warnings, restrained translucent glass panels, thin glowing borders, smooth transitions, technical typography, sophisticated visualizations and consistent Lucide icons. Create original components, not a copy of the film UI.
- [ ] Avoid generic admin dashboard templates, excessive rounded cards, cartoon graphics, unnecessary gradients, oversized empty spaces, emoji as icons, inaccessible contrast, continuous gratuitous motion and dead primary buttons.
- [ ] Implement a full-screen desktop command layout with left sidebar, central globe, right contextual intelligence panel, top search, system health, notifications, profile, collapsible panels and globe full-screen mode. Adapt mobile browsers to touch controls and smaller screens. Browser location is foreground-only, explicitly consented, and pauseable/revocable; no native app or background tracking. Provide configurable graphics settings.
- [ ] Implement splash, login, password recovery and two-factor authentication screens, then all requested application modules with working navigation and loading, empty, error/retry and permission-denied states. Never present a mock login as secure production authentication.
- [ ] Provide a usable, clearly labelled `DEMO MODE` without external credentials, with fictional non-personal locations, simulated asset telemetry, simulated camera feeds, sample incidents, notifications, satellite demonstration records only where licensed, sample reports and analysis. Keep demo data separate from real organization records. Simulated data is never labelled live; connection status must accurately show Connected, Disconnected, Awaiting configuration, Authentication failed, Demo mode, or error as appropriate.
- [ ] Maintain `README.md`, `DEVELOPMENT_PROGRESS.md`, `CHANGELOG.md`, known limitations, current completion evidence and exact resume commands. Never claim an external service is connected, a feature is tested, or a release is complete without evidence.

## 2. Global Intelligence — interactive 3D Earth

- [ ] Improve the existing full-screen interactive CesiumJS 3D Earth without replacing the current application architecture or removing working functionality. Preserve NASA GIBS imagery and its attribution; maintain smooth rotation/zoom, global/regional/city/facility navigation, coordinates, day/night visualization, optional cloud layers and configurable graphics settings.
- [ ] Implement geographic place/address search using a real, switchable server-side provider. Search is user-submitted, bounded, attributed and error-aware; show when queries are sent to Photon/OpenStreetMap; never invent results, query private/confidential content, expose API credentials in frontend code, or present provider failure as a match. Keep coordinate parsing local and avoid public-provider autocomplete/bulk search.
- [ ] Add the attributed OpenStreetMap road-map layer only for tiles in the active viewport; honor HTTPS, Referer and caching behavior, show visible `© OpenStreetMap contributors` attribution, and do not prefetch, bulk-download or package tiles. Add configurable terrain/elevation and available 3D-building providers; until a real provider credential/configuration is supplied and tested, show an explicit `awaiting configuration` reason and do not simulate terrain/buildings.
- [ ] Improve location selection and information panels, including provider-backed search results and authorized PostGIS-saved locations. Add historical imagery comparison using two dated NASA GIBS scenes, clearly preserve acquisition date/source/mode/attribution and never label historical imagery live. Keep configurable imagery and application layers.
- [ ] Separate imagery/provider adapters from UI. Record provider/layer/item identity, observation/acquisition and retrieval time, coverage, resolution when available, attribution and licensing. Do not invent an imagery date, resolution, current view, or provider response.
- [ ] Acceptance: across desktop, tablet and mobile browsers, the existing globe renders, rotates, tilts/zooms and navigates to global/regional/city/facility views; geographic provider search and local coordinate search display real results or useful no-result/provider-error feedback; available layers toggle and selection opens location detail; distance/area tools work; two dated GIBS scenes compare; and every imagery view preserves source/date/attribution/mode. Terrain/buildings are counted as complete only after real configured-source tests. No simulated record or unconfigured provider is described as live.

## 3. Location Intelligence

- [ ] Search places, addresses and coordinates; display location information; save locations with names/descriptions; show associated authorized devices/cameras; create geographic zones; measure distances/areas; review location events; display historical records and records associated with the location.
- [ ] Use PostgreSQL/PostGIS migrations for organization-scoped geographic queries and location persistence. Provide map-linked location details and authorization-aware related-asset lookups. Keep DEMO MODE records segregated and usable without provider/database credentials.
- [ ] Acceptance: permitted operator can create, edit, save and archive a location; supported point/polygon searches and spatial radius/intersection queries return correct results; authorized associated devices/cameras/events show with source/time; another organization or insufficiently privileged user is denied by the API.

## 4. Authorized Camera Network

- [ ] Register, edit, group, deactivate and (permission permitting) delete authorized cameras. Store facility, coordinates, health, online/offline state, supported protocol, access permissions and retention settings. Maintain camera event history.
- [ ] Support configured RTSP ingestion through a backend-secure gateway, compatible ONVIF integration, WebRTC playback and HLS fallback where compatible. Provide camera preview, full-screen view, multi-camera layout and recording playback only where a real supported recording implementation exists.
- [ ] Camera credentials and private RTSP URLs never appear in the browser, logs, normal API responses or reports. Use authenticated gateway playback and scoped short-lived stream sessions. Provide connection test, status and safe error states. Never call a camera connected until a real connection test passes.
- [ ] Include an explicitly labelled camera simulator for development/demo. It must not pass real camera acceptance.
- [ ] Acceptance: authorized admin CRUD/grouping is permission checked and audited; configured camera returns a verifiable connection-test status/last test; real owned camera streams through gateway only when tested; unauthorized/expired stream token fails; credentials are not leaked; simulator always displays `SIMULATED`.

## 5. Authorized device and asset tracking (browser-only client)

- [ ] Support explicitly enrolled/company-owned devices, registered vehicles, GPS trackers and authorized IoT equipment. Record device identity, owner, authorization state, current/last-reported location, report time, battery and connection only when available, history, map, grouping, geofence events and revocation.
- [ ] Use browser geolocation only while the page is foregrounded, after explicit browser permission and user consent; show sharing state and provide pause/revoke. Do not promise background collection or develop native clients. Do not implement hidden tracking or unauthorized phone-number/IMEI location discovery.
- [ ] Device enrollment must use a controlled one-time enrollment or equivalent authenticated provisioning flow; credentials are revocable. Telemetry is validated, timestamped and idempotent; an offline queue is bounded/encrypted and cannot continue sending after pause/revoke.
- [ ] Acceptance: valid enrolled device report appears on map/history; invalid/revoked/replayed/duplicate telemetry is rejected; authorized geofence crossings are available to event system; browser geolocation denial is respected; sharing indicator is visible; pausing stops transmission; sync after outage does not duplicate records; no personal device is tracked without explicit enrollment and consent.

## 6. Drone intelligence and geofencing

- [ ] Register drone and operator; display flight status, authorized GPS telemetry, altitude/units/reference, battery, signal, flight history, map visualization, geofence warnings and flight records.
- [ ] Integrate appropriate manufacturer APIs or compatible authorized telemetry protocols such as MAVLink where credentials/equipment exist. Focus first on monitoring and visualization; do not imply universal remote flight control.
- [ ] Geofence uses valid PostGIS geometry, linked authorized assets and configurable enter/exit/dwell/cooldown behavior. Events are source-attributed and idempotent.
- [ ] Acceptance: registered, authorized aircraft telemetry renders with received/observed timestamps and known metrics; unapproved aircraft/source, replay and malformed updates are rejected; configured geofence crossing produces one correctly timed event and warning; simulator data remains explicitly simulated.

## 7. Satellite Intelligence

- [ ] Implement configurable, separately attributable providers including NASA Earthdata GIBS, Copernicus Data Space and USGS Landsat where supported; provide an adapter/configuration point for other properly licensed imagery. Document account registration, API credentials, usage quotas/costs, coverage, product limitations, attribution and license requirements.
- [ ] Browse available imagery, select geographic areas, search historical observations, show acquisition dates, image metadata, resolution/coverage when supplied, source/collection/product, provider attribution and licensing, compare historical images, manage layers, and download only permitted imagery.
- [ ] Distinguish actual satellite imagery from simulated demonstrations. Never invent a live satellite feed, date, resolution, coverage, imagery availability or provider status. Leave UI/integration status at awaiting configuration when credentials are absent. Export is disabled unless provider/terms allow it and a real configured request succeeds.
- [ ] Acceptance: provider/AOI/time search produces provider-linked real records with available acquisition/publish/retrieval times, footprint, resolution/cloud/product metadata, source URL and applicable attribution/terms; unknown metadata is explicitly unknown. Historical comparison uses dated records, not claims of simultaneous/live capture. Contract tests cover GIBS time selection, CDSE catalogue/process and USGS STAC metadata; real integration tests run only after credentials/terms are configured.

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

## 12. Authentication, organization security and audit

- [ ] Implement secure user and organization management with the configured authentication provider; provide six roles—Super Administrator, Organization Administrator, Operations Manager, Intelligence Analyst, Security Operator and Viewer—with organization membership and role-scoped operations. Never trust browser-supplied user, role, organization or permission fields.
- [ ] Implement MFA, RBAC, resource-level permissions, organization isolation backed by database RLS, secure sessions, password hashing only through the configured identity provider, TLS, secure secret management, append-only audit logging, API rate limiting, device enrollment/revocation, secure streaming, retention, backup/restore, input validation and dependency security checks.
- [ ] Use privacy-first access limited to authorized assets/cameras/devices. Never trust browser-supplied IDs/roles/organization claims. No secrets in frontend, browser bundles, public repositories, log lines or client responses. Camera and provider secrets stay server-side.
- [ ] Acceptance: two-organization authorization tests prove insufficient roles and forged IDs cannot access data; database tenant rules are tested under connection pooling; MFA operates for privileged production users when configured; integration secrets are redacted; audit captures important operator actions; rate limits/validation reject abuse; backup and restoration are tested in isolation with integrity verification; dependency/security checks pass before a production claim.

## 13. Database, APIs, infrastructure, responsive browser release and documentation

- [ ] PostgreSQL/PostGIS normalized UUID-keyed, committed and repeatable migrations for organizations, users, roles, permissions, user_roles, organization_members, devices, assets, asset_groups, telemetry, cameras, camera_groups, camera_events, locations, geofences, satellites, imagery_records, drones, drone_telemetry, incidents, incident_assignments, alerts, notifications, evidence, intelligence_reports, report_files, integrations and audit_logs. Add timestamps/ownership; geographic GiST indexes; tested tenant isolation/RLS; fictional demonstration seed data without real personal information. Use the existing external Supabase project, not the managed Webdev MySQL service.
- [ ] Build structured versioned API endpoints for auth/users/organizations/permissions/globe/locations/cameras/camera-streams/devices/assets/telemetry/geofences/satellites/imagery/drones/incidents/alerts/intelligence/reports/notifications/integrations/audit. Implement authentication/authorization, input validation, pagination/filtering, error handling, Swagger/OpenAPI, rate limiting, secure logging and sanitization.
- [ ] Document Docker/Compose, TLS/reverse proxy, environment config, self-host/cloud deployment, backups, external dependencies and credentials. Do not put secrets in browser code or public repositories. If a service needs a key, provide adapter/configuration/status/validation/docs without inventing the key.
- [ ] Implement one responsive browser application for desktop, laptop, tablet and mobile. Do not create APKs, native mobile apps, Electron/Tauri clients or Windows/Linux apps.
- [ ] Required documentation: `README.md`, `DEVELOPMENT_PROGRESS.md`, `CHANGELOG.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `DEPLOYMENT_GUIDE.md`, `CAMERA_INTEGRATION_GUIDE.md`, `SATELLITE_INTEGRATION_GUIDE.md`, `USER_MANUAL.md`, `ADMINISTRATOR_MANUAL.md`.
- [ ] Acceptance: administrator can create organization/users; unauthorized role cannot access restricted data; globe/search/locations work; authorized camera registration works and actual stream succeeds only with compatible configured hardware; consented foreground browser location appears on Earth; geofence notification can be acknowledged; incident/evidence/report/audit flows work; the supported browser authenticates; demo mode works without integration credentials; backup restore is verified; production build passes tests and contains no secrets. Record exact supported desktop, laptop, tablet and mobile browser targets and blockers.
- [ ] Automated tests include unit, integration, API, database isolation, UI, enrollment, stream gateway, geofence, backup/restore, performance and security scans. Run relevant tests at every implementation phase; inspect and fix errors; don't ignore TypeScript failures; do not remove working features without reason; do not leave primary buttons inert or security-critical TODOs.

## 14. User-approved phased outcomes

1. **Earth first:** improve the existing Cesium experience, full-screen controls, truthful imagery/provider state, clustering, responsive browser interaction and location search.
2. **Authentication and organization security:** finish tenant isolation, audit controls and six roles: Super Administrator, Organization Administrator, Operations Manager, Intelligence Analyst, Security Operator and Viewer. Do not grant cross-organization access implicitly.
3. Location intelligence.
4. Authorized camera network.
5. Device and vehicle tracking; browser location is foreground-only, consented, pauseable and revocable.
6. Authorized drone telemetry.
7. Satellite intelligence.
8. Intelligence analysis.
9. AI assistant.
10. Incident management.
11. Live events and notifications.
12. Reporting.
13. Administration.
14. Security and recovery verification.
15. Responsive browser release.

No APK, native mobile application, Electron/Tauri app or Windows/Linux application is in scope. Each stage remains incomplete until its acceptance tests pass; placeholders and unconfigured integrations are not completion.

## 15. Development-session rules

1. Work on the existing codebase; do not restart or replace its architecture.
2. Do not create nonfunctional buttons.
3. Do not present simulated information as live information.
4. Do not claim an integration is working without testing it.
5. Never expose API credentials in frontend code.
6. Implement features against real backend endpoints.
7. Test each completed module.
8. Maintain `DEVELOPMENT_PROGRESS.md`, `TODO.md` and `CHANGELOG.md`.
9. Preserve all currently working functionality.
10. Do not stop after creating attractive placeholder pages.
11. Work independently through phases, completing and testing each increment before moving forward. Start with Phase 1 and Phase 2; do not attempt everything in one unverified batch.

Before each implementation increment, inspect the project and preserve concurrent work. Keep this plan and TODO current. After each outcome, run relevant tests/build, examine and fix failures, and update `DEVELOPMENT_PROGRESS.md`. When credentials/hardware are absent, make the limitation visible and continue independent working increments. Never invent API keys or services. If work spans sessions, write exact completed outcomes, commands/results, blockers and next commands. Save intended changes through the canonical project checkpoint workflow; a local working-tree change alone is not delivered.
