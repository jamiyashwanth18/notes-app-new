# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `b9d2ab8` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
NOTES_APP_new is a generated two-part monorepo for a notes application: a Vite + React 19 single-page frontend that implements the approved, reviewed screens against seeded sample data, and a FastAPI 0.115 backend that currently only exposes health/auth scaffolding plus stub routes generated from the approved API spec. The backend persists through SQLAlchemy models migrated with Alembic (SQLite by default, PostgreSQL 16 for tests/production), and authenticates users with bcrypt password hashing and PyJWT bearer tokens. The frontend talks to the backend through a generated OpenAPI client and a thin fetch/session wrapper; docker-compose also provisions PostgreSQL, Meilisearch and Redis for the approved architecture, though no backend code shown yet wires to them.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Python 3.12 (matches backend/Dockerfile base image)
- Node.js compatible with Vite 6 / React 19 (current LTS recommended)
- pip and a virtual environment tool for the backend
- PostgreSQL 16 (required for backend pytest, see TESTING.md; SQLite is only the local dev default)
- Docker and Docker Compose (optional, to run db/meilisearch/redis via docker-compose.yml)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository and cd into it
2. Copy .env.example to .env and fill in values the code reads (e.g. DATABASE_URL, ALLOWED_ORIGINS, VITE_API_BASE_URL, VITE_API_PROJECT_ID)
3. cd backend && python -m venv .venv && source .venv/bin/activate (or equivalent) && pip install -r requirements.txt
4. Start the backend once to let it run its Alembic migrations and seed users: uvicorn app.main:app --reload
5. In a second shell, cd frontend && npm install
6. Run npm run dev to start the frontend against the backend (defaults to http://localhost:8000 if VITE_API_BASE_URL is unset)
7. Optional: docker compose up -d from the repo root to start PostgreSQL, Meilisearch and Redis for the approved architecture
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev server | `cd backend && uvicorn app.main:app --reload` | Runs the FastAPI app; on startup it applies Alembic migrations and seeds initial users |
| frontend dev server | `cd frontend && npm run dev` | Starts the Vite dev server for the React SPA |
| frontend build | `cd frontend && npm run build` | Bundles the app with Vite (does not typecheck) |
| frontend preview | `cd frontend && npm run preview` | Serves the production build locally |
| generate API client | `cd frontend && npm run gen:api` | Exports the backend's OpenAPI spec and regenerates src/api/schema.ts via openapi-typescript |
| docker services | `docker compose up -d` | Starts PostgreSQL, Meilisearch and Redis containers defined in docker-compose.yml |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend/` | FastAPI service: entrypoint, models, schemas, auth, database session handling, seeding, and generated routers |
| `backend/app/` | Application code -- main.py entrypoint/lifespan, auth.py (login/me routes), models.py, schemas.py, database.py, services.py, seed.py, routers/ |
| `backend/alembic/` | Alembic migration environment and versioned schema migrations (alembic/versions/) |
| `backend/scripts/` | export_openapi.py (exports the OpenAPI document) and smoke.py (smoke test script) |
| `backend/tests/` | pytest suite: unit/ and integration/ tests, plus shared conftest.py fixtures |
| `frontend/` | Vite + React 19 single-page application implementing the approved, reviewed screens |
| `frontend/src/` | App source: blocks/ (reusable UI building blocks), lib/ (api.ts, ui.tsx, icons.tsx, navigate.ts), api/ (generated OpenAPI client and schema), main.tsx entrypoint |
| `frontend/e2e/` | Playwright end-to-end specs and support helpers |
| `.devcontainer/` | VS Code devcontainer configuration for a consistent development environment |
| `docker-compose.yml` | Local services: PostgreSQL 16, Meilisearch, and two Redis instances (db/cache and queue) |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend routes are generated as typed stubs (StubResponse) until implemented, one router per architecture component and one route per declared endpoint
- All Pydantic models extend ApiModel (app/api_model.py) so backend JSON uses camelCase while Python code stays snake_case
- Database schema is managed exclusively through Alembic migrations (alembic/versions/); SQLAlchemy's create_all is never used to evolve the schema
- One SQLAlchemy session per request via the get_db dependency in app/database.py
- Backend startup (lifespan) runs migrations and seeding lazily at app start, not at import time, so importing the app never opens a DB connection
- CORS origins come from the ALLOWED_ORIGINS env var in deployment, defaulting to the local Vite dev server origins
- Frontend API calls go only through the generated client in src/api/client.ts (regenerated with npm run gen:api), never raw fetch
- Session auth token is stored in localStorage (src/lib/api.ts) and sent as a bearer header ahead of the shared project bearer
- Test and coverage reports are written to fixed reports/junit/ (and frontend coverage/) paths for platform dashboards, not the tooling's defaults
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `cd backend && pytest` | Runs unit and integration tests against PostgreSQL (see TESTING.md); writes JUnit XML to reports/junit/pytest.xml |
| backend lint | `cd backend && ruff check .` | Lints the backend Python code |
| backend format check | `cd backend && ruff format .` | Formats backend Python code with ruff |
| frontend unit tests | `cd frontend && npm run test` | Runs Vitest component tests colocated with components; writes JUnit XML and v8 coverage |
| frontend typecheck | `cd frontend && npm run typecheck` | Runs tsc --noEmit (not run by build) |
| frontend lint | `cd frontend && npm run lint` | Runs ESLint over the whole frontend app |
| frontend e2e install | `cd frontend && npm run test:e2e:install` | Installs the Chromium browser Playwright needs |
| frontend e2e tests | `cd frontend && npm run test:e2e` | Runs Playwright acceptance tests from e2e/; boots backend+preview locally unless E2E_BASE_URL is set |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| pytest fails to connect to a database | Backend tests require PostgreSQL, not the SQLite dev default -- start it via `docker compose up -d db` (or your own instance) and point DATABASE_URL at it, per TESTING.md |
| Frontend requests are blocked by CORS | Set ALLOWED_ORIGINS on the backend to the frontend's origin (comma-separated); without it only the local Vite dev origins are allowed |
| `alembic.ini is missing beside app/` error on startup | Ensure alembic.ini and the alembic/ directory are present alongside app/ (the Dockerfile copies both); don't run the app from a partial checkout |
| `npm run gen:api` fails to find a Python interpreter | Create backend/.venv with the backend dependencies installed, or set the PYTHON env var to a Python with the backend requirements installed before running gen:api |
| Playwright e2e run fails before any test executes | Run `npm run test:e2e:install` first to fetch the Chromium browser; without E2E_BASE_URL the suite also needs the backend's .venv in place since it boots the backend locally |
| `npm run build` succeeds but deployment fails on type errors | Run `npm run typecheck` (tsc --noEmit) locally and fix reported errors before deploying, since build does not typecheck |
<!-- sdlc:auto:end troubleshooting -->
