# Product Requirements

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Summary

### REQ-TECH-STACK · approved · source: requirements:tech-stack

Product owner approved a fixed technology stack: FastAPI backend, PostgreSQL database, React frontend, deployed on AWS. Chosen to support explicit permission/audit logic, regional data placement, relational integrity of access records, and a rich collaborative editing UI.

Backend: FastAPI 0.115 -- enforces per-space membership and sensitive-content access on every read/edit, writes audit logs, runs access-scoped search, sends notifications. Cloud: AWS -- regional hosting, encryption key management and HA to satisfy GDPR/NIS2 and NERC CIP expectations across EU/UK and North America staff; S3 co-located for attachments. Database: PostgreSQL 16 -- stores notes, spaces, memberships, roles, version history and audit logs as structured, related records where correctness of membership/visibility matters; supports encryption at rest. Frontend: React 19 -- supports rich-text editing, live-feeling shared spaces, folders/tags, search and version history in one interactive app; responsive web app for desktop and mobile, no native app needed. Design must use exactly these, no substitutions.

### REQ-SERVICES · approved · source: requirements:services

Six runtime services approved: S3 file storage, Meilisearch search, Redis cache, Redis-backed queue, SMTP email, and enterprise SSO (OIDC/SAML) for authentication.

File storage: Amazon S3 (saas; env AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, S3_BUCKET) -- stores attachments cheaply/durably, encrypted at rest, within the AWS region for compliance. Search: Meilisearch (container getmeili/meilisearch:v1.10.3) -- fast typo-tolerant full-text search with per-field filters to scope results to permitted spaces. Cache: Redis (container redis:7-alpine) -- caches session and permission lookups so reads stay responsive. Queue: Redis as queue (container redis:7-alpine) -- background delivery of mention/share/invitation emails and audit-entry writes so editing stays instant. Email: SMTP server (saas; env SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD) -- routes staff notifications through the corporate relay rather than a third-party sender. Auth: Enterprise SSO OIDC/SAML (custom; env OIDC_ISSUER_URL, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET) -- staff sign in with existing corporate identity; roles (owner/member/admin) flow from it. Required API keys/env vars: AWS_ACCESS_KEY_ID, AWS_REGION, AWS_SECRET_ACCESS_KEY, OIDC_CLIENT_ID, OIDC_CLIENT_SECRET, OIDC_ISSUER_URL, REDIS_URL, S3_BUCKET, SMTP_HOST, SMTP_PASSWORD, SMTP_PORT, SMTP_USER -- all to be stored as placeholders, never hard-coded.

### REQ-SCOPE · approved · source: requirements:scope

Lightweight MVP scope covers team spaces, rich-text notes, folders/tags, attachments, a home view, and corporate SSO sign-in as a responsive web app. Native mobile apps, offline editing, and integration with energy-operational systems are explicitly excluded.

In scope: team spaces for organizing notes; rich-text note creation/editing; folders and tags; file attachments on notes; home view listing spaces and recent notes; corporate sign-in via enterprise SSO (SAML/OIDC); responsive web app for desktop and mobile browsers (no offline editing); attachments stored in organisation cloud object storage. Out of scope: native mobile app and offline note-taking; integration with operational/energy systems (MDM, GIS, SCADA, billing, asset management) and attaching notes to those records. Note for human confirmation (domain skill prompt): clarify this system is intended as an internal collaboration tool only, not customer-facing billing/usage or operational/SCADA system, consistent with the stated out-of-scope items.

### REQ-FEAT-SIGNIN · approved · source: requirements:feature:Sign-in & access roles

Covers corporate SSO sign-in, session expiry/sign-out, role management, and account deactivation.

- Sign in with corporate SSO: staff authenticate via enterprise SSO (SAML/OIDC); success reaches home view with identity recognised; failure/unauthorised shows a clear message, no session created.
- Session expiry and sign out: sessions end on sign-out or after configured inactivity; subsequent protected requests require re-authentication.
- Manage user roles: an administrator assigns/manages admin, space owner, member roles; role reflected from next action/sign-in; admin-only actions refused for members.
- Deactivate a user account: an administrator can deactivate an account; active sessions end immediately and the user can no longer sign in or access any space or note.

### REQ-FEAT-SPACES · approved · source: requirements:feature:Team spaces

Covers creating team spaces, managing membership, and restricting note access to members.

- Create a team space: a signed-in staff member creates a named space and becomes its owner; it appears in their space list; a name is required.
- Manage space membership: a space owner adds/removes members; added members gain the space in their list, removed members lose access and the space disappears from their list.
- Restrict notes to space members: notes in a space are accessible only to that space's members per role; non-members attempting to open the space or notes are refused and content is not shown.

### REQ-FEAT-NOTES · approved · source: requirements:feature:Notes & editing

Covers rich-text note creation, editing, and deletion within a space.

- Create a rich-text note: a space member creates a note with title and rich-text content (headings, bold, lists); formatting preserved and visible to other members.
- Edit a note: a space member edits and saves content; updates shown to other members on next open; non-members cannot edit.
- Delete a note: a space member deletes a note after confirmation; it is removed from the space and no longer appears in any member's listings.

### REQ-FEAT-FOLDERS-TAGS · approved · source: requirements:feature:Folders & tags

Covers organising notes into folders and tagging/filtering notes.

- Organise notes into folders: a space member creates folders and moves notes into them; notes appear under their folder when browsing the space; moving a note updates its listed location.
- Tag and filter notes: a member who can edit a note can add tags, saved and shown on the note; members can filter a space's notes by tag to list only matching notes.

### REQ-FEAT-ATTACHMENTS · approved · source: requirements:feature:File attachments

Covers uploading, viewing, and downloading file attachments on notes, access-controlled by space membership.

- Attach a file to a note: a member viewing a note they can edit uploads a file; stored in the organisation's cloud object storage and listed as an attachment.
- View and download attachments: a space member can view/download an attachment; non-members cannot retrieve it directly.

### REQ-FEAT-HOME · approved · source: requirements:feature:Home view

A home view lists a signed-in user's spaces and recently viewed/edited notes, scoped to what they are permitted to see.

Home view of spaces and recent notes: a signed-in user sees the spaces they belong to and recently viewed/edited notes; spaces and notes they are not permitted to access never appear in these lists.

### REQ-NFR-001 · approved · source: requirements:NFR-001

Privacy: notes, attachments and space content are restricted to space members only.

Data-protection law (e.g. GDPR/NIS2): access-control requirement. Anyone not a member is refused access when opening a space, reading/editing a note, or retrieving an attachment directly; non-permitted spaces/notes never appear in a user's lists. Flagged for human confirmation against applicable regional data-protection law.

### REQ-NFR-002 · approved · source: requirements:NFR-002

Security: role-based permissions enforced for admin, space owner, and member roles.

NERC CIP / IEC 62443: role-based access control requirement. Each user's available actions reflect their assigned role; administrator-only actions (e.g. managing other users' roles) are refused for members, who are told they lack permission. Flagged for human confirmation of applicable critical-infrastructure access-control standards.

### REQ-NFR-003 · approved · source: requirements:NFR-003

Security: sessions expire on sign-out, inactivity, or administrator deactivation.

NERC CIP: account/session management control. Session ends on sign-out and is rejected after configured inactivity; further access requires signing in again; administrator deactivation ends active sessions immediately and blocks further sign-in or access. Flagged for human confirmation of session-timeout configuration against applicable access-control standards.

### REQ-NFR-004 · approved · source: requirements:NFR-004

Security: authentication delegated entirely to corporate enterprise SSO; no application-stored passwords.

NERC CIP: identification & authentication control. Authentication is handled entirely by SAML/OIDC enterprise SSO; the application stores no user passwords; SSO/service credentials are held only as placeholders and never shown in the interface. Flagged for human confirmation of identity-provider access-control compliance.

### REQ-NFR-005 · approved · source: requirements:NFR-005

Security: encryption required in transit and at rest for notes, attachments and personal data.

GDPR/NIS2 & NERC CIP: encryption control. All traffic between users, web app and API is encrypted in transit; notes, attachments and personal data are encrypted at rest in the database and object storage. Flagged for human confirmation of key-management approach.

### REQ-NFR-006 · approved · source: requirements:NFR-006

Compliance: service must meet the broadest applicable data-protection/security baseline across EU/UK and North America staff.

GDPR/NIS2 (EU/UK) and NERC CIP (North America): data-residency and critical-infrastructure security baseline. The service must support placing data and running in specific regions to satisfy both regimes simultaneously. Flagged for human confirmation of exact regional hosting requirements and applicability of NERC CIP to a non-operational notes tool.

### REQ-NFR-007 · approved · source: requirements:NFR-007

Performance: cached session/permission lookups keep note reads responsive.

Session and per-space permission lookups are cached so opening and reading notes stays responsive without recomputing membership/access rights on every request.

### REQ-NFR-008 · approved · source: requirements:NFR-008

Scalability: supports organisation-internal use across several teams and regions, target hundreds to low thousands of users.

Application supports organisation-internal use across several teams and multiple regions, targeting hundreds to low thousands of internal users.

### REQ-NFR-009 · approved · source: requirements:NFR-009

Availability: standard high-availability expectations for an internal day-to-day tool.

NIS2 / NERC CIP: resilience expectation, scoped here as 'standard HA' for an internal tool (not an operational/safety system). The service runs with standard high-availability expectations. Flagged for human confirmation of what HA tier (uptime target, failover) is actually required.

### REQ-NFR-010 · approved · source: requirements:NFR-010

Compatibility: responsive web app usable on current desktop and mobile browsers; no native app required.

Application works as a responsive web app, adapting layout to smaller screens while keeping core actions usable; no native app required for any feature.

### REQ-NFR-011 · approved · source: requirements:NFR-011

Performance: file attachment uploads are subject to a size limit, with clear error on failure.

File attachment uploads are subject to an allowed size limit; when an upload exceeds the limit or otherwise fails, the file is not added and the user sees a clear error explaining why.

### REQ-NFR-012 · approved · source: requirements:NFR-012

Accepted risk: audit logging of sensitive-content access is deferred beyond this MVP.

NERC CIP / IEC 62443: audit-control requirement (deferred, accepted risk). Audit logging of who viewed or edited sensitive spaces and notes is recognised as compliance-relevant but deliberately deferred beyond this lightweight MVP. Flagged for human confirmation of whether this gap is acceptable given regulatory audit-trail expectations.

### REQ-NFR-013 · approved · source: requirements:NFR-013

Accepted risk: no formal sensitivity-classification labelling of notes; access controlled only by space membership/roles.

Data-protection law: data-classification control (deferred, accepted risk). This version controls access to sensitive content purely through space membership and roles; there is no formal sensitivity-classification labelling of notes. Flagged for human confirmation of whether this is sufficient for data handled.

### REQ-NFR-014 · approved · source: requirements:NFR-014

Accepted risk: no offline editing; a network connection is required to edit notes.

Editing requires a network connection; when the connection is lost the user is told a connection is required, as offline note-taking is not supported in this version.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start summary -->
**Requirements version:** v1  
**Delivery scope:** lightweight  
**Approved:** 2026-12-14

**Capabilities in scope:** Team spaces for organising notes, Rich-text note creation and editing, Folders and tags for arranging notes, File attachments on notes, A home view listing spaces and recent notes, Corporate sign-in for staff, Responsive web app for desktop and mobile browsers, no offline editing, Sign-in through the organisation's enterprise SSO (SAML/OIDC), File attachments stored in the organisation's cloud object storage

**Approved technology stack:**

| Layer | Choice | Rationale |
|---|---|---|
| backend | FastAPI | The server-side work here is bounded and clear: enforce per-space membership and sensitive-content access on every read and edit, write audit logs, run access-scoped search queries, and send notifications. FastAPI is a clean, well-structured Python API layer that makes that permission-and-audit logic explicit and testable -- which matters directly for your GDPR/NIS2 and NERC CIP expectations. |
| cloud | AWS | You serve staff across EU/UK and North America, so you need the ability to place data and run the service in specific regions to satisfy GDPR/NIS2 and NERC CIP expectations. AWS gives you regional hosting, encryption key management, and the high-availability setup your 'standard HA' expectation implies, plus S3 for attachments right next to the app. |
| database | PostgreSQL | Notes, spaces, memberships, roles, version history and audit logs are all structured, related records where correctness matters -- who is in which space and who may see sensitive content cannot be approximate. PostgreSQL enforces those relationships reliably, keeps a trustworthy audit trail, and supports encryption at rest, all of which your compliance baseline depends on. |
| frontend | React | Your product is a collaborative, interactive notes editor -- rich-text editing, live-feeling shared spaces, folders/tags, search and version history all on one screen. React handles this kind of busy, stateful interface well and has mature rich-text editor libraries you can build on. It is a responsive web app for desktop and mobile browsers, which React covers without needing a separate native app. |
<!-- sdlc:auto:end summary -->

<!-- sdlc:auto:start epics -->
## EPIC-001: Enterprise sign-in and access roles

Staff sign in with their corporate identity through the organisation's enterprise SSO (SAML/OIDC). Role-based permissions (admin, space owner, member) govern what each user can do. Assumption: authentication is delegated entirely to the corporate identity provider, so the application does not store user passwords itself; any credentials that must be configured for the SSO connection are held as placeholders (for example <sso-client-secret>) and never shown in the UI. Session security is stated as outcomes the user and admin can verify, without prescribing a cookie or token mechanism (the web app and API run on separate web addresses).

### US-001: Sign in through corporate SSO

**Priority:** critical

> As a member of staff, I want to sign in using my corporate identity through enterprise SSO, so that I can access the notes application without a separate password.

| ID | Given | When | Then |
|---|---|---|---|
| AC-001 | I am an authorised member of staff who is not signed in | I start sign-in and authenticate successfully with the corporate SSO (SAML/OIDC) | I am signed in and taken to the home view with my identity recognised by the application |
| AC-002 | I attempt to sign in but SSO authentication fails or I am not an authorised user | the identity provider returns a failure or rejection | I am not signed in, I see a clear sign-in failure message, and no application session is created |

### US-002: Sessions expire and signing out ends access

**Priority:** high

> As a member of staff, I want my session to end when I sign out or after a period of inactivity, so that my access cannot be reused by someone else on a shared or unattended device.

| ID | Given | When | Then |
|---|---|---|---|
| AC-003 | I am signed in | I choose to sign out | my session ends and any further request to protected pages or data requires me to sign in again |
| AC-004 | I am signed in and leave the application idle beyond the configured session lifetime | I next make a request | the expired session is rejected and I am required to sign in again |

### US-003: Role-based permissions

**Priority:** high

> As a application administrator, I want to assign and manage roles (admin, space owner, member), so that people only have the access appropriate to their role.

| ID | Given | When | Then |
|---|---|---|---|
| AC-005 | I am an administrator | I assign a user the admin, space owner, or member role | that user's available actions reflect the assigned role on their next action or sign-in |
| AC-006 | a user holds only the member role | they attempt an administrator-only action such as managing other users' roles | the action is refused and they are informed they do not have permission |
| AC-007 | an administrator deactivates a user's account | the deactivation is saved | the user's active sessions end and they can no longer sign in or access any space or note |

## EPIC-002: Team spaces and controlled membership

Notes are organised into team spaces shared across several internal teams. Each space has controlled membership and its own access control, so sensitive content is restricted to specific people rather than open to all staff. Assumption: access is controlled at the space level through membership and the owner/member/admin roles; there is no formal sensitivity-classification labelling in this MVP. Assumption: notifications for invitations (in-app and email) are deferred beyond this Lightweight MVP, so a member added to a space will see it in their space list rather than receiving a notification.

### US-004: Create a team space

**Priority:** critical

> As a member of staff, I want to create a team space for my team's notes, so that my team has a shared place to organise and collaborate on notes.

| ID | Given | When | Then |
|---|---|---|---|
| AC-008 | I am a signed-in member of staff | I create a space with a name | the space is created, I become its owner, and it appears in my list of spaces |
| AC-009 | I try to create a space without a name | I submit the form | the space is not created and I am prompted to provide a name |

### US-005: Manage space membership

**Priority:** critical

> As a space owner, I want to add and remove members of my space, so that only the right people can read and edit the space's notes.

| ID | Given | When | Then |
|---|---|---|---|
| AC-010 | I am the owner of a space | I add an authorised user as a member | that user becomes a member and the space appears in their list of spaces |
| AC-011 | I am the owner of a space with an existing member | I remove that member | they lose access to the space and its notes, and the space no longer appears in their list |

### US-006: Per-space access control for sensitive content

**Priority:** critical

> As a space owner, I want notes in a space to be visible only to that space's members, so that sensitive content is restricted to specific people.

| ID | Given | When | Then |
|---|---|---|---|
| AC-012 | a space contains notes and I am not a member of that space | I attempt to open the space or any of its notes directly | access is refused and the content is not shown to me |
| AC-013 | I am a member of a space | I open the space | I can read and edit the notes in that space according to my role |

## EPIC-003: Rich-text notes and collaboration

Members of a space can create and edit rich-text notes and collaborate by reading and editing the same notes together within the space. Assumption: this is a responsive web app with no offline editing; editing requires a connection. Assumption: version history / edit history is deferred beyond this Lightweight MVP, so this version keeps the current content of each note without an in-product version timeline.

### US-007: Create a rich-text note

**Priority:** critical

> As a member of a space, I want to create a note with rich-text formatting, so that I can capture structured information for my team.

| ID | Given | When | Then |
|---|---|---|---|
| AC-014 | I am a member of a space | I create a note with a title and rich-text content (such as headings, bold, lists) | the note is saved in that space with its formatting preserved and is visible to other members of the space |

### US-008: Edit a note collaboratively

**Priority:** critical

> As a member of a space, I want to edit notes that my team shares, so that we can keep information up to date together.

| ID | Given | When | Then |
|---|---|---|---|
| AC-015 | I am a member of a space containing a note | I edit the note's content and save | the updated content is stored and shown to other members when they next open the note |
| AC-016 | I am a signed-in user who is not a member of the space containing a note | I attempt to edit that note | the edit is refused and the note is not changed |

### US-009: Delete a note

**Priority:** medium

> As a member of a space, I want to delete a note that is no longer needed, so that the space stays relevant and uncluttered.

| ID | Given | When | Then |
|---|---|---|---|
| AC-017 | I am a member of a space containing a note | I delete the note and confirm | the note is removed from the space and no longer appears in its listings for any member |

## EPIC-004: Organise notes with folders and tags

Within a space, notes can be arranged into folders and labelled with tags so teams can structure and find their content.

### US-010: Organise notes into folders

**Priority:** high

> As a member of a space, I want to create folders and place notes in them, so that related notes are grouped together.

| ID | Given | When | Then |
|---|---|---|---|
| AC-018 | I am a member of a space | I create a folder and move a note into it | the note appears under that folder when the space is browsed |
| AC-019 | a note sits inside a folder | I move it to another folder or out to the top level of the space | its location updates accordingly in the space's listing |

### US-011: Label notes with tags

**Priority:** medium

> As a member of a space, I want to add tags to notes, so that I can group and filter notes by topic across folders.

| ID | Given | When | Then |
|---|---|---|---|
| AC-020 | I am viewing a note I can edit | I add one or more tags to it | the tags are saved on the note and shown when the note is viewed |
| AC-021 | notes in a space carry tags | I filter the space's notes by a tag | only notes carrying that tag are listed |

## EPIC-005: File attachments

Members can attach files to notes. Assumption: attachments are stored in the organisation's cloud object storage, and are access-controlled so only members of the containing space can retrieve them. Any storage credentials are configured as placeholders (for example <object-storage-access-key>) and never exposed in the UI.

### US-012: Attach a file to a note

**Priority:** high

> As a member of a space, I want to attach files to a note, so that related documents live alongside the note.

| ID | Given | When | Then |
|---|---|---|---|
| AC-022 | I am a member of a space viewing a note I can edit | I upload a file as an attachment | the file is stored in the organisation's cloud object storage and listed as an attachment on the note |
| AC-023 | an attachment upload fails or the file exceeds the allowed limit | I attempt the upload | the attachment is not added and I am shown a clear error explaining why |

### US-013: View and download attachments

**Priority:** medium

> As a member of a space, I want to open or download a note's attachments, so that I can use the attached documents.

| ID | Given | When | Then |
|---|---|---|---|
| AC-024 | I am a member of a space containing a note with an attachment | I select the attachment | I can download or view the file |
| AC-025 | I am not a member of the space containing a note's attachment | I attempt to retrieve the attachment directly | the request is refused and the file is not served to me |

## EPIC-006: Home view

A home view gives each signed-in user a starting point showing the spaces they belong to and their recent notes, scoped to what they are allowed to see.

### US-014: See my spaces and recent notes on the home view

**Priority:** high

> As a signed-in member of staff, I want a home view listing my spaces and recent notes, so that I can quickly get to the content I work with.

| ID | Given | When | Then |
|---|---|---|---|
| AC-026 | I am signed in and a member of one or more spaces with recent activity | I open the home view | I see the list of spaces I belong to and a list of my recently viewed or edited notes |
| AC-027 | a note or space exists that I am not permitted to access | I view the home view | that note or space does not appear in my spaces or recent notes lists |

## EPIC-007: Responsive web platform and data protection baseline

Delivered as a responsive web application usable on current desktop and mobile browsers; there is no native app and no offline editing. Because staff span multiple regions, the broadest data-protection and security baseline applies (GDPR/NIS2 in the EU/UK and NERC CIP security expectations in North America), supported here by encryption of data in transit and at rest. Assumption: full-text search scoped to a user's access, version history, in-app/email notifications (via a transactional email provider requiring an API key such as <email-provider-api-key>), and audit logging of sensitive-content access are recognised compliance-relevant capabilities from the understanding but are deferred beyond this Lightweight MVP. Assumption: target scale is organisation-internal (hundreds to low thousands of users) with standard high-availability expectations.

### US-015: Use the application across desktop and mobile browsers

**Priority:** high

> As a member of staff, I want the application to work on my desktop and mobile browser, so that I can read and edit notes from whatever device I have.

| ID | Given | When | Then |
|---|---|---|---|
| AC-028 | I open the application on a current desktop browser | I navigate, read, and edit notes | the layout and controls are usable and no feature requires a native app |
| AC-029 | I open the application on a current mobile browser | I view the home view, a space, and a note | the layout adapts to the smaller screen and the core actions remain usable |
| AC-030 | I lose my network connection while using the application | I attempt to edit a note | I am informed a connection is required, since offline editing is not supported in this version |

### US-016: Protect data in transit and at rest

**Priority:** high

> As a security-responsible administrator, I want notes, attachments and personal data to be encrypted in transit and at rest, so that the organisation meets its data-protection and security obligations across regions.

| ID | Given | When | Then |
|---|---|---|---|
| AC-031 | a user exchanges data with the application or its API | requests and responses are transmitted | the traffic is encrypted in transit |
| AC-032 | notes, attachments and personal data are stored in the application's databases and object storage | the data is persisted | it is encrypted at rest |
<!-- sdlc:auto:end epics -->
