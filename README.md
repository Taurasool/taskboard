# Collaborative Task Management Board

A task board built with React, TypeScript, Vite, TanStack Router and TanStack Query, backed by an Express, TypeScript, oRPC, Zod, PostgreSQL and Drizzle API.

## Features

- Dashboard task counts, overdue tasks, recent activity, server-side search and filters.
- Task list, creation, details, editing and deletion.
- Kanban board for Open, In Progress, Blocked and Completed tasks; status updates persist through the API.
- Team-member creation and management for task assignment.
- Task priorities, assignees and due dates.
- Append-only, ordered activity history for creation, initial assignment and later task changes.
- OpenAPI documentation and JSON specification served by the API.

## Project layout

```text
backend/
  drizzle/             Generated SQL migrations
  src/
    contracts/         oRPC/OpenAPI contracts
    controllers/       HTTP/controller adapters
    db/                Drizzle schema and PostgreSQL connection
    repositories/      Database operations
    schemas/           Zod input/output validation
    services/          Application logic
    routes/            OpenAPI route mounting
    server.ts          Express app and local server entry point
  test/                API tests
frontend/
  src/
    api/               API client, TanStack Query hooks and Query-backed DB collection
    app/               TanStack Router and shared layout
    components/        Reusable UI
    pages/             Dashboard, tasks, team, task details and Kanban
```

TanStack Query owns network fetching, server-state caching and mutations. The unfiltered task query is adapted into a TanStack DB collection; the Kanban board uses live status queries against that collection. Mutations still go through the API and invalidate the shared Query key, so DB is a reactive read model rather than a competing writable cache. Search and dashboard filters remain server-side Query requests.

## Requirements

- Node.js compatible with the installed Vite 8 toolchain (Node.js 20.19+ or 22.12+ recommended).
- npm.
- Docker Desktop with Docker Compose for local PostgreSQL, or a PostgreSQL 17 database.

Use the Node.js version supported by your deployment environment as well.

## Local setup (Windows PowerShell)

Open two terminals from the project directory.

### 1. Start PostgreSQL and the backend

```powershell
Set-Location backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm ci
docker compose up -d
npm run db:migrate
npm run dev
```

The local example credentials in `backend/.env.example` are for development only. Do not reuse them for a production database. The API listens on `http://localhost:5000`.
If port 5432 is already occupied, choose another host port in `backend/.env` and update both `POSTGRES_PORT` and the port in `DATABASE_URL` to match (for example, `5433`). The Docker container continues to listen on 5432 internally.

The migration command applies the checked-in Drizzle migrations; it does not create tables by hand. Compose stores PostgreSQL data in the persistent `postgres_data` volume. To stop the local database without deleting its data, run `docker compose stop`. `docker compose down` removes the container but keeps the volume; do not remove the volume if you need its data. No pgAdmin or other PostgreSQL administration GUI is required.

### 2. Start the frontend

```powershell
Set-Location frontend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm ci
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). With `VITE_API_BASE_URL` empty, the browser uses the Vite `/api` proxy to the backend on port 5000.

### Database migrations

Run migration commands from `backend/` with `DATABASE_URL` set:

```powershell
npm run db:generate  # Generate a migration after changing the Drizzle schema
npm run db:check     # Check migration history consistency
npm run db:migrate   # Apply generated migrations to the configured database
npm run db:studio    # Open Drizzle Studio
```

Do not edit migration SQL manually or run `db:generate` for an unchanged schema. Back up important databases before applying migrations.
Drizzle Kit loads `backend/drizzle.config.ts`, so the `db:*` commands require `DATABASE_URL` in `backend/.env`. `db:check` validates migration history without applying migrations or connecting to PostgreSQL.

## Environment variables

| File / variable | Purpose |
| --- | --- |
| `backend/.env` / `DATABASE_URL` | PostgreSQL connection string used by the API and Drizzle Kit. The checked-in example targets local Compose PostgreSQL. |
| `backend/.env` / `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT` | Local Docker Compose settings. |
| `frontend/.env` / `VITE_API_BASE_URL` | API base URL. Leave empty for the local Vite proxy; in production set the complete deployed backend origin ending in `/api`. |

Never commit `.env` files or place database credentials in frontend `VITE_` variables. Vite variables are embedded in public browser assets.

The database starts with no team members. Create them from the Team page or `POST /api/users`, then assign tasks from the task form, task details, or dashboard filters. This assignment build does not include authentication or role-based access control; add those before exposing write endpoints to an untrusted public audience.

## API

Base path: `/api`. Interactive API documentation is at `/api/docs`; the OpenAPI JSON document is at `/api/openapi.json` (both on the backend origin).

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/tasks` | List tasks; supports `q`, `status`, `priority`, `assigneeId`, `dueAfter`, `dueBefore`, `limit` and `offset`. |
| `POST` | `/api/tasks` | Create a task. |
| `GET` | `/api/tasks/:id` | Get a task. |
| `PATCH` | `/api/tasks/:id` | Update task fields. |
| `PATCH` | `/api/tasks/:id/status` | Change status and record activity. |
| `PATCH` | `/api/tasks/:id/assignee` | Assign or unassign a user and record activity. |
| `DELETE` | `/api/tasks/:id` | Delete a task. |
| `GET` | `/api/users` | List users available for assignment. |
| `POST` | `/api/users` | Create a team member for task assignment. |
| `GET` | `/api/tasks/:id/activities` | Get a task's activity history. |
| `GET` | `/api/activities?limit=8` | Get recent activity. |
| `GET` | `/health` | Check API process health. |

Valid statuses are `OPEN`, `IN_PROGRESS`, `BLOCKED` and `COMPLETED`. Valid priorities are `LOW`, `MEDIUM`, `HIGH` and `CRITICAL`.

## Validation

Run commands in the corresponding package directory:

```powershell
# backend
npm run build
npm run typecheck
npm test
npm run db:check

# frontend
npm run build
npm run lint
```

`npm run build` in the frontend runs TypeScript project checks before producing Vite assets. The backend API tests use injected controllers and do not prove that a real PostgreSQL server is available or that live database CRUD/migrations work. Apply migrations against a running, disposable local database to verify the database workflow.

For a real PostgreSQL integration test, create a **disposable local database with `test` in its name** (for example `taskboard_test`) and set `TEST_DATABASE_URL` only in the current terminal. The test verifies this safety boundary, applies pending Drizzle migrations, and exercises the Express API against PostgreSQL. From `backend/`:

```powershell
$env:TEST_DATABASE_URL = "postgres://<local-user>:<local-password>@127.0.0.1:5432/taskboard_test"
npm run test:integration
Remove-Item Env:TEST_DATABASE_URL
```

The integration test intentionally refuses non-loopback hosts and database names without `test`. It does not run as part of `npm test`; run it only against a disposable test database. A passing injected-controller API test is not a substitute for this integration test.

## Vercel deployment

Deploy the frontend and backend as **two Vercel projects** from the same repository, each with its own root directory. Vercel documents zero-configuration Express deployment and the Vite SPA rewrite used here:

- [Express on Vercel](https://vercel.com/docs/frameworks/backend/express)
- [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel monorepos](https://vercel.com/docs/monorepos)

### Backend project

1. Import the repository and set **Root Directory** to `backend/`.
2. Select the Express framework preset. Vercel's current Express documentation lists `src/server.ts` as a supported entry point; this file default-exports the Express app and listens on `PORT` only outside Vercel. The Express app mounts the oRPC OpenAPI handler under `/api`, preserving the REST routes at the same paths in the serverless deployment.
3. Keep the platform's Express build/output defaults. Vercel deploys the Express app as a single Function; no custom backend `vercel.json` is required for this supported entry-point layout.
4. Set `DATABASE_URL` in the Vercel project's Production and Preview environments to an appropriate PostgreSQL connection string. Use a production database provider and its recommended TLS/connection-pooling settings; do not use the local example credentials.
5. Apply Drizzle migrations to the target database from a trusted environment before directing traffic to a deployment.

The PostgreSQL client is module-scoped for reuse and limited to one connection per Vercel function instance (`VERCEL=1`) to reduce connection pressure as functions scale. The local process uses a pool of up to ten connections.

### Frontend project

1. Import the same repository as a separate Vercel project and set **Root Directory** to `frontend/`.
2. Select Vite; use `npm run build` and the generated `dist/` output.
3. Add `VITE_API_BASE_URL` for Production and Preview, set to the backend deployment origin followed by `/api` (for example, `https://your-api.example/api`).
4. Redeploy after changing this variable; Vite embeds it at build time.

`frontend/vercel.json` rewrites SPA paths to `index.html`, so direct links such as `/board` continue to work after refresh. The local Vite proxy is development-only; it does not proxy requests in a deployed static frontend.

Production deployment is not asserted by this repository guide; verify it in your Vercel and database provider accounts. Configure `DATABASE_URL` in the backend Vercel project and apply migrations to the production database from a trusted environment before directing traffic. Never expose database credentials in frontend variables.

## GitHub submission

The workspace may not yet be a Git repository and no remote is assumed. After creating an empty repository on GitHub, run these commands from the project directory and replace the remote URL and branch name with your own:

```powershell
git init
git add .
git status
git commit -m "Complete collaborative task board assignment"
git branch -M main
git remote add origin https://github.com/<account>/<repository>.git
git push -u origin main
```

Before submitting, confirm `.env` files and local database data are ignored, review `git status`, then run the validation commands above. Do not commit credentials, `node_modules`, or generated build output.
