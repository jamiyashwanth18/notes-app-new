# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-001 · approved · source: architecture:summary

NOTES_APP_new is a lightweight, responsive web notes app for internal Energy & Utilities staff across EU/UK and North America, using corporate SSO, space-scoped access control, and an approved React/FastAPI/PostgreSQL/AWS stack.

Staff sign in via enterprise SSO (OIDC/SAML); notes are organised into team spaces with folders, tags, and attachments; users land on a home view of their spaces and recent notes. Access is controlled entirely at the space level (admin / space-owner / member roles) so sensitive content is only visible to space members. Stack: React 19 SPA, FastAPI 0.115 API, PostgreSQL 16, AWS, with S3 for attachments, Meilisearch for search, Redis for permission/session caching and a background queue, and an SMTP relay for notifications. Server-side opaque-token sessions meet session-security needs given the SPA and API are on separate origins. Regional AWS hosting plus encryption in transit and at rest support GDPR/NIS2 and NERC CIP baselines (industry: Energy & Utilities) -- flagged here for human compliance confirmation, not legal advice. Audit logging, version history, in-app/email notifications, and full-text search are recognised but deliberately deferred per the lightweight MVP scope. Status: approved, version 1.

### ARCH-COMP-WEB · approved · source: architecture:component:web

Web SPA (React 19) handles SSO redirect/login, spaces, rich-text notes, folders, tags, attachments, and the home view.

Responsive single-page notes editor. Stores the opaque session token and sends it as Authorization: Bearer on every API call. Served from its own origin, separate from the API.

### ARCH-COMP-API · approved · source: architecture:component:api

Notes API (FastAPI 0.115) enforces per-space membership and role-based access on every read and edit.

Manages SSO login and server-side sessions; provides CRUD for spaces/notes/folders/tags/attachments; issues S3 pre-signed access; enqueues background work (search indexing, notification emails).

### ARCH-COMP-WORKER · approved · source: architecture:component:worker

Background Worker (Python process on FastAPI runtime) consumes jobs from the Redis queue.

Handles indexing notes into Meilisearch and sending notification emails via SMTP, keeping note edits instant by moving slower work off the request path.

### ARCH-COMP-DB · approved · source: architecture:component:db

PostgreSQL 16 is the authoritative store for all core data.

Stores users, spaces, memberships, roles, notes, folders, tags, attachments metadata and sessions. Enforces relational integrity and is encrypted at rest.

### ARCH-COMP-CACHE · approved · source: architecture:component:cache

Redis 7 caches session lookups and per-space membership/permission results.

Avoids recomputing access rights on every note read, supporting the space-scoped access-control critical path.

### ARCH-COMP-QUEUE · approved · source: architecture:component:queue

Redis 7 provides a durable background job queue for search indexing and notification emails.

Ensures no job is lost if a downstream (Meilisearch or SMTP) is briefly unavailable.

### ARCH-COMP-SEARCH · approved · source: architecture:component:search

Meilisearch v1.10.3 provides full-text, typo-tolerant search over notes with per-space filters.

Scopes results to the user's permitted spaces. Capability is provisioned at architecture level but surfaced progressively per MVP scope -- deferred feature per project summary.

### ARCH-COMP-OBJSTORE · approved · source: architecture:component:objectstore

Amazon S3 stores note file attachments durably and encrypted at rest.

Kept out of the database; served via short-lived pre-signed URLs only to space members, within the chosen AWS region.

### ARCH-COMP-SSO · approved · source: architecture:component:sso

Enterprise SSO (OIDC/SAML) is the corporate identity provider authenticating all staff.

The app delegates all authentication and stores no passwords; roles flow from sign-in.

### ARCH-COMP-EMAIL · approved · source: architecture:component:email

Corporate SMTP relay sends mention/share/invitation notification emails.

Keeps internal staff messages inside the organisation's infrastructure rather than a third-party email provider.

### ARCH-CP-001 · approved · source: architecture:critical_path:Corporate SSO sign-in and session issue

Staff authenticate at the corporate IdP; on success the API creates a server-side session and returns an opaque bearer token.

Failed or unauthorised authentication creates no session. Deactivation and sign-out revoke the token server-side. Relevant endpoints: GET /auth/sso/login, GET /auth/sso/callback, POST /auth/logout, POST /admin/users/{id}/deactivate.

### ARCH-CP-002 · approved · source: architecture:critical_path:Space-scoped note read and edit

Every note read or edit checks the caller is a member of the containing space with a sufficient role, using cached membership.

Non-members are refused and content is never returned. Relevant endpoints: GET /spaces/{id}, GET /spaces/{id}/notes, POST /spaces/{id}/notes, GET /notes/{id}, PUT /notes/{id}, DELETE /notes/{id}. Backed by the Redis permission cache (ARCH-COMP-CACHE).

### ARCH-CP-003 · approved · source: architecture:critical_path:Attachment upload and access-controlled download

A space member uploads a file (size-limit checked); it is stored in S3 and recorded as attachment metadata.

Downloads are served only to space members via a short-lived pre-signed URL. Relevant endpoints: POST /notes/{id}/attachments, GET /attachments/{id}/download.

### ARCH-DATA-001 · approved · source: architecture:entities

Core data model spans users, sessions, spaces, memberships, folders, notes, tags, and attachments.

Entities: users (id, external_subject, email, display_name, role, is_active, created_at); sessions (id, user_id, token_hash, created_at, expires_at, revoked_at); spaces (id, name, owner_id, created_at); space_memberships (id, space_id, user_id, space_role, created_at); folders (id, space_id, parent_folder_id, name, created_at); notes (id, space_id, folder_id, title, content, created_by, created_at, updated_at); tags (id, space_id, name); note_tags (note_id, tag_id); attachments (id, note_id, s3_key, filename, content_type, size_bytes, uploaded_by, created_at); note_views (id, user_id, note_id, viewed_at).

### ARCH-EP-AUTH · approved · source: architecture:endpoints:auth

Authentication and session endpoints: SSO login/callback, logout, and identity lookup.

GET /auth/sso/login - begin SSO sign-in, redirects to the IdP. GET /auth/sso/callback - handles IdP callback, validates assertion/code, creates a server-side session, returns an opaque bearer token; failure creates no session. POST /auth/logout - revokes the current session token server-side. GET /me - returns the signed-in user's identity and global role.

### ARCH-EP-ADMIN · approved · source: architecture:endpoints:admin

Admin endpoints for role assignment and user deactivation.

PUT /admin/users/{id}/role - admin assigns admin/space_owner/member role to a user. POST /admin/users/{id}/deactivate - admin deactivates a user; all their active sessions are revoked immediately.

### ARCH-EP-SPACES · approved · source: architecture:endpoints:spaces

Space and membership endpoints: list/create spaces, get a space, manage members.

GET /spaces - list spaces the caller belongs to. POST /spaces - create a named space (name required); caller becomes owner. GET /spaces/{id} - get a space; refused for non-members. POST /spaces/{id}/members - space owner adds an authorised user as member. DELETE /spaces/{id}/members/{user_id} - space owner removes a member; they lose access to the space and its notes.

### ARCH-EP-NOTES · approved · source: architecture:endpoints:notes

Note, folder, and tag endpoints for members-only CRUD and organisation.

GET /spaces/{id}/notes - list notes in a space, optionally filtered by folder or tag; members only. POST /spaces/{id}/notes - create a rich-text note; members only. GET /notes/{id} - read a note; refused for non-members. PUT /notes/{id} - edit title/content/folder/tags; members with edit role only. DELETE /notes/{id} - delete a note after confirmation; members only. POST /spaces/{id}/folders - create a folder within a space. PUT /notes/{id}/location - move a note to a folder or to space top level.

### ARCH-EP-ATTACH · approved · source: architecture:endpoints:attachments

Attachment upload and access-controlled download endpoints.

POST /notes/{id}/attachments - upload a file attachment (size limit enforced); stored in S3. GET /attachments/{id}/download - return a short-lived pre-signed URL; members only.

### ARCH-EP-HOME · approved · source: architecture:endpoints:home

Home view endpoint aggregating the caller's spaces and recent notes.

GET /home - returns the caller's spaces and their recently viewed/edited notes, scoped to permitted content only.

### ARCH-DEPLOY-001 · approved · source: architecture:deployment_nodes

AWS-hosted deployment: S3/CloudFront for the SPA, ECS Fargate for API/worker/Meilisearch, managed RDS/ElastiCache, S3 for attachments, plus external SSO and SMTP.

Web SPA Host: S3 static hosting + CloudFront, React 19 production build (SPA origin). Notes API: ECS Fargate, FastAPI 0.115 on Python 3.12/Uvicorn (separate host/origin from SPA). Background Worker: ECS Fargate, Python 3.12 worker process. PostgreSQL: Amazon RDS for PostgreSQL 16. Redis: Amazon ElastiCache for Redis (or redis:7-alpine container), Redis 7. Meilisearch: ECS Fargate container, getmeili/meilisearch:v1.10.3. Attachment Bucket: Amazon S3 with default SSE encryption at rest. SMTP Relay: corporate SMTP server (external). Enterprise SSO: corporate IdP (OIDC/SAML, external).

### ARCH-TECH-FRONTEND · approved · source: architecture:technology_decision:Frontend

React 19 chosen for the frontend over Vue and Svelte as part of the approved stack.

Drives the collaborative rich-text editor, folders/tags, home view, and responsive layouts for desktop and mobile browsers as a single SPA served from its own origin, reading the API base URL from VITE_API_BASE_URL.

### ARCH-TECH-BACKEND · approved · source: architecture:technology_decision:Backend

FastAPI 0.115 chosen for the backend over Django REST Framework and Flask as part of the approved stack.

Makes per-space membership, role enforcement, and access-scoped queries explicit and testable on every read/edit; issues/revokes opaque session tokens, supporting GDPR/NIS2 and NERC CIP access-control expectations (industry: Energy & Utilities) -- flagged for human compliance confirmation, not legal advice.

### ARCH-TECH-DATABASE · approved · source: architecture:technology_decision:Database

PostgreSQL 16 chosen over MySQL and MongoDB as part of the approved stack.

Reliably enforces the users/spaces/memberships/notes relationships that access control depends on, stores rich-text content as JSONB, and supports encryption at rest for personal and consumption-sensitive data.

### ARCH-TECH-CLOUD · approved · source: architecture:technology_decision:Cloud

AWS chosen over Azure and GCP as part of the approved stack.

Provides regional hosting to meet data-residency needs across EU/UK and North America, KMS-backed encryption, Multi-AZ RDS for standard HA, and S3 for attachments adjacent to the app.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start building-blocks -->
## Building Block View

| ID | Name | Technology | Responsibility | Depends on |
|---|---|---|---|---|
| web | Web SPA | React 19 | Responsive single-page notes editor: SSO redirect/login handling, spaces, rich-text notes, folders, tags, attachments and home view. Stores the opaque session token and sends it as Authorization: Bearer on every API call. | api |
| api | Notes API | FastAPI 0.115 | FastAPI service enforcing per-space membership and role-based access on every read and edit, managing SSO login and server-side sessions, CRUD for spaces/notes/folders/tags/attachments, issuing S3 pre-signed access, and enqueuing background work. | db, cache, queue, search, objectstore, sso, email |
| worker | Background Worker | FastAPI 0.115 (Python worker process) | Consumes jobs from the Redis queue: indexing notes into Meilisearch and sending notification emails via SMTP, keeping note edits instant. | queue, search, email, db |
| db | PostgreSQL Database | PostgreSQL 16 | Authoritative store for users, spaces, memberships, roles, notes, folders, tags, attachments metadata and sessions. Enforces relationships and is encrypted at rest. | — |
| cache | Redis Cache | Redis 7 | Caches session lookups and per-space membership/permission results so note reads do not recompute access rights every request. | — |
| queue | Redis Queue | Redis 7 | Durable background job queue for search indexing and notification emails so no job is lost if a downstream is briefly unavailable. | — |
| search | Meilisearch | Meilisearch v1.10.3 | Full-text, typo-tolerant search over notes with per-space filters used to scope results to the user's permitted spaces (capability provisioned, surfaced progressively per MVP scope). | — |
| objectstore | Attachment Store | Amazon S3 | Stores note file attachments durably and encrypted at rest within the chosen AWS region, kept out of the database; served via short-lived pre-signed URLs only to space members. | — |
| sso | Enterprise SSO (OIDC/SAML) | Enterprise SSO (OIDC/SAML) | Corporate identity provider that authenticates staff; the app delegates all authentication and stores no passwords. Roles flow from sign-in. | — |
| email | SMTP Relay | SMTP server | Corporate SMTP relay for mention/share/invitation notification emails, keeping internal staff messages inside the organisation's infrastructure. | — |

```mermaid
graph TD
  c_web["Web SPA"]
  c_api["Notes API"]
  c_worker["Background Worker"]
  c_db["PostgreSQL Database"]
  c_cache["Redis Cache"]
  c_queue["Redis Queue"]
  c_search["Meilisearch"]
  c_objectstore["Attachment Store"]
  c_sso["Enterprise SSO (OIDC/SAML)"]
  c_email["SMTP Relay"]
  c_web --> c_api
  c_api --> c_db
  c_api --> c_cache
  c_api --> c_queue
  c_api --> c_search
  c_api --> c_objectstore
  c_api --> c_sso
  c_api --> c_email
  c_worker --> c_queue
  c_worker --> c_search
  c_worker --> c_email
  c_worker --> c_db
```
<!-- sdlc:auto:end building-blocks -->

<!-- sdlc:auto:start runtime -->
## Runtime View

### Corporate SSO sign-in and session issue

Staff authenticate at the corporate IdP; on success the API creates a server-side session and returns an opaque bearer token in the response body. Failed or unauthorised authentication creates no session. Deactivation and sign-out revoke the token server-side.

- **Components:** web, api, sso, db, cache
- **Modules:** auth.sso, auth.sessions, users.repository
- **Key functions:** start_sso_login(), handle_sso_callback(code_or_assertion), create_session(user_id), revoke_session(token), resolve_session(token)

```mermaid
sequenceDiagram
  participant U as Browser SPA
  participant A as Notes API
  participant I as Enterprise SSO
  participant D as PostgreSQL
  participant C as Redis Cache
  U->>A: GET /auth/sso/login
  A-->>U: redirect to IdP
  U->>I: authenticate
  I-->>U: redirect with code/assertion
  U->>A: GET /auth/sso/callback
  A->>I: validate code/assertion
  I-->>A: identity claims
  A->>D: upsert user, check is_active
  A->>D: insert session row with expiry
  A->>C: cache session and role
  A-->>U: 200 token in body
  U->>U: store token - send as Bearer next calls
```

### Space-scoped note read and edit

Every note read or edit checks that the caller is a member of the containing space with a sufficient role, using cached membership. Non-members are refused and content is never returned.

- **Components:** web, api, cache, db
- **Modules:** access.guards, spaces.membership, notes.service
- **Key functions:** require_member(user_id, space_id), get_role_in_space(user_id, space_id), get_note(note_id, user), update_note(note_id, payload, user)

```mermaid
sequenceDiagram
  participant U as Browser SPA
  participant A as Notes API
  participant C as Redis Cache
  participant D as PostgreSQL
  U->>A: PUT /notes/{id} with Bearer token
  A->>C: lookup session and membership
  alt cache miss
    A->>D: load membership and role
    A->>C: cache membership
  end
  alt not a member
    A-->>U: 403 access refused
  else member with edit role
    A->>D: update note content
    A->>A: enqueue reindex job
    A-->>U: 200 updated note
  end
```

### Attachment upload and access-controlled download

A space member uploads a file (size-limit checked); it is stored in S3 and recorded as attachment metadata. Downloads are served only to space members via a short-lived pre-signed URL.

- **Components:** web, api, objectstore, db
- **Modules:** attachments.service, storage.s3, access.guards
- **Key functions:** validate_upload(size, content_type), put_object(space_id, note_id, file), record_attachment(meta), issue_presigned_get(attachment_id, user)

```mermaid
sequenceDiagram
  participant U as Browser SPA
  participant A as Notes API
  participant S as Amazon S3
  participant D as PostgreSQL
  U->>A: POST /notes/{id}/attachments
  A->>D: verify member and edit role
  A->>A: check size limit
  alt too large or invalid
    A-->>U: 400 clear error
  else accepted
    A->>S: put object encrypted at rest
    A->>D: insert attachment metadata
    A-->>U: 201 attachment listed
  end
  U->>A: GET /attachments/{id}/download
  A->>D: verify member of containing space
  alt not a member
    A-->>U: 403 refused
  else member
    A->>S: create presigned GET url
    A-->>U: 200 short-lived url
  end
```
<!-- sdlc:auto:end runtime -->

<!-- sdlc:auto:start deployment-view -->
## Deployment View

| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Web SPA Host | S3 static hosting + CloudFront (SPA origin) | React 19 production build | CDN edge, static | dev |
| Notes API | ECS Fargate (API origin, separate host from SPA) | FastAPI 0.115 on Python 3.12 / Uvicorn | 1-2 tasks behind an Application Load Balancer (HTTPS/TLS) | dev |
| Background Worker | ECS Fargate | Python 3.12 worker process | 1 task | dev |
| PostgreSQL | Amazon RDS for PostgreSQL 16 | PostgreSQL 16 | single instance with encryption at rest (KMS), Multi-AZ optional for HA | dev |
| Redis | Amazon ElastiCache for Redis (or redis:7-alpine container) | Redis 7 | single node, used for cache and queue | dev |
| Meilisearch | ECS Fargate container | getmeili/meilisearch:v1.10.3 | single task with persistent volume | dev |
| Attachment Bucket | Amazon S3 | S3 with default SSE encryption at rest | managed | dev |
| SMTP Relay | Corporate SMTP server | external SMTP | external | dev |
| Enterprise SSO | Corporate IdP (OIDC/SAML) | external identity provider | external | dev |

| Source | Target | Protocol |
|---|---|---|
| Web SPA Host | Notes API | HTTPS |
| Web SPA Host | Enterprise SSO | HTTPS |
| Notes API | PostgreSQL | TLS/PostgreSQL |
| Notes API | Redis | TLS/Redis |
| Notes API | Meilisearch | HTTPS |
| Notes API | Attachment Bucket | HTTPS |
| Notes API | Enterprise SSO | HTTPS |
| Background Worker | Redis | TLS/Redis |
| Background Worker | Meilisearch | HTTPS |
| Background Worker | SMTP Relay | SMTP/TLS |

```mermaid
graph LR
  n_Web_SPA_Host["Web SPA Host<br/>S3 static hosting + CloudFront (SPA origin)"]
  n_Notes_API["Notes API<br/>ECS Fargate (API origin, separate host from SPA)"]
  n_Background_Worker["Background Worker<br/>ECS Fargate"]
  n_PostgreSQL["PostgreSQL<br/>Amazon RDS for PostgreSQL 16"]
  n_Redis["Redis<br/>Amazon ElastiCache for Redis (or redis:7-alpine container)"]
  n_Meilisearch["Meilisearch<br/>ECS Fargate container"]
  n_Attachment_Bucket["Attachment Bucket<br/>Amazon S3"]
  n_SMTP_Relay["SMTP Relay<br/>Corporate SMTP server"]
  n_Enterprise_SSO["Enterprise SSO<br/>Corporate IdP (OIDC/SAML)"]
  n_Web_SPA_Host -->|"HTTPS"| n_Notes_API
  n_Web_SPA_Host -->|"HTTPS"| n_Enterprise_SSO
  n_Notes_API -->|"TLS/PostgreSQL"| n_PostgreSQL
  n_Notes_API -->|"TLS/Redis"| n_Redis
  n_Notes_API -->|"HTTPS"| n_Meilisearch
  n_Notes_API -->|"HTTPS"| n_Attachment_Bucket
  n_Notes_API -->|"HTTPS"| n_Enterprise_SSO
  n_Background_Worker -->|"TLS/Redis"| n_Redis
  n_Background_Worker -->|"HTTPS"| n_Meilisearch
  n_Background_Worker -->|"SMTP/TLS"| n_SMTP_Relay
```
<!-- sdlc:auto:end deployment-view -->

<!-- sdlc:auto:start decisions -->
## Architecture Decisions

| Layer | Choice | ADR |
|---|---|---|
| Frontend | React 19 | [ADR-0001](adr/frontend.md) |
| Backend | FastAPI 0.115 | [ADR-0002](adr/backend.md) |
| Database | PostgreSQL 16 | [ADR-0003](adr/database.md) |
| Cloud | AWS | [ADR-0004](adr/cloud.md) |
<!-- sdlc:auto:end decisions -->

<!-- sdlc:auto:start links -->
## Related Documents

- [Data Model](data-model.md)
- [API Specification](api/openapi.yaml)
- [Architecture Decision Records](adr/README.md)
<!-- sdlc:auto:end links -->
