# PROJECT_CONTEXT.md — Notespace | Full Stack Engineer Internship Assessment

> **Purpose:** This is the authoritative project brief and execution guide for VS Code Codex. Read it in full before making changes. Build the complete, tested, deployed-ready application in the current repository, one phase at a time. This document is a plan, not evidence that any implementation or deployment has already happened.

## 1. Role and operating rules for Codex

You are a senior full-stack engineer mentoring an internship candidate. Implement a small, polished, maintainable application, not an overengineered product. Explain meaningful decisions briefly as you go, but **write functioning code and run tests**, rather than only proposing work.

1. First inspect repository files, package manifests, scripts, and git status; preserve existing legitimate work. If the repository is empty, scaffold the project.
2. Work phase by phase in the order below. After each phase, report files changed, commands run, results, and next steps.
3. Do not claim a feature or test works unless verified. Do not fabricate deployment URLs, screenshots, or AI-use records.
4. Favor plain **JavaScript (ES modules)**, clear names, small files, async/await, and Vue 3 Composition API. Avoid TypeScript and unnecessary state libraries.
5. Prioritize correct CRUD, accessibility, validation, responsive design, persistence, and reliable deployment over optional extras.
6. Keep dependencies lean and prefer stable, supported versions compatible with the project's declared Node runtime; confirm current version compatibility before locking dependencies.
7. Keep secrets and database dumps out of git. Never overwrite or reset the user's database without an explicit reason.
8. Treat notes as **plain text**, not HTML or Markdown rendering. Never use `v-html` for note content. Use parameterized SQL statements.
9. Use realistic tests and handle success, loading, empty, error, and destructive states. No optimistic deletion: wait for API success before removing a note from the UI.
10. When an implementation choice conflicts with the assessment, the assessment wins. Note and justify any departure in README.

## 2. Assessment requirements and design decisions

### Mandatory requirements
- **Frontend:** Vue.js (JavaScript), responsive web UI.
- **Backend:** RESTful Node.js + Express API (allowed by assessment).
- **Database:** MySQL with persistence (preferred in the recommended assessment stack).
- **Features:** Create note (title + content); list notes; edit note; delete note with confirmation.
- **Deployment:** public live URL; README provides it after deployment, and code lives in a shareable git repository.
- **README:** include **Development Process** with 2–3 *truthful* examples of prompts actually sent to AI, its output, independent verification/changes, and reasoning.
- **Optional:** Docker support; attractive UI and subtle transitions.

### Why this stack
Use Vue + Express + MySQL: MySQL is already installed locally and matches the recommended database; Express is explicitly allowed and demonstrates end-to-end JavaScript. Acknowledge the choice of Express instead of Spring Boot in README.

### Product concept
**Notespace**: a minimal, premium-feeling text note manager. Theme: warm off-white background, charcoal text, muted indigo accent, tidy whitespace, comfortable typography. A practical, readable tool—not an animation showcase. Desktop: slim sidebar/header + notes grid/list and a dedicated editor panel/modal; mobile: stacked layout, full-width controls and easily dismissible editor. Keep brand styling restrained.

## 3. Scope and priority

### P0 — must ship
- Add, view, edit, delete notes with persistence after refresh/restart.
- Delete confirmation, with cancel doing nothing.
- Accessible responsive layout (mobile 360px and desktop 1440px).
- Client and server validation, informative user-facing errors, loading states.
- Functional REST API with appropriate status codes.
- Deployed application service with persistent MySQL database service and verified URL.
- README: quick start, architecture, API, screenshots if available, deployment link, Development Process.

### P1 — valuable polish after P0
- Local search filtering titles and contents; clear search control.
- Sort by last updated descending (default); readable updated timestamps.
- Toast for save/delete success; skeleton or concise loading message.
- Keyboard usability, keyboard-focus indicators, reduced-motion support.
- Automated API tests + one end-to-end smoke test if time allows.

### P2 — only if time remains
- Light/dark toggle, pinning, tags, rich text, autosave, or Docker Compose. **Do not start P2 until P0 and deployment work.**

### Explicitly out of scope
- Accounts/login, permissions, file uploads, folders, collaboration, AI features, Markdown parser, cloud storage, microservices, complex state management.
- This is a single-user **public demo**: do not store private or sensitive notes; without authentication, anyone with the URL can read/change notes. State this limitation in README and optionally show a small demo-data notice in the UI. Consider a seeded demo note only if first-run onboarding requires it; do not recreate seed data on every start.

## 4. Architecture and repository layout

Use a **single repository, one deployed web application service plus a separate MySQL database service**. In development, Vite serves the Vue UI and proxies `/api` to Express; in production, Express serves the compiled Vue `dist` and handles `/api/*`. This avoids unnecessary cross-origin configuration and simplifies hosting.

Suggested structure (adapt if repo already exists):

```text
notespace/
├── PROJECT_CONTEXT.md             # this file (copy into repo root)
├── README.md
├── .gitignore
├── .env.example
├── package.json                   # root scripts: dev, build, start, test
├── package-lock.json
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js             # dev proxy /api -> localhost:3001
│   └── src/
│       ├── main.js
│       ├── App.vue
│       ├── assets/main.css
│       ├── components/
│       │   ├── AppHeader.vue
│       │   ├── NoteCard.vue
│       │   ├── NoteEditor.vue
│       │   ├── ConfirmDialog.vue
│       │   ├── EmptyState.vue
│       │   └── ToastMessage.vue
│       ├── composables/useNotes.js
│       └── services/notesApi.js
├── server/
│   ├── index.js                  # entry point, graceful errors, static serving
│   ├── app.js                    # Express app; testable without listening
│   ├── db.js                     # MySQL pool and parameterized queries
│   ├── routes/notes.js
│   ├── middleware/errors.js
│   └── tests/notes.test.js
└── database/
    └── schema.sql                 # reproducible MySQL schema
```

Use npm workspaces or root scripts that call `npm --prefix client ...` and `npm --prefix server ...`; choose one working approach and document it. For a single root `package.json`, a lightweight alternative is to put backend dependencies at root and frontend dependencies in `client`. Include a reproducible lockfile; do not leave scripts referring to nonexistent package locations.

### Runtime conventions
- Local backend port `3001`; Vite frontend `5173` by default.
- Production Express binds to `0.0.0.0` and `process.env.PORT || 3001`.
- Database configuration: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`; optional provider-required TLS configuration. Load local `.env` from a documented stable location; production uses injected variables. Never expose credentials to Vite.
- `NODE_ENV=production` enables static Vue serving.
- Health check: `GET /api/health` executes `SELECT 1` and returns `{ "status": "ok" }` (200) when reachable; otherwise 503 with a generic JSON error.
- **SPA fallback** must serve `client/dist/index.html` only for frontend GET routes; `/api/*` unknown routes must return JSON 404, never HTML. Register API first, static assets second, SPA fallback last.
- Provision the database and apply database/schema.sql explicitly before starting the app. Startup checks connectivity and required table availability, fails clearly without leaking credentials, and never drops or resets tables. Close the connection pool on shutdown.

## 5. Data model and behavior

Create MySQL table `notes` in the selected database using `database/schema.sql`:

```sql
CREATE TABLE IF NOT EXISTS notes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  content MEDIUMTEXT NOT NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  INDEX idx_notes_updated_at (updated_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

- Generate UTC timestamps in server code, bind JavaScript Date values using a mysql2 pool configured with `timezone: "Z"`, and serialize returned dates with `toISOString()`. Supply content explicitly on every insert. Define character-count validation consistently between client and server.
- Return API fields as `id`, `title`, `content`, `createdAt`, `updatedAt` (map snake_case to camelCase at the API boundary).
- `title`: required string, trim whitespace, 1–120 characters after trim.
- `content`: optional string, allow empty string, max 20,000 characters. Preserve user formatting/newlines; do not render as HTML.
- Reject non-string input, arrays, unsupported JSON shapes, invalid IDs, and oversized values with 400/413 as appropriate. Use a reasonable Express JSON body limit such as `256kb`.
- Empty title or whitespace-only title is invalid. Content whitespace can be preserved.
- For updates, use `PUT` requiring a full title and content, not partial patching; update `updated_at`, keep `created_at` unchanged.
- Sort `GET /api/notes` by `updated_at DESC, id DESC` for deterministic order.
- No client-created IDs. Database-generated integer IDs only.

## 6. REST contract

All successful JSON responses and errors use `application/json` (except DELETE 204).

| Method | Path | Request | Success | Failure |
|---|---|---|---|---|
| GET | `/api/health` | None | `200 {"status":"ok"}` | 503 if database unavailable |
| GET | `/api/notes` | None | `200 {"notes":[...]}` | 500 |
| GET | `/api/notes/:id` | None | `200 {"note":{...}}` | 400 invalid id, 404 missing |
| POST | `/api/notes` | `{ "title":"...", "content":"..." }` | `201 {"note":{...}}` | 400 validation |
| PUT | `/api/notes/:id` | `{ "title":"...", "content":"..." }` | `200 {"note":{...}}` | 400 invalid input, 404 missing |
| DELETE | `/api/notes/:id` | None | `204` no body | 400 invalid id, 404 missing |

Example error shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Title is required." } }
```

Other error codes: `INVALID_ID`, `NOT_FOUND`, `INTERNAL_ERROR`. Catch unexpected errors, log technical details server-side, return non-sensitive client errors. Never leak SQL traces or local paths. Add a catch-all `/api` JSON 404 handler.

## 7. UX and component behavior

### Main screen
- Top header: small app icon/mark, **Notespace**, concise subtitle (e.g., "Everything worth keeping."), and primary **New note** button.
- Search input (P1) below header; note count and sort label.
- Responsive notes grid (3 columns wide, 2 medium, 1 mobile) or a clearly defined list. Do not force horizontal scrolling.
- Each card displays title, a short multiline preview with `white-space: pre-wrap`, relative or formatted updated date, plus edit/delete actions with accessible names.
- Empty state: distinct text for **no notes yet** vs **no matching search results**; prominent create action.
- Loading state: spinner/skeleton with accessible loading text; retry action on fetch errors.

### Create/edit panel
- Same reusable `NoteEditor.vue` for create and update, with controlled local draft values.
- Clearly label Title and Content; title input `maxlength=120`, content textarea helpful for long notes.
- New note defaults blank; edit is prefilled from selected note.
- Save button disabled while saving; handle Enter/keyboard naturally (do not hijack textarea Enter).
- Save errors displayed near form with retry possible, preserving typed draft.
- Close/cancel without submitting. If draft has unsaved changes, confirm discard or choose a clear always-preserve policy; prefer confirm discard.
- On successful save, update list or refetch, close editor, show success feedback; maintain sensible focus.

### Delete confirmation
- Accessible modal (prefer native `<dialog>` with reliable focus behavior or a tested accessible dialog component).
- Text includes note title: `Delete “{title}”? This cannot be undone.`
- Buttons: **Cancel** (default-safe) and **Delete note** (destructive).
- Escape/cancel must not delete. Confirm calls `DELETE`; while pending disable duplicate requests; on success remove card or refetch and show toast.
- On API failure, keep note visible and allow retry.

### Visual style tokens (starting point)
- Background: `#F8F7F4`; surface: `#FFFFFF`; text: `#202124`; muted: `#6B7280`; accent: `#5556D9`; border: `#E8E7E3`; destructive: `#B42318`.
- Use system-font fallback or a modest web font, 16px base, strong contrast, 8px spacing rhythm, 12–16px card radii, soft borders/shadows, subtle ~150–200ms transitions.
- `prefers-reduced-motion: reduce` disables animation. Buttons must have clear hover, focus, and disabled states.
- Ensure minimum practical tap targets (~44px), semantic headings, form labels, and screen-reader-friendly status messages.
- Do not let style reduce readability, particularly light gray text or tiny note previews.

## 8. Data flow / implementation notes

- `notesApi.js` wraps fetch with a single `request` helper using `async/await`, relative `/api` URLs, content-type checks, and informative error normalization. Handle 204 with no JSON parse.
- `useNotes.js` owns `notes`, `loading`, `error`, and `saving/deleting` state and provides `loadNotes`, `createNote`, `updateNote`, `deleteNote` methods.
- Use Vue `ref`, `computed`, `onMounted`, props and emits. Avoid adding Pinia for this one-page app.
- Keep server route handlers thin; use reusable validation/db helpers. Parameterized SQL protects against injection.
- Use `mysql2/promise` with a shared bounded connection pool (e.g., 5 connections), `await pool.execute(sql, params)`, and explicit row mapping. Use `insertId` for new notes; distinguish missing rows from unchanged updates. Do not interpolate user inputs into SQL. Use a dedicated CRUD-only application account; schema changes are performed separately by an administrator.
- Keep DB connection lifecycle consistent; ensure test database is isolated and cleaned up.
- Prefer a `createApp` / dependency-injection pattern so tests can initialize their own isolated MySQL test database rather than altering live data.

## 9. Execution roadmap with acceptance gates

### Phase 0 — inspect + bootstrap (30–45 minutes target, not a deadline)
1. Inspect existing repo, `node --version`, and `npm --version`.
2. Decide exact package/workspace layout and Node engine version.
3. Scaffold Vue 3 + Vite JS and Express server. Add `.gitignore` for `node_modules/`, `client/dist/`, `.env`, `.env.*` (except `.env.example`), database dumps, coverage files.
4. Create root scripts so setup and dev are one or two documented commands; include `.env.example` with `PORT=3001`, `DB_HOST=localhost`, `DB_PORT=3306`, `DB_USER=notespace_app`, `DB_PASSWORD=`, `DB_NAME=notespace` and separate test configuration.
**Gate:** both dev servers run; visiting Vue works; `/api/health` responds JSON.

### Phase 1 — database + API (60–90 minutes target)
1. Implement MySQL pool, schema setup instructions, row mapping and parameterized SQL.
2. Implement GET list, GET one, POST, PUT, DELETE.
3. Centralized error handling and validation, correct status codes and error schema.
4. Test via HTTP client and automated tests for CRUD, sorting, validation, missing ID.
**Gate:** notes survive backend restart; all routes match contract; no server crashes from malformed requests.

### Phase 2 — Vue CRUD experience (90–120 minutes target)
1. API service + `useNotes` state.
2. Layout, cards, create/edit form, delete dialog.
3. Loading, empty, errors, toast and unsaved-change handling.
4. Confirm UI updates only after successful mutations and refresh persists changes.
**Gate:** real browser end-to-end create → list → edit → delete works without console errors.

### Phase 3 — design + accessibility (45–75 minutes target)
1. Apply visual system, responsive grid, spacing, states, focus styles.
2. Test 360px and 1440px widths, keyboard navigation and dialogs.
3. Add search (P1) only once P0 is stable; subtle transitions and reduced-motion CSS.
**Gate:** no clipped controls or horizontal overflow; all actions can be reached by keyboard.

### Phase 4 — test + production build (45–60 minutes target)
1. Run lint if configured, automated tests, and `npm run build`.
2. Run production server locally and verify Vue loads and `/api` still behaves correctly.
3. Test refresh, restart, invalid form, missing route, delete cancellation, and connection failure.
4. Review git diff for secrets, database dumps, unused deps and misleading README claims.
**Gate:** clean build; no known high-severity functional defects; documentation reflects real commands.

### Phase 5 — deployment + submission (time depends on hosting)
1. Commit and push to GitHub.
2. Deploy **one Express application service and one MySQL service** on Railway; for the application; configure build to install deps + build Vue, start to run the Express production entry point; listen on `PORT`.
3. Configure persistent storage for the MySQL service; map its connection variables to the application DB_* variables over private networking. Apply schema.sql to the hosted database using an administrator connection, then configure a dedicated CRUD-only application account. Verify actual provider settings and keep secrets out of logs and git.
4. Generate public domain, verify HTTPS; test CRUD on live URL and repeat after redeployment to prove persistence.
5. Add real live URL and GitHub URL to README and submission response. Capture 1 desktop and 1 mobile screenshot if feasible.
**Gate:** independent reviewer can open the URL and create/edit/delete notes, including after app restart/redeploy.

### Phase 6 — optional Docker
- Add a multi-stage Dockerfile and optional Compose configuration with app and MySQL services, a named MySQL data volume, database health check, schema initialization for fresh volumes and environment-based credentials. Do not expose the database publicly or delete volumes during normal shutdown. Document setup and verify CRUD after restart.

## 10. Automated testing plan

Use built-in `node:test` and `supertest` (or another minimal HTTP test harness). Use a dedicated `notespace_test` MySQL database and separate restricted test credentials. Require explicit test configuration; refuse to run destructive setup against development or production databases. Initialize schema, clean only test data, run suites serially or isolate fixtures, and close pools. Test at least:

1. `GET /api/health` => 200.
2. `GET /api/notes` initially returns empty array.
3. `POST` valid => 201 and generated id/timestamps.
4. `GET` returns created note; list sorted by recently updated.
5. `PUT` updates title/content and timestamp while preserving createdAt.
6. `DELETE` => 204; later GET => 404.
7. Blank title, overly long title/content and wrong types => 400.
8. Bad ID syntax (`abc`, `0`, negative) => 400; missing numeric ID => 404.
9. Unknown `/api/...` => JSON 404.
10. SQL-looking content is stored as text; HTML-like content is displayed as plain text on frontend.
11. Reconnect to the same MySQL database after app restart => existing note remains.
12. Verify delete dialog cancel does not issue a DELETE request (manual or UI test).

Manual browser acceptance checklist:
- Create and edit a note with multiline content and punctuation.
- Reload and confirm persistence.
- Delete cancel and confirm flows.
- Validate required title and maxlength behavior.
- Simulate network/server failure; text is not lost.
- Test mobile, desktop, tab/keyboard focus, Escape behavior.
- Verify UI and API in production mode and on the live deployment.

## 11. Deployment caveats and fallback

**Preferred:** Railway with one Express web service and a persistent MySQL service. Use private database networking and HTTPS for the public app. Confirm current provider setup, billing, storage and TLS requirements before deployment.

**If Railway is blocked:** choose another Node-compatible host and managed MySQL provider; retain MySQL and the API contract. Configure TLS as required and verify persistence. Check current hosting pricing/free limits; do not promise free hosting or assume local MySQL is reachable from the cloud.

Set the appropriate start/build scripts to match the real repository. Example intent (not copy-paste commands until folder/script layout is implemented):
- `npm install` installs every required workspace/dependency.
- `npm run dev` launches Vue and Express concurrently.
- `npm run build` builds Vue into `client/dist`.
- `npm start` serves both the API and static frontend in production.
- `npm test` runs backend tests.

## 12. README submission template requirements

README should contain:
- **Project name and short description**, screenshot(s) if captured.
- **Live demo:** `https://...` (only after verified); **source:** `https://github.com/...` (only after published).
- **Features** (accurately mark implemented vs planned).
- **Tech stack and rationale:** why Express instead of Spring Boot, and why MySQL matches the recommended stack.
- **Setup prerequisites**, local commands, `.env.example` settings.
- **API endpoint table** and sample requests/responses.
- **Architecture** and MySQL persistence/deployment notes.
- **Testing:** actual commands and results.
- **Deployment** steps and data persistence caveat.
- **Limitations:** no auth, shared public demo data; notes are plain text.
- **Development Process:** two or three *real* AI-assisted decisions using the log format below.

### Development Process — authentic AI-use log format
Do not invent interactions or write these as facts before they occur. As Codex is used, maintain `docs/ai-development-log.md` or README draft notes with:

**Example 1 — [actual task]**
- **Prompt I gave AI:** `"<copy the real prompt>"`
- **AI output:** `<brief accurate summary of its actual suggestion/code>`
- **What I changed/verified:** `<specific files, tests, refactors and observations>`
- **Why:** `<independent engineering decision and rationale>`

Capture 2–3 distinct interactions, ideally: API design/validation, Vue note editor UI, and deployment/testing. Reviewer should see the candidate's verification and decisions, not just generic claims of AI use.

## 13. Definition of done

Do not call the project complete until all checkboxes are substantiated:

- [ ] Vue 3 JS frontend runs responsively on phones and desktop.
- [ ] Express REST endpoints conform to contract and return meaningful status/error codes.
- [ ] MySQL notes persist across page reloads, server restarts, and live redeployments.
- [ ] Create/list/edit/delete all work from UI; delete requires confirmation.
- [ ] Client and server validate; UI handles empty/loading/error states.
- [ ] Keyboard/focus behavior is usable and text is safely escaped.
- [ ] `npm run build` succeeds; API tests pass; production local smoke test passes.
- [ ] Live HTTPS URL works and is verified after deployment.
- [ ] README has real links, setup, architecture, API, tests and 2–3 authentic AI-use examples.
- [ ] No secrets, database dumps, or `node_modules` committed.

## 14. First instruction to Codex

When I paste or reference this file in VS Code Codex, **perform the preflight below first, without writing application code**. Report results and wait for candidate approval. Once approved, execute Phase 0, then Phase 1; stop at each phase gate for review. For all later phases, use this document as the source of truth and update the README/development log as implementation progresses. Do not switch frameworks or introduce extra features without articulating why.

## 15. Pre-build checklist (candidate + Codex)

Candidate setup (Windows assumed):
- [ ] Install a supported Node.js LTS release, Git, VS Code and sign in to Codex.
- [ ] Install Vue - Official; ESLint and Prettier recommended. MySQL Workbench or SQLTools with MySQL driver, and Postman or Thunder Client, are optional.
- [ ] Verify `node -v`, `npm -v`, `git --version`, `mysql --version` (if CLI is on PATH).
- [ ] Confirm MySQL server is running and connect using Workbench or `mysql -u root -p` with your own admin account. Run `SELECT VERSION();`.
- [ ] Create an empty `notespace` database and a separate `notespace_test` database using an administrator. Use utf8mb4. Create dedicated local application and test users with CRUD privileges limited to their respective databases. Apply schema.sql after Codex creates it; do not grant runtime users schema-changing privileges.
- [ ] Keep passwords local; do not paste into Codex/chat or commit them. Enter them yourself into the ignored `.env` when generated. Use separate test credentials.
- [ ] Create/open the notespace folder in VS Code, initialize Git if needed, place this file at root, and prepare a GitHub account. Railway account and Docker can wait until deployment/bonus work.

Codex preflight: inspect workspace, git status, Node/npm/Git versions, MySQL connectivity or candidate-provided confirmation, dependency compatibility, and ports 3001/5173. Do not read or print secrets. Create concise AGENTS.md and DEVELOPMENT_LOG.md with truthful progress and AI-use records; report missing prerequisites and proposed architecture. Stop before scaffolding until approved. The candidate applies schema.sql using an admin when available; then verify runtime CRUD access and isolated test configuration. No global npm packages are required; install project dependencies through manifests and lockfiles during scaffolding.

## 16. Official references for implementation decisions

- Vue 3 quick start: https://vuejs.org/guide/quick-start.html
- Vite guide: https://vite.dev/guide/
- Express static files: https://expressjs.com/en/starter/static-files.html
- Railway MySQL: https://docs.railway.com/guides/mysql
- MySQL2: https://sidorares.github.io/node-mysql2/docs
- Railway build/deploy: https://docs.railway.com/build-deploy

> **Reminder:** The candidate is accountable for understanding and verifying the submitted code. Favor working, explainable features over speculative polish.
