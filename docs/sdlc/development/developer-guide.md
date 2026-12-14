# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `094f89e` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
NOTES_APP_new is a Quorq-generated notes application consisting of two separately runnable apps in one repo. The frontend (frontend/) is a Vite + React 19 single-page app with approved, reviewed screens that currently run against seeded sample data rather than live API calls. The backend (backend/) is a FastAPI 0.115 service backed by SQLAlchemy/Alembic (PostgreSQL in production, SQLite by default locally); only its health check, SSO-based authentication, and admin role/deactivation endpoints are implemented, while the home/spaces/notes endpoints are typed stub placeholders awaiting a later story. The architecture also anticipates PostgreSQL, Meilisearch and Redis services, wired up via docker-compose.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for the frontend, Vite 6 / React 19 toolchain)
- Python 3.12 (matches backend/Dockerfile base image)
- pip
- Docker and docker-compose (to run PostgreSQL, Meilisearch, Redis locally)
- Playwright browser binaries (installed via npm script, for e2e tests)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository
2. Backend: cd backend && pip install -r requirements.txt
3. Start the backend: uvicorn app.main:app --reload (runs Alembic migrations and seeds initial users automatically on startup; defaults to a local SQLite file app.db if DATABASE_URL is not set)
4. Frontend: cd frontend && npm install
5. Start the frontend: npm run dev (served by Vite, default dev server origin http://localhost:5173, allowed by the backend's CORS config)
6. Optional: docker-compose up -d from the repo root to start PostgreSQL, Meilisearch and Redis for the full architecture
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev server | `uvicorn app.main:app --reload` | Runs the FastAPI app from backend/, applying Alembic migrations and seeding users on startup |
| frontend dev server | `npm run dev` | Starts the Vite dev server for the React SPA |
| frontend build | `npm run build` | Bundles the app with Vite (does not typecheck) |
| frontend preview | `npm run preview` | Serves the production build locally |
| export openapi / regen client | `npm run gen:api` | Exports the backend's OpenAPI schema and regenerates the typed frontend API client/schema |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend` | FastAPI service: app code, Alembic migrations, tests, scripts |
| `backend/app` | Application package: main entrypoint, models, schemas, routers, auth, database, services |
| `backend/app/routers` | One router per architecture component (admin, sso_auth, stubs) |
| `backend/alembic` | Alembic migration environment and versioned migration scripts (schema source of truth) |
| `backend/tests` | Pytest unit and integration tests, split into tests/unit and tests/integration |
| `backend/scripts` | Utility scripts, e.g. export_openapi.py and smoke.py |
| `frontend` | Vite + React SPA: approved screens running on seeded sample data |
| `frontend/src` | Application source: screens, blocks (UI building blocks), lib (brand/ui/icons/api helpers), generated API client |
| `frontend/src/screens` | One module per approved screen (SignIn, Home, Space, Note, Admin) |
| `frontend/src/api` | Generated OpenAPI client, schema types, and hand-written client wrapper |
| `frontend/e2e` | Playwright acceptance test specs and support helpers |
| `.devcontainer` | Dev container configuration for a consistent development environment |
| `.quorq` | Quorq platform metadata (handoff and project-start records) |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend request/response models are Pydantic classes inheriting from ApiModel, which serializes fields as camelCase JSON (app/api_model.py)
- One FastAPI router per architecture component, included in app/main.py (auth, sso_auth, admin, stubs)
- Unimplemented endpoints are generated as typed stub handlers returning a placeholder shape rather than raising, keeping the OpenAPI document complete (app/routers/stubs.py)
- Database schema changes are made only through Alembic migrations in backend/alembic/versions, never via SQLAlchemy create_all
- Backend session dependency is request-scoped via app/database.py's get_db, one SQLAlchemy Session per request
- Protected routes depend on current_sso_user / current_user, consistently enforcing session validity and admin-only checks (app/auth.py, app/services.py)
- Frontend screens live one-per-file under src/screens/, built against the shared component/icon vocabulary in src/lib/ui.tsx and src/lib/icons.tsx
- Frontend API types/client are generated, not hand-written (npm run gen:api), and excluded from frontend test coverage
- Frontend component tests sit beside the component they cover; Playwright e2e specs live separately under e2e/
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend unit/integration tests | `pytest` | Runs backend/tests (unit and integration); per README/TESTING.md this requires a PostgreSQL database rather than the SQLite default |
| backend lint | `ruff check .` | Lints the backend codebase |
| backend format | `ruff format .` | Formats the backend codebase |
| frontend unit tests | `npm run test` | Runs Vitest component tests under src/ |
| frontend lint | `npm run lint` | Runs ESLint over the frontend app (also used as a development gate) |
| frontend typecheck | `npm run typecheck` | Runs tsc --noEmit; not enforced by build but worth keeping green |
| frontend e2e | `npm run test:e2e` | Runs Playwright specs from e2e/; boots the backend and a production frontend build locally unless E2E_BASE_URL is set |
| e2e browser install | `npm run test:e2e:install` | Installs the Chromium browser Playwright needs before first e2e run |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend fails to start with an alembic.ini error | Ensure alembic.ini and the alembic/ directory remain alongside app/ (they must be present for prepare_database() in app/main.py to run migrations) |
| Frontend calls to the API are rejected by CORS in the browser | Set ALLOWED_ORIGINS on the backend to include the frontend's origin, or run the frontend on the default dev origins (http://localhost:5173 or http://127.0.0.1:5173) the backend already allows |
| pytest fails against the default local setup | The backend test suite expects PostgreSQL rather than the default SQLite app.db; point DATABASE_URL at a PostgreSQL instance (e.g. via docker-compose's db service) as described in TESTING.md |
| npm run build succeeds but tsc reports errors | This is expected for some generated screens; run npm run typecheck separately to see and fix type errors before treating the codebase as production-ready |
| Playwright e2e run can't reach the backend/frontend | Without E2E_BASE_URL set, Playwright expects a backend virtualenv at backend/.venv and will boot both the backend (port 8000) and a built frontend preview (port 4173) itself; ensure backend/.venv is created and dependencies installed first |
<!-- sdlc:auto:end troubleshooting -->
