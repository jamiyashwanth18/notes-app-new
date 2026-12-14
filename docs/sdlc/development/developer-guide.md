# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `d4425df` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
NOTES_APP_new is a generated monorepo with two independent apps: a FastAPI backend (backend/) and a Vite + React 19 SPA frontend (frontend/). The frontend contains the team's approved screens (sign-in, home, space, note, admin console) and currently runs on seeded sample data rather than live API calls. The backend implements corporate SSO sign-in, session management, admin role/deactivation endpoints, and space/note CRUD with access control, using SQLAlchemy models, Alembic migrations, and Pydantic schemas; routes not yet implemented return typed stub responses so the OpenAPI contract stays complete. The backend defaults to a local SQLite database for easy local startup, while docker-compose provides PostgreSQL, Meilisearch and Redis for the fuller architecture.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Python 3.12
- Node.js (for Vite 6 / React 19, per frontend package.json)
- pip
- npm
- Docker and docker-compose (for PostgreSQL, Meilisearch, Redis services in docker-compose.yml)
- PostgreSQL 16 (required to run backend pytest, per TESTING.md)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository.
2. Backend: cd backend && pip install -r requirements.txt
3. (Optional) set DATABASE_URL to point at PostgreSQL; otherwise the backend defaults to sqlite:///./app.db (backend/app/database.py)
4. Start the backend: uvicorn app.main:app --reload (runs Alembic migrations and seeds initial users on startup, per backend/app/main.py)
5. Frontend: cd frontend && npm install
6. Start the frontend: npm run dev
7. (Optional) bring up PostgreSQL/Meilisearch/Redis for the full architecture: docker-compose up (from the repository root)
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `uvicorn app.main:app --reload` | Run the FastAPI backend locally with auto-reload (from backend/) |
| backend lint | `ruff check .` | Lint the backend with Ruff (from backend/) |
| backend format | `ruff format .` | Format backend code with Ruff (from backend/) |
| frontend dev | `npm run dev` | Start the Vite dev server (from frontend/) |
| frontend build | `npm run build` | Bundle the frontend app with Vite (does not typecheck) |
| frontend preview | `npm run preview` | Serve the built frontend locally |
| frontend typecheck | `npm run typecheck` | Run tsc --noEmit over the frontend |
| frontend lint | `npm run lint` | Run ESLint over the whole frontend app |
| frontend format | `npm run format` | Apply Prettier formatting to the frontend |
| generate API client | `npm run gen:api` | Export the backend's OpenAPI schema and regenerate the typed frontend client (src/api/schema.ts) |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend/` | FastAPI service: app code, migrations, tests, Dockerfile |
| `backend/app/` | Application code: main entrypoint, models, schemas, auth, services, database setup |
| `backend/app/routers/` | One router per architecture component: admin, spaces, sso_auth, stubs |
| `backend/alembic/` | Alembic migration environment and versioned migration scripts (alembic/versions/) |
| `backend/tests/` | Pytest unit and integration tests |
| `backend/scripts/` | Helper scripts: export_openapi.py (generates OpenAPI JSON), smoke.py |
| `frontend/` | Vite + React 19 SPA: approved screens, UI library, tests, Playwright e2e specs |
| `frontend/src/screens/` | One module per approved screen (SignIn, Home, Space, Note, Admin) |
| `frontend/src/blocks/` | Shared composable UI blocks (forms, lists, tables, theme) screens are built from |
| `frontend/src/lib/` | API base/session-token helpers, brand tokens, icons, navigation, ui primitives |
| `frontend/src/api/` | Generated OpenAPI client and schema (openapi.json, schema.ts, client.ts) via npm run gen:api |
| `frontend/e2e/` | Playwright acceptance test specs |
| `.devcontainer/` | VS Code devcontainer configuration |
| `.quorq/` | Quorq platform metadata (handoff.json, project-start.json) |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend: one FastAPI router per approved architecture component (admin.py, spaces.py, sso_auth.py, stubs.py), included in app/main.py
- Backend: one SQLAlchemy model class per entity in app/models.py; schema matches Alembic migrations, never create_all
- Backend: Pydantic request/response models use the shared ApiModel base so JSON is camelCase (app/api_model.py), one pair per entity in app/schemas.py
- Backend: unimplemented routes return a typed StubResponse/placeholder rather than failing, keeping the OpenAPI doc complete
- Backend: DB session is request-scoped via the get_db dependency; auth state resolved via current_user/current_sso_user dependencies
- Frontend: one screen module per approved design under src/screens/, routed from src/App.tsx
- Frontend: component tests live beside the component they cover (e.g. Admin.test.tsx next to Admin.tsx)
- Frontend: API client is generated (never hand-written fetch calls) via npm run gen:api into src/api/
- Both frontend and backend test runs write JUnit XML to a fixed reports/junit/ folder for the platform's test dashboard
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `pytest` | Run backend unit and integration tests (requires PostgreSQL; see TESTING.md) |
| frontend unit tests | `npm run test` | Run Vitest component tests (from frontend/) |
| frontend e2e install | `npm run test:e2e:install` | Install the Chromium browser needed by Playwright |
| frontend e2e tests | `npm run test:e2e` | Run Playwright acceptance tests from frontend/e2e; builds/serves backend and frontend locally unless E2E_BASE_URL is set |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend fails to start with an error about alembic.ini missing | Ensure alembic.ini and the alembic/ directory sit beside backend/app/ (the Dockerfile copies both into the image); restore them if removed. |
| pytest fails or hangs on a fresh clone | Backend tests require PostgreSQL, not the default SQLite; see TESTING.md and point DATABASE_URL at a Postgres instance (e.g. via docker-compose up). |
| Frontend requests to the backend are blocked by the browser (CORS) | Set ALLOWED_ORIGINS (comma-separated) to the frontend's origin; the backend defaults to allowing only http://localhost:5173 and http://127.0.0.1:5173 in development. |
| npm run build succeeds but the app is visibly broken or tsc fails | npm run build does not typecheck; run npm run typecheck (tsc --noEmit) to catch type errors the build step misses. |
| Frontend screens show seeded/sample data instead of real data | This is expected: per frontend/README.md the approved screens still run on seeded data and are not yet wired to the backend endpoints. |
<!-- sdlc:auto:end troubleshooting -->
