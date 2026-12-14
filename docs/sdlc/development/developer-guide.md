# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `0aadacd` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
NOTES_APP_new is a generated two-part application: a Vite + React 19 single-page frontend with approved, pre-built screens that currently run on seeded sample data, and a FastAPI 0.115 backend that implements SSO-based authentication, spaces, space membership, and rich-text notes backed by SQLAlchemy models and Alembic migrations. The backend defaults to a local SQLite file for easy bring-up but is designed to run against PostgreSQL 16 (via docker-compose) for tests and production, with optional Meilisearch and Redis services declared in docker-compose.yml. The frontend talks to the backend through a generated OpenAPI TypeScript client (src/api/client.ts, src/api/schema.ts).
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for Vite 6 / React 19 / TypeScript 5.6 tooling)
- Python 3.12 (matches backend/Dockerfile base image)
- pip
- Docker and docker-compose (for PostgreSQL/Meilisearch/Redis, used by backend tests and full-stack runs)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository
2. Copy .env.example to .env and fill in any values it defines
3. cd backend && pip install -r requirements.txt
4. (optional, for Postgres/Meilisearch/Redis) from the repo root run: docker compose up -d
5. cd backend && uvicorn app.main:app --reload   # applies Alembic migrations and seeds users on startup
6. In a second terminal: cd frontend && npm install
7. cd frontend && npm run dev
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `cd backend && uvicorn app.main:app --reload` | Runs the FastAPI app with auto-reload; applies Alembic migrations and seeds users on startup (app/main.py lifespan). |
| frontend dev | `cd frontend && npm run dev` | Starts the Vite dev server for the React SPA. |
| frontend build | `cd frontend && npm run build` | Bundles the app with Vite (does not typecheck). |
| frontend preview | `cd frontend && npm run preview` | Serves the production build locally. |
| frontend typecheck | `cd frontend && npm run typecheck` | Runs tsc --noEmit over the frontend. |
| docker-compose up | `docker compose up -d` | Starts PostgreSQL 16, Meilisearch, and two Redis instances defined in docker-compose.yml. |
| generate API client | `cd frontend && npm run gen:api` | Exports the backend's OpenAPI document (backend/scripts/export_openapi.py) and regenerates src/api/schema.ts via openapi-typescript. |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `.devcontainer` | Dev container configuration for a reproducible development environment. |
| `.quorq` | Platform metadata (handoff.json, project-start.json) used by the Quorq SDLC platform. |
| `backend` | FastAPI service: app code, Alembic migrations, tests, and scripts. |
| `backend/app` | Application source: main entrypoint, models, schemas, routers, auth, database, services, seed data. |
| `backend/alembic` | Alembic migration environment and versioned migration scripts for the database schema. |
| `backend/tests` | Pytest unit and integration tests, organized by user story (e.g. test_us007_notes.py). |
| `backend/scripts` | Utility scripts: export_openapi.py (generates the OpenAPI document) and smoke.py. |
| `frontend` | Vite + React SPA: approved screens, UI/component library, generated API client, and tests. |
| `frontend/src` | Application source: screens, blocks (reusable page/UI components), lib (api, ui, icons, brand), and the generated API client. |
| `frontend/e2e` | Playwright end-to-end acceptance tests. |
| `frontend/coverage` | Vitest coverage output (json-summary) read by the platform's dashboard. |
| `docker-compose.yml` | Defines local PostgreSQL, Meilisearch, and Redis services for development. |
| `sonar-project.properties` | SonarQube/SonarCloud static analysis configuration. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Pydantic schemas (app/schemas.py) all extend ApiModel (app/api_model.py), which serializes to camelCase JSON regardless of Python's snake_case field names.
- One FastAPI router per owning architecture component (admin.py, notes.py, spaces.py, sso_auth.py, stubs.py), each declaring its final request/response models and documented error responses even before full behavior is implemented.
- Business logic lives in app/services.py; routers stay thin, calling services and committing the session afterward.
- Domain errors are shared (status, message) tuples defined in app/errors.py (e.g. NOT_SPACE_MEMBER, NOTE_NOT_FOUND) and referenced both in route `responses=` metadata and when raising.
- One SQLAlchemy model per entity in app/models.py, with the schema owned by Alembic migrations (backend/alembic/versions), never by create_all.
- Session/auth state is a server-side opaque bearer token (UserSession.token_hash); a 401 response means the session is gone and the frontend should clear its stored token and redirect to sign-in (frontend/src/lib/api.ts).
- Frontend screens are one module per approved design under src/screens/, composed from the shared block/UI vocabulary in src/blocks/ and src/lib/ui.tsx, with brand tokens in src/lib/brand.ts and index.css.
- The frontend API client (src/api/client.ts, src/api/schema.ts) is generated from the backend's OpenAPI document via `npm run gen:api` and is excluded from lint/test coverage as generated code.
- Backend and frontend test files sit beside the code they cover (component tests in src/screens/, unit/integration tests split under backend/tests/unit and backend/tests/integration).
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `cd backend && pytest` | Runs unit and integration tests (pytest.ini sets pythonpath and writes a JUnit report to reports/junit/pytest.xml); see TESTING.md for PostgreSQL requirements. |
| backend lint | `cd backend && ruff check .` | Lints the backend Python code. |
| backend format check | `cd backend && ruff format .` | Formats backend Python code with Ruff. |
| frontend unit tests | `cd frontend && npm test` | Runs Vitest component tests beside the components they cover, with coverage output to frontend/coverage. |
| frontend lint | `cd frontend && npm run lint` | Runs ESLint across the frontend; this is the gate the platform runs during development. |
| frontend e2e install | `cd frontend && npm run test:e2e:install` | Installs the Chromium browser Playwright needs, before running e2e tests. |
| frontend e2e tests | `cd frontend && npm run test:e2e` | Runs Playwright acceptance tests from frontend/e2e; without E2E_BASE_URL it boots the backend (SQLite) and a production frontend build itself. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend fails to start with a RuntimeError about alembic.ini being missing. | Ensure alembic.ini and the alembic/ directory sit beside backend/app/ (they must be present alongside app/main.py); the Dockerfile copies both into the image for this reason. |
| Frontend calls to the backend are blocked by the browser with a CORS error. | Set the ALLOWED_ORIGINS environment variable (comma-separated) to the frontend's actual origin; in development the backend already allows http://localhost:5173 and http://127.0.0.1:5173 by default (app/main.py). |
| `npm run build` succeeds but deployment later fails on type errors. | `npm run build` does not typecheck; run `npm run typecheck` (tsc --noEmit) and fix errors before relying on a build succeeding. |
| Playwright e2e tests time out or fail to find a server. | Run `npm run test:e2e:install` first to fetch Chromium; without E2E_BASE_URL, Playwright boots the backend via `.venv/bin/python` in backend/, so ensure a virtualenv with the backend's requirements installed exists at backend/.venv, or set E2E_BASE_URL to point at an already-running deployment. |
| `pytest` fails or behaves unexpectedly when run from a different directory. | Run pytest from backend/ (pytest.ini sets pythonpath = . so `import app` resolves); see TESTING.md for PostgreSQL-specific requirements for the full suite. |
<!-- sdlc:auto:end troubleshooting -->
