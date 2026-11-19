# Architecture (current foundation)

## Runtime layout

- `apps/web` is the browser interface. React Router provides the explicit module routes; TanStack Query reads the API; CesiumJS renders the Earth and NASA's dated GIBS imagery. The browser uses relative `/api/...` paths so its requests work behind Web Preview and a future reverse proxy.
- `apps/api` is the NestJS service. It provides health, isolated fictional demo records and a server-side HTTP HEAD check of a known public NASA GIBS sample tile. The dev Vite server on port 3000 proxies `/api` to the API on port 3001.
- `packages/` and `services/` are reserved workspace boundaries for shared contracts and ingestion/event workers. They are not yet populated with production services.

## Data and source semantics

The demo endpoint marks its records `sourceMode: simulated`. Simulated records are not evidence and do not indicate a connected device or camera. Satellite imagery is a separate public external asset source: each displayed image is a historical daily MODIS Terra scene labelled with the NASA GIBS source and the scene date. The status endpoint checks one actual provider sample tile at runtime; status is not inferred from an environment variable. It does not assert that the map is a live image or that every scene/tile is available.

## Planned production boundaries (not implemented)

Production records are intended to pass from authenticated organizational clients through validated REST/websocket contracts into NestJS domain modules, PostgreSQL/PostGIS tenant-scoped storage and auditable domain events. Separate adapters own satellite search/process APIs, camera gateway/stream authorization, device enrollment/telemetry, drone telemetry and object storage. A web client must never receive provider secrets, stream passwords or service-role credentials. The API—not the browser—must derive user, role and tenant authorization. PostGIS spatial indexes/geofence evaluation, key storage, database RLS, recovery and provider adapters are future phases in `TODO.md`.

## Trust and release boundary

The current profile chip is demo presentation, not authentication. The API is not tenant-protected and must not be exposed as a production system for sensitive data. No production database, real camera, enrolled device or remote controller is connected. Module pages state pending status rather than presenting fake connected services. A release claim requires passing the security, migration, integration, supported-platform and isolated backup/restore tests listed in the approved implementation specification.
