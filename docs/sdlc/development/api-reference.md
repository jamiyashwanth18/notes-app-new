# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| POST | /admin/users/{id}/deactivate | deactivate_user | `backend/app/routers/admin.py:52` | — |
| PUT | /admin/users/{id}/role | assign_user_role | `backend/app/routers/admin.py:25` | — |
| POST | /auth/login | login | `backend/app/auth.py:246` | — |
| POST | /auth/logout | logout | `backend/app/routers/sso_auth.py:70` | — |
| GET | /auth/me | me | `backend/app/auth.py:254` | — |
| GET | /auth/sso/callback | sso_callback | `backend/app/routers/sso_auth.py:41` | — |
| GET | /auth/sso/login | sso_login | `backend/app/routers/sso_auth.py:35` | Redirect the browser to the corporate identity provider to begin SSO sign-in. |
| GET | /health | health | `backend/app/main.py:94` | Liveness probe, and the only route here that is not a stub. |
| GET | /home | home | `backend/app/routers/stubs.py:43` | Home view scoped to the caller's spaces and recently viewed notes (US-014). |
| GET | /me | me | `backend/app/routers/sso_auth.py:61` | Return the signed-in user's identity and global role, read from their session. |
| DELETE | /notes/{id} | delete_note | `backend/app/routers/notes.py:168` | — |
| GET | /notes/{id} | get_note | `backend/app/routers/notes.py:113` | — |
| PUT | /notes/{id} | edit_note | `backend/app/routers/notes.py:133` | — |
| GET | /spaces | list_spaces | `backend/app/routers/spaces.py:63` | — |
| POST | /spaces | create_space | `backend/app/routers/spaces.py:41` | — |
| GET | /spaces/{id} | get_space | `backend/app/routers/stubs.py:54` | — |
| POST | /spaces/{id}/members | add_member | `backend/app/routers/spaces.py:74` | — |
| DELETE | /spaces/{id}/members/{user_id} | remove_member | `backend/app/routers/spaces.py:117` | — |
| GET | /spaces/{id}/notes | list_space_notes_route | `backend/app/routers/notes.py:58` | — |
| POST | /spaces/{id}/notes | create_space_note | `backend/app/routers/notes.py:80` | — |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- GET /attachments/{id}/download
- POST /notes/{id}/attachments
- POST /spaces/{id}/folders
- PUT /notes/{id}/location

**Code only:**

- GET /auth/me
- POST /auth/login
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `0aadacd`
<!-- sdlc:auto:end source -->
