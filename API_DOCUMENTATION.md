# GOD’S EYE API reference

This document describes the current NestJS API implementation, not the future full platform API. The API is served under `/api/v1`; the OpenAPI UI is exposed at `/api/docs` in the development server. Authentication uses the existing Supabase-backed session and CSRF flow. Never send credentials, cookies or CSRF tokens in documentation, logs, or client-visible errors.

## Implemented routes

| Method | Path | Purpose / current behavior |
|---|---|---|
| GET | `/health/live` | Process liveness. |
| GET | `/health/ready` | Readiness with API, database, object-storage and demo/live status. A ready demo response does not imply storage or integrations are connected. |
| GET | `/demo/overview` | Fictional, isolated DEMO MODE locations/events; not sensor telemetry. |
| GET | `/integrations/nasa-gibs/check` | Server-side check of one dated NASA GIBS sample tile. Not verification of all imagery tiles or live imagery. |
| GET | `/globe/search?q=...` | User-submitted Photon/OpenStreetMap geocoding. The browser discloses the external query; coordinate parsing is local. Bounded results; do not send confidential place text. |
| GET | `/globe/layers` | Browser-safe OSM road-tile configuration and attribution. Configured endpoint is not proof every tile is available. |
| GET | `/auth/csrf` | Initializes a session-bound CSRF token for unsafe browser requests. |
| GET | `/auth/session` | Returns configured authentication/session state and current user when signed in. |
| POST | `/auth/sign-up` | Supabase Auth sign-up flow. |
| POST | `/auth/sign-in` | Supabase Auth sign-in. |
| POST | `/auth/sign-out` | Ends the current session. |
| POST | `/auth/password/recovery` | Requests provider-managed password recovery. |
| POST | `/auth/password/update` | Updates the authenticated user's password. |
| POST | `/auth/verify` | Verifies supported Auth challenge/token data. |
| GET/POST | `/organizations` | List memberships or create an organization through the current authorized flow. |
| GET/POST | `/organizations/:organizationId/locations` | Read/create authorized saved geographic locations. Database/RLS scope applies. |
| GET/PATCH/DELETE | `/organizations/:organizationId/members[/:membershipId]` | List/change/revoke organization memberships; permission-checked. |
| GET/POST/DELETE | `/organizations/:organizationId/invitations[/:invitationId]` | List/create/revoke organization invitations. Email delivery is not claimed. |
| POST | `/invitations/redeem` | Redeem an eligible invitation through the current authentication flow. |
| GET | `/organizations/:organizationId/audit` | Read organization audit records subject to authorization. |

All paths above omit the `/api/v1` prefix for readability. Requests and responses are JSON unless otherwise stated. Unsafe requests require the `X-Gods-Eye-CSRF` header; the web client obtains it from `/auth/csrf`, sends cookies with `credentials: include`, and refreshes once on a CSRF failure. Validate request payloads and rely on the server for identity and organization authorization; never trust caller-supplied user, role or tenant IDs.

## Current limits and non-implemented endpoints

The current implementation has an administrator/operator role model, not the planned six roles. MFA enforcement, full sign-up/sign-in/recovery lifecycle testing and two-organization authorization tests remain incomplete. Object storage, streaming, telemetry ingestion, incidents, WebSocket notifications, satellite catalogues, AI queries, reports and backup/restore APIs are not implemented. Their future routes in `plan.md` are roadmap only and are intentionally not represented here as working endpoints.

See `ARCHITECTURE.md`, `SECURITY.md`, `TODO.md` and `DEVELOPMENT_PROGRESS.md` for trust boundaries, known security limitations, acceptance status and validation evidence.
