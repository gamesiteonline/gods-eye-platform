# Security status

## Current state — development/demo only

This application has no production authentication, MFA, tenant model, database authorization, audit persistence, server-side secret vault, rate-limit policy, camera stream gateway, secure telemetry enrollment or backup/restore process yet. Demo profile and fictional records are not access controls. The API currently has public health, demo-data and public-provider status routes. Do not use this build with sensitive, private, location-identifiable or operational data, and do not point it at a real camera/device network.

NASA GIBS is a public historical imagery service. The API status endpoint requests only a known dated sample tile and does not ask for credentials. Other integrations remain absent/unconfigured. No camera, device, drone, organization or database connection is claimed.

## Required before production data

Implement and independently test: OIDC or an approved identity provider and MFA; server-derived organization context and tenant-scoped authorization/RLS; least-privilege role and resource checks; safe server-side integration secrets; TLS, session and CSRF policy; input validation and output redaction; rate limiting; audited sensitive actions; short-lived scoped media sessions; signed/replay-resistant/revocable telemetry; private evidence storage; retention and deletion policy; encrypted backup and demonstrated isolated restore; dependency and secret scanning; monitoring and incident response. See the approved technical specification and `TODO.md` for measurable tests.
