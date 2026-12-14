# Traceability Matrix

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start legend -->
Built from recorded links, not written by a model: requirement key → plan item (`source_stable_key`) → development ticket (`stable_key`) → the ticket's test steps → the last live deployment that started after the work finished. **AC tests** counts the story's acceptance criteria that have a test case, and those whose test cases all passed in the latest finished E2E run. **Tests** counts the tests written for the story, and **Result** how many last passed, how many failed and when, as of this page's generation; the Documentation tab shows them live.
<!-- sdlc:auto:end legend -->

<!-- sdlc:auto:start matrix -->
| Requirement | Epic | Title | Plan items | Sprint | Design | Code | Commits | Ticket | Test step | Tests | Result | AC tests | Deployed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| US-001 | EPIC-001 | Sign in through corporate SSO | US-001, US-001-T1, US-001-T2, US-001-T3 | 1 | GET /auth/sso/callback, GET /auth/sso/login, GET /me, api, db, sessions, sso, users, web | backend/alembic/versions/0002_sso_sessions.py, backend/app/auth.py, backend/app/errors.py, backend/app/main.py, backend/app/models.py +32 more | ef8345b | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-002 | EPIC-001 | Sessions expire and signing out ends access | US-002 | 1 | GET /me, POST /auth/logout, api, cache, db, sessions | .env.example, backend/app/auth.py, backend/app/routers/sso_auth.py, backend/app/schemas.py, backend/tests/integration/test_auth.py +7 more | cf12774 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-003 | EPIC-001 | Role-based permissions | US-003, US-003-T1, US-003-T2, US-003-T3 | 1 | POST /admin/users/{id}/deactivate, PUT /admin/users/{id}/role, api, cache, db, sessions, users, web | backend/alembic/versions/0003_user_active.py, backend/app/auth.py, backend/app/errors.py, backend/app/main.py, backend/app/models.py +10 more | 413bb89 | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-004 | EPIC-002 | Create a team space | US-004 | 2 | GET /spaces, POST /spaces, api, db, space_memberships, spaces | backend/alembic/versions/0004_spaces.py, backend/app/errors.py, backend/app/main.py, backend/app/models.py, backend/app/routers/spaces.py +9 more | 679a346 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-005 | EPIC-002 | Manage space membership | US-005 | 2 | DELETE /spaces/{id}/members/{user_id}, POST /spaces/{id}/members, api, db, space_memberships, spaces | backend/app/errors.py, backend/app/routers/spaces.py, backend/app/schemas.py, backend/app/services.py, backend/tests/integration/test_us005_space_membership.py +5 more | 8f7deb5 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-006 | EPIC-002 | Per-space access control for sensitive content | US-006 | 2 | GET /notes/{id}, GET /spaces/{id}, GET /spaces/{id}/notes, api, cache, db, notes, space_memberships, spaces | backend/alembic/versions/0005_notes.py, backend/app/errors.py, backend/app/models.py, backend/app/routers/stubs.py, backend/app/schemas.py +7 more | f331392 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-007 | EPIC-003 | Create a rich-text note | US-007, US-007-T1, US-007-T2, US-007-T3 | 3 | GET /notes/{id}, GET /spaces/{id}/notes, POST /spaces/{id}/notes, api, db, notes, web | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-008 | EPIC-003 | Edit a note collaboratively | US-008 | 3 | PUT /notes/{id}, api, db, notes, web | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-009 | EPIC-003 | Delete a note | US-009 | 3 | DELETE /notes/{id}, api, db, notes | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-010 | EPIC-004 | Organise notes into folders | US-010 | 4 | POST /spaces/{id}/folders, PUT /notes/{id}/location, api, db, folders, notes | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-011 | EPIC-004 | Label notes with tags | US-011 | 4 | GET /spaces/{id}/notes, PUT /notes/{id}, api, db, note_tags, tags | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-012 | EPIC-005 | Attach a file to a note | US-012, US-012-T1, US-012-T2, US-012-T3 | 4 | POST /notes/{id}/attachments, api, attachments, db, objectstore, web | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-013 | EPIC-005 | View and download attachments | US-013 | 4 | GET /attachments/{id}/download, api, attachments, db, objectstore | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-014 | EPIC-006 | See my spaces and recent notes on the home view | US-014 | 4 | GET /home, api, cache, db, note_views, notes, spaces, web | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-015 | EPIC-007 | Use the application across desktop and mobile browsers | US-015 | 5 | web | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-016 | EPIC-007 | Protect data in transit and at rest | US-016 | 5 | api, attachments, db, notes, objectstore, users, web | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
<!-- sdlc:auto:end matrix -->
