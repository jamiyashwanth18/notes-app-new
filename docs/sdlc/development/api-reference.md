# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| POST | /auth/login | login | `backend/app/auth.py:130` | — |
| GET | /auth/me | me | `backend/app/auth.py:138` | — |
| GET | /health | health | `backend/app/main.py:88` | Liveness probe, and the only route here that is not a stub. |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- DELETE /notes/{id}
- DELETE /spaces/{id}/members/{user_id}
- GET /attachments/{id}/download
- GET /auth/sso/callback
- GET /auth/sso/login
- GET /home
- GET /me
- GET /notes/{id}
- GET /spaces
- GET /spaces/{id}
- GET /spaces/{id}/notes
- POST /admin/users/{id}/deactivate
- POST /auth/logout
- POST /notes/{id}/attachments
- POST /spaces
- POST /spaces/{id}/folders
- POST /spaces/{id}/members
- POST /spaces/{id}/notes
- PUT /admin/users/{id}/role
- PUT /notes/{id}
- PUT /notes/{id}/location

**Code only:**

- GET /auth/me
- POST /auth/login
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `b9d2ab8`
<!-- sdlc:auto:end source -->
