# Sprint Plan

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start sprints -->
## Sprint 1: Sprint 1

EPIC-001 Enterprise sign-in and access roles

Capacity: 30 points · Committed: 21

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-001 | Story | Sign in through corporate SSO | 8 | integration-agent | — |
| ↳ US-001-T1 | Task | Implement SSO login and callback endpoints | — | integration-agent | — |
| ↳ US-001-T2 | Task | Implement session creation and /me endpoint | — | backend-agent | — |
| ↳ US-001-T3 | Task | Build sign-in entry point and failure UI | — | frontend-agent | — |
| US-002 | Story | Sessions expire and signing out ends access | 5 | backend-agent | US-001 |
| US-003 | Story | Role-based permissions | 8 | backend-agent | US-001 |
| ↳ US-003-T1 | Task | Implement role assignment endpoint and role checks | — | backend-agent | — |
| ↳ US-003-T2 | Task | Implement account deactivation ending active sessions | — | backend-agent | — |
| ↳ US-003-T3 | Task | Add role-based UI gating for admin actions | — | frontend-agent | — |

## Sprint 2: Sprint 2

EPIC-002 Team spaces and controlled membership

Capacity: 30 points · Committed: 13

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-004 | Story | Create a team space | 3 | backend-agent | US-001 |
| US-005 | Story | Manage space membership | 5 | backend-agent | US-004 |
| US-006 | Story | Per-space access control for sensitive content | 5 | backend-agent | US-004, US-005 |

## Sprint 3: Sprint 3

EPIC-003 Rich-text notes and collaboration

Capacity: 30 points · Committed: 15

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-007 | Story | Create a rich-text note | 8 | frontend-agent | US-004, US-006 |
| ↳ US-007-T1 | Task | Add notes data model and migration | — | backend-agent | — |
| ↳ US-007-T2 | Task | Implement create and read note endpoints | — | backend-agent | — |
| ↳ US-007-T3 | Task | Build rich-text editor component | — | frontend-agent | — |
| US-008 | Story | Edit a note collaboratively | 5 | backend-agent | US-007 |
| US-009 | Story | Delete a note | 2 | backend-agent | US-007 |

## Sprint 4: Sprint 4

EPIC-004 Organise notes with folders and tags + EPIC-005 File attachments + EPIC-006 Home view

Capacity: 30 points · Committed: 26

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-010 | Story | Organise notes into folders | 5 | backend-agent | US-007 |
| US-012 | Story | Attach a file to a note | 8 | integration-agent | US-007 |
| ↳ US-012-T1 | Task | Implement S3 upload integration with size-limit validation | — | integration-agent | — |
| ↳ US-012-T2 | Task | Implement attachment metadata endpoint | — | backend-agent | — |
| ↳ US-012-T3 | Task | Build attachment upload UI with error handling | — | frontend-agent | — |
| US-014 | Story | See my spaces and recent notes on the home view | 5 | backend-agent | US-004, US-007 |
| US-011 | Story | Label notes with tags | 5 | backend-agent | US-007 |
| US-013 | Story | View and download attachments | 3 | integration-agent | US-012 |

## Sprint 5: Sprint 5

Non-functional requirements and validation

Capacity: 30 points · Committed: 10

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-015 | Story | Use the application across desktop and mobile browsers | 5 | frontend-agent | US-007, US-014 |
| US-016 | Story | Protect data in transit and at rest | 5 | devops-agent | — |

## Unscheduled

_Nothing unscheduled._
<!-- sdlc:auto:end sprints -->
