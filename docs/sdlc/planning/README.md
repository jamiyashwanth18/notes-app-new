# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Staff sign in via corporate enterprise SSO (SAML/OIDC), and role-based permissions (admin, space owner, member) govern what each user can do.

Assumption: authentication is delegated entirely to the corporate identity provider; the application stores no user passwords, and any SSO configuration credentials are held as placeholders and never shown in the UI. Session security is described as verifiable outcomes rather than a prescribed cookie/token mechanism, with the web app and API running on separate addresses.

**Related:** US-001, US-002, US-003

### EPIC-002 · approved · source: planning:EPIC-002

Notes are organised into team spaces with controlled membership, so sensitive content is restricted to specific people rather than open to all staff.

Assumption: access is controlled at the space level through membership and owner/member/admin roles; no formal sensitivity-classification labelling exists in this MVP. Assumption: invitation notifications (in-app and email) are deferred beyond this Lightweight MVP; a newly added member simply sees the space appear in their list.

**Related:** US-004, US-005, US-006

### EPIC-003 · approved · source: planning:EPIC-003

Members of a space can create, edit, and delete rich-text notes, collaborating on shared content within the space.

Assumption: responsive web app only, no offline editing -- editing requires a connection. Assumption: version/edit history is deferred beyond this Lightweight MVP, so this version keeps only current note content without an in-product version timeline.

**Related:** US-007, US-008, US-009

### EPIC-004 · approved · source: planning:EPIC-004

Within a space, notes can be arranged into folders and labelled with tags so teams can structure and find content.

Covers folder creation/movement of notes and tag-based filtering across a space's notes.

**Related:** US-010, US-011

### EPIC-005 · approved · source: planning:EPIC-005

Members can attach files to notes, stored in the organisation's cloud object storage and access-controlled by space membership.

Assumption: attachments are stored in organisation cloud object storage and access-controlled so only space members can retrieve them. Any storage credentials are configured as placeholders and never exposed in the UI.

**Related:** US-012, US-013

### EPIC-006 · approved · source: planning:EPIC-006

A home view gives each signed-in user a starting point showing the spaces they belong to and their recent notes, scoped to permitted access.

Lists spaces the user belongs to and recently viewed/edited notes; notes or spaces the user is not permitted to access never appear.

**Related:** US-014

### EPIC-007 · approved · source: planning:EPIC-007

Delivered as a responsive web application usable on current desktop and mobile browsers, with a multi-region data-protection and security baseline applied via encryption in transit and at rest.

No native app and no offline editing. Because staff span multiple regions, the broadest baseline applies (GDPR/NIS2 in the EU/UK and NERC CIP security expectations in North America). Assumption: full-text search scoped to access, version history, in-app/email notifications (via a transactional email provider requiring an API key, held as a placeholder), and audit logging of sensitive-content access are recognised as compliance-relevant but deferred beyond this Lightweight MVP. Assumption: target scale is organisation-internal (hundreds to low thousands of users) with standard high-availability expectations.

**Related:** US-015, US-016
<!-- sdlc:auto:end narrative -->
