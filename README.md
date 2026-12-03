# Notespace

Notespace is a deployed full-stack text note manager built for a Full Stack Engineer Internship technical assessment. The MySQL REST API, Vue CRUD experience, local search, responsive interface, and production deployment are independently testable online.

- **Live application:** [notespace-production-c2d7ef41.up.railway.app](https://notespace-production-c2d7ef41.up.railway.app)
- **Source repository:** [github.com/shawnng078-ops/notespace](https://github.com/shawnng078-ops/notespace)

## Current status

- Vue 3 and Vite client foundation
- Express server with a database-aware `/api/health` endpoint
- REST endpoints for creating, listing, reading, updating, and deleting notes
- Shared validation and consistent JSON errors
- Parameterized MySQL repository and reproducible `database/schema.sql`
- Responsive Vue interface for loading, creating, editing, and confirmed deletion
- Case-insensitive local search across note titles and content
- Distinct no-notes and no-search-results experiences
- Reusable note editor with unsaved-change protection and preserved drafts on errors
- Empty, loading, retry, validation, success-toast, and destructive states
- Skip navigation, keyboard-focus restoration, native accessible dialogs, forced-color support, and reduced-motion styles
- MySQL connection-pool configuration through server-only environment variables
- Development proxy from Vite to Express
- Production static-file serving and SPA fallback verified through Express
- ESLint, automated foundation tests, and a reproducible npm lockfile
- Verified persistence across MySQL pool and backend process restarts
- Recoverable load/save/delete failures verified without losing drafts or notes
- Railway deployment with one Express application service and one private MySQL service
- Persistent MySQL volume, restricted runtime account, HTTPS domain, and deployment health check

Phase 5 deployment and live persistence verification are complete.

## Screenshots

### Desktop (1440px)

![Notespace desktop note collection](./docs/screenshots/notespace-desktop.png)

### Mobile (360px)

![Notespace mobile note collection](./docs/screenshots/notespace-mobile.png)

## Stack

- Vue 3 with Composition API and plain JavaScript
- Vite
- Node.js and Express 5
- MySQL 8 through `mysql2/promise`
- Node's built-in test runner
- ESLint

The repository uses npm workspaces so the client and server keep clear boundaries while sharing one lockfile and root command set.

Vue keeps the interface component-based without requiring a UI framework. Express keeps the browser and server in the same JavaScript ecosystem and serves both the API and compiled client from one process. MySQL provides the persistent relational store required by the assessment. This is deliberately smaller than a Spring Boot or state-management-heavy architecture because the application has one resource and no authentication or complex shared client state.

## Prerequisites

- Node.js 24.12 or newer within the Node 24 LTS line
- npm 11 or newer
- MySQL 8 for Phase 1 onward

On this Windows environment, PowerShell's execution policy blocks `npm.ps1`. Use `npm.cmd` in PowerShell, or use `npm` from Command Prompt, rather than weakening the execution policy.

## Local setup

Install locked dependencies:

```powershell
npm.cmd install
```

Before the first full start, complete the guided [secure local MySQL setup](./database/README.md). The Express process intentionally refuses to start when configuration is incomplete, MySQL cannot be reached, or the required table is missing.

Then start Vite and Express together:

```powershell
npm.cmd run dev
```

- Client: `http://localhost:5173`
- Server: `http://127.0.0.1:3001`
- Health endpoint: `http://127.0.0.1:3001/api/health`

When the configured database is reachable, the health endpoint returns `200 {"status":"ok"}`. If connectivity is lost after startup, it returns a generic JSON `503` without exposing connection details.

To run the built application locally through Express in PowerShell:

```powershell
npm.cmd run build
$env:NODE_ENV = "production"
$env:DB_ALLOW_PUBLIC_KEY_RETRIEVAL = "false"
npm.cmd start
```

Open `http://127.0.0.1:3001`. Local production deliberately rejects the development-only RSA retrieval exception. Close that PowerShell session afterward, or remove the two temporary process-level variables before returning to development mode.

## REST API

| Method | Endpoint | Success |
| --- | --- | --- |
| `GET` | `/api/health` | `200 {"status":"ok"}` |
| `GET` | `/api/notes` | `200 {"notes":[...]}` |
| `GET` | `/api/notes/:id` | `200 {"note":{...}}` |
| `POST` | `/api/notes` | `201 {"note":{...}}` |
| `PUT` | `/api/notes/:id` | `200 {"note":{...}}` |
| `DELETE` | `/api/notes/:id` | `204` with no body |

Create requests require a string `title`; omitted content defaults to an empty string. Updates require both `title` and `content`. Titles are trimmed and limited to 120 characters; content remains plain text and is limited to 20,000 characters.

Example create request and response:

```http
POST /api/notes
Content-Type: application/json

{"title":"Interview notes","content":"Explain the pessimistic delete flow."}
```

```json
{
  "note": {
    "id": 1,
    "title": "Interview notes",
    "content": "Explain the pessimistic delete flow.",
    "createdAt": "2026-12-03T14:34:00.000Z",
    "updatedAt": "2026-12-03T14:34:00.000Z"
  }
}
```

IDs and timestamps are generated by MySQL; the values above illustrate the response shape.

## Commands

| Command | Purpose |
| --- | --- |
| `npm.cmd run dev` | Run the Vite and Express development servers |
| `npm.cmd run lint` | Check JavaScript and Vue source |
| `npm.cmd test` | Run client tests and serial server/live-MySQL tests |
| `npm.cmd run test:e2e` | Run the browser CRUD smoke test while `npm.cmd run dev` is active |
| `npm.cmd run build` | Build the Vue client into `client/dist` |
| `npm.cmd run check` | Run lint, tests, and production build |
| `npm.cmd start` | Start Express; serves the built client when `NODE_ENV=production` |

The automated browser test uses the installed Microsoft Edge through `playwright-core`; it does not download a second browser. It verifies blank-title validation, recoverable load/save/delete failures, draft and note preservation, create/edit/delete, reload persistence, search/no-results/clear behavior, unsaved-draft confirmation, delete cancellation, frontend-route refresh, JSON API 404 behavior, mobile overflow, focus behavior, reduced motion, browser console errors, and seven `axe-core` accessibility states.

The final local and deployed runs produced these measured results:

- `npm.cmd run check`: 15 client tests and 28 server/live-MySQL tests passed; ESLint and the Vite production build passed.
- Production E2E at `http://127.0.0.1:3001`: passed with zero unexpected console/page errors and no axe violations in seven audited states.
- Live E2E at the Railway HTTPS domain: passed the same CRUD, failure-state, responsive, focus, and accessibility flow with zero unexpected browser errors.
- A temporary live note survived a complete Railway application redeploy and was removed afterward; the live database was left empty.
- `npm.cmd audit --audit-level=high`: zero known vulnerabilities.
- Dependency tree and `npm.cmd prune --dry-run`: resolved cleanly with no extraneous packages.

## Environment and database safety

Copy `.env.example` to an ignored `.env` during the Phase 1 database walkthrough. Enter credentials locally; never commit or share the completed file.

The intended setup uses separate `notespace` and `notespace_test` databases and separate local-only CRUD accounts. An administrator applies the schema, while runtime accounts receive only `SELECT`, `INSERT`, `UPDATE`, and `DELETE` on their corresponding databases. Client-side code never receives database variables.

Local `caching_sha2_password` connections permit RSA public-key retrieval only for loopback development. The Railway deployment permits it only when both a `*.railway.internal` host and Railway-provided environment identity are present. Railway encrypts and isolates service-to-service traffic over its private WireGuard network; the MySQL service has no public TCP endpoint.

The hosted database uses a dedicated `notespace_app` account with only `SELECT`, `INSERT`, `UPDATE`, and `DELETE` on the `notespace` database. Administrator credentials are separate and are not available to the running application. Railway variables hold credentials and private-host references; no hosted secret is stored in Git or client-side code.

## Architecture

During development, Vite serves the Vue client and proxies relative `/api` requests to Express. In production, Express serves both the API and the compiled Vue application from one origin. API routes are handled before static files, and unknown API routes return JSON rather than the SPA page.

The Express application is created separately from the listening process, allowing tests to inject a controlled database pool without opening the normal application port or touching development data.

Railway builds the root npm workspace with `npm run build`, starts it with `npm start`, injects `PORT`, and checks `/api/health` before considering the deployment ready. Express serves the compiled Vue client and `/api` from the same HTTPS origin. MySQL runs as a separate private service with a volume mounted at `/var/lib/mysql`.

## Security and limitations

- Notes are stored and rendered as plain text, never injected as HTML.
- SQL input uses parameterized queries.
- Request bodies are limited and validated on both client and server.
- There is no authentication, per-user ownership, rich text, offline mode, or pagination. The intended public demo is shared and must not contain private information; anyone with its URL will be able to view and change its notes.
- Search is intentionally local and case-insensitive. It filters the notes already loaded by the client and is suitable for this assessment-sized collection.

## Development process

Engineering decisions, AI assistance, commands, and verified results are recorded truthfully in [DEVELOPMENT_LOG.md](./DEVELOPMENT_LOG.md). The full project specification is [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md).

AI was used as a coding and review assistant under explicit phase gates; the candidate retained control of credentials, database administration, approvals, and verification. Representative real prompts and outcomes are recorded below rather than reconstructed as generic examples.

| Real prompt excerpt | AI contribution | Candidate control and verification |
| --- | --- | --- |
| “Read PROJECT_CONTEXT.md completely and treat it as the authoritative project specification.” | Inspected the environment, proposed the phased architecture, and created persistent project/log instructions before application code. | Reviewed the preflight and explicitly approved Phase 0. |
| “Go ahead with Phase 1” | Implemented the schema, parameterized repository, REST validation, startup checks, and isolated tests; documented the `caching_sha2_password` compatibility finding. | Created local databases and least-privilege accounts step by step, entered credentials only in the ignored `.env`, and confirmed each security step without sharing passwords. |
| “go ahead with Phase 2” and “Go ahead with Phase 3” | Implemented the Vue CRUD workflow, local search, responsive states, focus management, failure preservation, and accessibility tests. | Approved each gate; behavior was verified against live MySQL, browser automation, keyboard checks, axe audits, and 360px/1440px layouts. |

The detailed log includes commands, failures, fixes, and actual test counts so these claims can be independently checked.

