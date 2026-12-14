# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Staff sign in via corporate enterprise SSO (SAML/OIDC) with no application-held passwords; role-based permissions (admin, space owner, member) govern access; session security outcomes are defined without prescribing a specific cookie/token mechanism.

Goal: enable enterprise sign-in and access roles. Assumption stated: authentication is delegated entirely to the corporate identity provider, so the app does not store user passwords; any SSO connection credentials are held as placeholders (e.g. <sso-client-secret>) and never shown in the UI. Web app and API run on separate web addresses. Session security is described as verifiable outcomes rather than a prescribed mechanism.

**Related:** US-001, US-002, US-003

### EPIC-002 · approved · source: planning:EPIC-002

Notes are organised into team spaces with controlled membership, each space enforcing its own access control so sensitive content is restricted to specific people.

Goal: team spaces and controlled membership. Assumption stated: access is controlled at the space level via membership and owner/member/admin roles; there is no formal sensitivity-classification labelling in this MVP. Assumption stated: invitation notifications (in-app and email) are deferred beyond this Lightweight MVP -- a member added to a space sees it appear in their space list rather than receiving a notification.

**Related:** US-004, US-005, US-006

### EPIC-003 · approved · source: planning:EPIC-003

Members of a space create, collaboratively edit, and delete rich-text notes within the space.

Goal: rich-text notes and collaboration. Assumption stated: this is a responsive web app with no offline editing -- editing requires a connection. Assumption stated: version/edit history is deferred beyond this Lightweight MVP, so only current note content is kept, with no in-product version timeline.

**Related:** US-007, US-008, US-009

### EPIC-004 · approved · source: planning:EPIC-004

Within a space, notes can be arranged into folders and labelled with tags so teams can structure and find their content.

Goal: organise notes with folders and tags. No additional assumptions stated beyond the epic description.

**Related:** US-010, US-011

### EPIC-005 · approved · source: planning:EPIC-005

Members attach files to notes, with attachments stored in the organisation's cloud object storage and access-controlled to space members only.

Goal: file attachments. Assumption stated: attachments are stored in the organisation's cloud object storage and access-controlled so only members of the containing space can retrieve them. Any storage credentials are configured as placeholders (e.g. <object-storage-access-key>) and never exposed in the UI.

**Related:** US-012, US-013

### EPIC-006 · approved · source: planning:EPIC-006

A home view gives each signed-in user a starting point showing the spaces they belong to and their recent notes, scoped to what they are permitted to see.

Goal: home view. No additional assumptions stated beyond the epic description.

**Related:** US-014

### EPIC-007 · approved · source: planning:EPIC-007

Delivered as a responsive web app (desktop and mobile browsers, no native app, no offline editing); because staff span multiple regions, the broadest applicable data-protection/security baseline applies, supported by encryption in transit and at rest.

Goal: responsive web platform and data protection baseline. Baseline cited: GDPR/NIS2 (EU/UK) and NERC CIP security expectations (North America). Assumption stated: full-text search scoped to access, version history, in-app/email notifications (via a transactional email provider requiring an API key such as <email-provider-api-key>), and audit logging of sensitive-content access are recognised compliance-relevant capabilities but are deferred beyond this Lightweight MVP. Assumption stated: target scale is organisation-internal (hundreds to low thousands of users) with standard high-availability expectations.

**Related:** US-015, US-016

### SPRINT-1 · draft · source: planning:Sprint 1

First sprint of plan v1, capacity 30, goal EPIC-001 (Enterprise sign-in and access roles).

Sprint 1 goal: EPIC-001 Enterprise sign-in and access roles. Capacity: 30 points. Stories assigned sum to 21 points (US-001=8 integration-agent, US-002=5 backend-agent, US-003=8 backend-agent), leaving headroom against the 30-point capacity. Sub-tasks for US-001 and US-003 are attached to the plan verbatim.

**Related:** EPIC-001, US-001, US-002, US-003

### SPRINT-2 · draft · source: planning:Sprint 2

Second sprint of plan v1, capacity 30, goal EPIC-002 (Team spaces and controlled membership).

Sprint 2 goal: EPIC-002 Team spaces and controlled membership. Capacity: 30 points. Stories assigned sum to 13 points (US-004=3, US-005=5, US-006=5), all backend-agent.

**Related:** EPIC-002, US-004, US-005, US-006

### SPRINT-3 · draft · source: planning:Sprint 3

Third sprint of plan v1, capacity 30, goal EPIC-003 (Rich-text notes and collaboration).

Sprint 3 goal: EPIC-003 Rich-text notes and collaboration. Capacity: 30 points. Stories assigned sum to 15 points (US-007=8 frontend-agent, US-008=5 backend-agent, US-009=2 backend-agent). Sub-tasks for US-007 are attached to the plan verbatim.

**Related:** EPIC-003, US-007, US-008, US-009

### SPRINT-4 · draft · source: planning:Sprint 4

Fourth sprint of plan v1, capacity 30, combined goal across EPIC-004 (folders/tags), EPIC-005 (attachments) and EPIC-006 (home view).

Sprint 4 goal: EPIC-004 Organise notes with folders and tags + EPIC-005 File attachments + EPIC-006 Home view. Capacity: 30 points. Stories assigned sum to 26 points (US-010=5, US-011=5, US-012=8 integration-agent, US-013=3 integration-agent, US-014=5), remainder backend-agent unless noted. Sub-tasks for US-012 are attached to the plan verbatim.

**Related:** EPIC-004, EPIC-005, EPIC-006, US-010, US-011, US-012, US-013, US-014

### SPRINT-5 · draft · source: planning:Sprint 5

Fifth sprint of plan v1, capacity 30, goal 'Non-functional requirements and validation', aligning with EPIC-007's responsive-platform and data-protection stories.

Sprint 5 goal: Non-functional requirements and validation. Capacity: 30 points. The plan's item list assigns US-015 (5 points, frontend-agent) and US-016 (5 points, devops-agent) with no explicit sprint tag in the item table; both are the only remaining unassigned stories and correspond to EPIC-007, which matches this sprint's stated goal.

**Related:** EPIC-007, US-015, US-016
<!-- sdlc:auto:end narrative -->
