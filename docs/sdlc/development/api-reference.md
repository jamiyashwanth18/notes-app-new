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
| GET | /health | health | `backend/app/main.py:92` | Liveness probe, and the only route here that is not a stub. |
| GET | /home | home | `backend/app/routers/stubs.py:51` | Home view scoped to the caller's spaces and recently viewed notes (US-014). |
| GET | /me | me | `backend/app/routers/sso_auth.py:61` | Return the signed-in user's identity and global role, read from their session. |
| GET | /notes/{id} | get_note | `backend/app/routers/stubs.py:79` | Read a note (US-014). Not yet implemented beyond the placeholder; refused |
| POST | /spaces | create_space | `backend/app/routers/stubs.py:62` | — |
| GET | /spaces/{id} | get_space | `backend/app/routers/stubs.py:71` | Read a space (US-014). Not yet implemented beyond the placeholder; refused |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- DELETE /notes/{id}
- DELETE /spaces/{id}/members/{user_id}
- GET /attachments/{id}/download
- GET /spaces
- GET /spaces/{id}/notes
- POST /notes/{id}/attachments
- POST /spaces/{id}/folders
- POST /spaces/{id}/members
- POST /spaces/{id}/notes
- PUT /notes/{id}
- PUT /notes/{id}/location

**Code only:**

- GET /auth/me
- POST /auth/login
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `094f89e`
<!-- sdlc:auto:end source -->
