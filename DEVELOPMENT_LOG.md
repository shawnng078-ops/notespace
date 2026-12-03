# Notespace Development Log

This log records engineering decisions, AI assistance, verification, and unresolved work. Entries must remain factual. Sensitive values, local passwords, and connection strings must never be recorded here.

## 2026-12-03 - Preflight verification

### User request (verbatim)

> NO SUPERPOWERS.
>
> Read PROJECT_CONTEXT.md completely and treat it as the authoritative project specification.
>
> My local development environment has the following software installed:
>
> - Visual Studio Code
> - Node.js and npm
> - Git
> - MySQL Server
> - MySQL Workbench
> - MySQL CLI configured in Windows PATH
> - Docker Desktop
>
> This project is a Full Stack Engineer Internship technical assessment.
>
> Before implementing the application:
>
> 1. Inspect the workspace and verify the development environment.
> 2. Check software versions and dependency compatibility.
> 3. Review PROJECT_CONTEXT.md for architectural or implementation concerns.
> 4. Identify any remaining prerequisites.
> 5. Create AGENTS.md for persistent project instructions.
> 6. Create DEVELOPMENT_LOG.md for tracking engineering decisions, AI assistance and testing.
> 7. Present the proposed project structure and implementation roadmap.
> 8. Explain how the local MySQL database will be configured securely.
>
> Use Vue 3, Vite, JavaScript, Express and MySQL as specified.
>
> Do not request database passwords through the chat. Allow me to configure credentials locally through an environment file.
>
> Prioritize clean code, JavaScript fundamentals, security, maintainability, accessibility and reliable CRUD functionality.
>
> Avoid overengineering and unnecessary dependencies.
>
> Work phase by phase, explaining important decisions so I can understand and defend the implementation during an internship interview.
>
> Do not begin application implementation until I approve the preflight verification results.

### AI assistance and candidate control

- AI action: read `PROJECT_CONTEXT.md` in full, performed read-only environment/repository checks, reviewed current official compatibility guidance, and created only the two requested preflight documents.
- Candidate control: application scaffolding, dependency installation, database/user creation, schema application, and implementation remain blocked until explicit approval.
- Independent verification still required from the candidate: confirm an administrator login works in MySQL Workbench or the CLI without sharing the password, then approve or amend the preflight plan.

### Repository state

- Repository path: `C:\Users\HP\Desktop\SuDu Project\notespace`.
- Git is initialized on `master`, with no commits. `PROJECT_CONTEXT.md` was the only project file and was untracked before this preflight documentation was added.
- No package manifests, lockfiles, application source, schema, environment file, or installed project dependencies exist yet.
- `PROJECT_CONTEXT.md` is the authoritative project specification.

### Environment verification

| Check | Observed result | Status |
| --- | --- | --- |
| VS Code | 1.148.0 x64 | Installed |
| Node.js | v24.19.0 | Compatible LTS runtime |
| npm | 11.17.0 via `npm.cmd` | Installed; see shell note |
| Git | 2.55.0.windows.3 | Installed |
| MySQL client/server binary | 8.0.46 Community | Installed and on PATH |
| MySQL Workbench | 8.0.47 | Installed |
| MySQL Windows service | `MySQL80`, Running, Automatic | Ready for local configuration |
| MySQL TCP endpoint | `localhost:3306` accepts connections | Reachable; authentication intentionally not tested |
| Docker CLI | 29.6.2 | Installed |
| Docker Compose | v5.3.1 | Installed |
| Docker Desktop processes | Running | CLI daemon access not verified from the restricted AI sandbox |
| Port 3001 | No listener | Available |
| Port 5173 | No listener | Available |
| Vue VS Code extension | `vue.volar` 3.3.14 | Installed |
| ESLint / Prettier extensions | Installed | Optional editor support ready |
| SQLTools MySQL / Thunder Client | Installed | Optional database/API tools ready |

PowerShell currently blocks the `npm.ps1` shim under its default restricted execution policy. `npm.cmd` works normally, so project commands can use `npm.cmd` in PowerShell or `npm` from Command Prompt without weakening the machine's execution policy.

### Compatibility assessment

- Node 24.19.0 satisfies the current Vue scaffolding requirement (`^22.18.0 || >=24.12.0`) and Vite's supported Node range.
- Express 5 requires Node 18 or newer, so the installed runtime is compatible.
- MySQL 8.0 is appropriate for the specified InnoDB/`utf8mb4` schema and `mysql2/promise` access pattern.
- Exact dependency versions and transitive compatibility cannot be verified until manifests exist. After approval, use current stable compatible releases, declare the Node engine, create a lockfile, and verify with install, test, and production build commands.

### Architectural review and decisions

1. Prefer npm workspaces with `client` and `server` packages. This keeps one lockfile and root commands while preserving a clear frontend/backend boundary.
2. Keep Express application construction separate from the server listener. Tests can inject a test pool without binding a port or touching development data.
3. Use one origin in production: Express serves the built Vue app and `/api`. This avoids unnecessary CORS configuration.
4. Use native local MySQL for core development because it is already installed and running. Docker remains optional Phase 6 work, matching the specification's priorities.
5. Database migrations are deliberately simple: an administrator applies an idempotent `database/schema.sql`; the runtime account never receives schema-changing privileges.
6. API tests use a distinct database/account and explicit test environment variables. Test cleanup must refuse to run when the configured database is not clearly the test database.
7. Keep P0 and P1 dependencies minimal. Likely runtime dependencies are Vue, Express, `mysql2`, and an environment loader; testing needs only a small HTTP test harness in addition to Node's built-in test runner. Final versions will be selected and locked only after approval.

### Security plan for local MySQL

- The candidate uses an existing administrator account locally to create `notespace` and `notespace_test` with `utf8mb4`.
- Create separate local-only accounts such as `notespace_app` and `notespace_test`; grant each only `SELECT`, `INSERT`, `UPDATE`, and `DELETE` on its matching database.
- Apply `database/schema.sql` with the administrator account after the file exists. Do not grant `CREATE`, `ALTER`, `DROP`, global privileges, or remote host access to runtime accounts.
- Store host, port, database, user, and password only in an ignored root `.env`. Commit `.env.example` with placeholders and no secret value.
- Server code reads the variables; Vite/client code never receives database credentials. Errors returned to clients remain generic and logs must not include passwords or connection strings.
- Production will use platform-injected environment variables, private database networking, provider-required TLS, and a separate production CRUD account.

### Commands and outcomes

| Command/check | Outcome |
| --- | --- |
| `rg --files -g "*"` | Located the nested `notespace` repository and confirmed its initial contents. |
| `Get-Content -Raw PROJECT_CONTEXT.md` | Read the complete authoritative specification. |
| Version commands for Node, npm, Git, MySQL, Docker, Compose, and VS Code | Recorded above. |
| `git status --short --branch` | No commits; context file untracked before documentation changes. |
| `Get-Service MySQL*` | `MySQL80` is running automatically. |
| `Test-NetConnection localhost -Port 3306` | TCP connection succeeded without accessing credentials. |
| Listener checks for 3001 and 5173 | Both ports are available. |
| `docker info` | Restricted sandbox could not read the user's Docker config or access the daemon pipe; no project requirement is blocked because Docker is optional. |

### Remaining prerequisites / approval gate

- [ ] User reviews and approves this preflight report and proposed architecture.
- [ ] Candidate confirms their MySQL administrator login works locally without sharing credentials.
- [ ] After Phase 0 creates `.env.example`, candidate creates the ignored `.env` locally and enters credentials themselves.
- [ ] After `database/schema.sql` exists, candidate applies it with an administrator and configures isolated development/test CRUD users.
- [ ] GitHub and Railway access are needed only for the later deployment phase.
- [ ] Docker daemon CLI access can be rechecked only if optional Docker support is started.

**Gate status:** approved by the user on 2026-12-03. Phase 0 may begin. The user requested a step-by-step walkthrough of the secure local MySQL plan when database configuration begins; no credentials will be requested or inspected through chat.

## 2026-12-03 - Phase 0: bootstrap

### Scope

- Create the npm workspace, Vue/Vite client foundation, Express server foundation, root scripts, ignore rules, and environment template.
- Select and lock current compatible dependency releases through npm rather than guessing versions.
- Verify the client, JSON health endpoint, lint, test command, and production build.
- Do not create databases, users, schema objects, or a real `.env` during this phase.

### Implementation decisions

1. Used npm workspaces for `client` and `server`, with one root lockfile and command set.
2. Declared Node `>=24.12.0 <25` to match the verified Node 24 LTS environment and current Vue tooling requirements.
3. Used Node's built-in `--env-file-if-exists` support instead of adding an environment-loader dependency.
4. Kept the initial client intentionally small: it proves Vue/Vite rendering without pretending CRUD is implemented.
5. Made `/api/health` execute `SELECT 1` when a pool exists and return a generic JSON 503 when local configuration is absent or the query fails.
6. Separated `createApp` from `app.listen`, allowing tests to inject a fake pool and use ephemeral ports.
7. Used Node's built-in test runner and `fetch` for the foundation tests, avoiding an extra HTTP test dependency before Phase 1 needs broader route coverage.

### Resolved dependency versions

| Package | Version |
| --- | --- |
| Vue | 3.5.47 |
| Vite | 8.4.1 |
| Vite Vue plugin | 6.1.1 |
| Express | 5.3.0 |
| mysql2 | 3.26.1 |
| ESLint | 10.16.0 |
| concurrently | 10.1.0 |

`npm install` reported 223 audited packages and zero vulnerabilities after all workspace dependencies were installed.

### Files created or updated

- Root: `.gitignore`, `.env.example`, `package.json`, `package-lock.json`, `eslint.config.js`, `README.md`.
- Client: workspace manifest, Vite configuration, HTML entry, Vue entry/component, and initial accessible CSS.
- Server: workspace manifest, configuration validation, MySQL pool factory, Express app, process entry point, and foundation tests.
- Documentation: updated this log with actual decisions and results.

### Verification results

| Verification | Result |
| --- | --- |
| `npm.cmd ls --depth=0` | Workspace dependency tree resolved without errors. |
| `npm.cmd run lint` | Passed with zero errors and zero warnings after template formatting was corrected. |
| `npm.cmd test` | 4 tests passed: unconfigured health, configured health query, JSON API 404, and SPA fallback. |
| `npm.cmd run build` | Vite 8.4.1 production build passed; 11 modules transformed. |
| `npm.cmd run check` | Full lint + test + build pipeline passed. |
| Development client request | `GET http://localhost:5173/` returned 200 and the Vite HTML entry. |
| Direct health request | Returned the expected generic JSON 503 because no credentials are configured. |
| Proxied health request | Vite `/api/health` proxy returned the same JSON 503 from Express. |
| Unknown API request | Returned JSON 404 with code `NOT_FOUND`. |
| Process cleanup | Ports 3001 and 5173 had no listeners after the smoke test. |

### Known Phase 0 limitation

The production server's health endpoint cannot return 200 until Phase 1 local database setup is complete. This is intentional: returning a false healthy response without checking MySQL would violate the specification. No database, user, schema, `.env`, or secret was created or accessed during Phase 0.

**Phase 0 gate status:** implementation and automated verification complete; waiting for user review before Phase 1.

## 2026-12-03 - Phase 1: database and REST API

### Approval and security boundary

- The user approved Phase 1 and repeated that secure local MySQL setup must be guided.
- AI may create schema, API, validation, repository, documentation, and isolated tests.
- The candidate must run administrative SQL and enter generated passwords locally. AI will not request, read, print, or write those credentials.

### Implementation completed before live database setup

- Added the idempotent `database/schema.sql` from the authoritative specification.
- Added `database/README.md` with administrator-prompt login, MySQL-generated random passwords, local-only accounts, least-privilege grants, schema application, `.env` creation, and account verification.
- Added thin REST routes for list, read, create, full update, and delete.
- Added request-shape, ID, title, and content validation with consistent JSON errors.
- Added a parameterized `mysql2/promise` repository with UTC timestamps and explicit database-to-API field mapping.
- Added startup checks for database connectivity and the required `notes` table.
- Added integration-test safeguards: the live suite skips without `TEST_DB_*`, fails on partial configuration, and refuses cleanup unless `TEST_DB_NAME` is exactly `notespace_test`.

### Current verification

- ESLint passes with zero findings.
- Vite production build passes.
- 18 non-database tests pass, covering the Phase 0 foundation plus REST CRUD, ordering, validation, ID errors, body limits, JSON fallbacks, and plain-text data.
- One MySQL integration test is correctly skipped until local test credentials and schema exist. It will verify real CRUD, parameter safety, sorting, persistence across pool recreation, deletion, and isolated cleanup.

### Authentication compatibility finding

- The first live test reached MySQL but mysql2 3.26.1 rejected automatic RSA public-key retrieval for a new `caching_sha2_password` account. This is a security hardening added in mysql2 3.26.0 against rogue-server credential recovery; no credential was exposed and the test database was not modified.
- Kept MySQL's preferred `caching_sha2_password` authentication rather than downgrading to deprecated `mysql_native_password`.
- Added an explicit local-development option guarded to loopback hosts and rejected in production. Remote production connections will require verified TLS.
- Added configuration tests for the default-disabled behavior, loopback allowance, remote-host rejection, production rejection, and invalid values.

**Phase 1 gate status:** complete and verified; waiting for user review before Phase 2.

### Secure local MySQL walkthrough progress

- Step 1 confirmed by the candidate: the `notespace` and `notespace_test` databases were created with `utf8mb4` configuration.
- Step 2 confirmed by the candidate: separate local-only application and test accounts were created with MySQL-generated passwords, the values were saved in the ignored `.env`, and `.env` was confirmed ignored by Git.
- Step 3 confirmed by the candidate: each account received only `SELECT`, `INSERT`, `UPDATE`, and `DELETE` on its matching database, with no cross-database or schema-changing privileges.
- Step 4 confirmed by the candidate: the tracked schema was applied by an administrator to both databases and both InnoDB `notes` tables were verified.
- Step 5 confirmed by the candidate: the explicit local-loopback public-key retrieval flags were enabled in the ignored `.env`; no account or password changes were required.
- No passwords or other secret values were shared with AI.

### Final Phase 1 verification

- Full `npm.cmd run check` passed: zero lint findings, 25 tests passed with no failures or skips, and the Vite production build succeeded.
- Live `notespace_test` integration verified parameterized create/read/update/delete, sorting, plain-text SQL/HTML-looking content, timestamps, persistence after pool recreation, and isolated cleanup.
- Live `notespace_app` HTTP smoke verified health 200, empty list, create, fetch, update with preserved `createdAt`, delete 204, and subsequent 404.
- A temporary development note survived a complete backend process stop/start, proving database persistence; it was deleted afterward.
- The combined root development command served the Vue entry with HTTP 200, and Vite successfully proxied `/api/health` and `/api/notes` to Express.
- Both development and test `notes` tables were left empty after verification.
- `.env` was confirmed ignored by `.gitignore`; no secret appeared in Git status or tool output.
- Ports 3001 and 5173 were released. Stale Node watch processes created by earlier tool sessions were identified by exact command line and stopped without affecting an unrelated Adobe Node process.

## 2026-12-03 - Phase 2: Vue CRUD experience

### Approval and scope

- The user approved Phase 2 after reviewing the completed Phase 1 gate.
- Build the real Vue note-management workflow against the verified API: load, create, edit, and confirmed delete.
- Preserve drafts on save failure, keep notes visible until deletion succeeds, and provide accessible loading, empty, error, dialog, and success states.
- Keep state local to a composable; do not add Pinia or a UI framework.

### Implementation decisions

1. Added one `notesApi` request boundary for relative URLs, JSON/content-type handling, 204 responses, network failures, and normalized server errors.
2. Added `useNotes` as the single owner of loading, notes, save, and delete state. Mutations update local state only after API success and always restore operation flags in `finally` blocks.
3. Used one `NoteEditor` for create and update. Local draft refs survive API failures; client validation trims only the title and preserves content whitespace.
4. Used native `<dialog>` elements for editor and delete confirmation. Escape/cancel never deletes, the safe Cancel action receives initial focus, and unsaved editor changes require confirmation.
5. Restored focus to the invoking control when it still exists. After confirmed deletion removes that control, focus moves to the main collection instead of being lost.
6. Kept UI state in Vue Composition API without Pinia, a router, or a component library.
7. Added a restrained responsive visual foundation now, while reserving search and the deeper accessibility/responsive audit for Phase 3.

### Components and client modules

- `AppHeader.vue`: brand and primary create action.
- `NoteCard.vue`: plain-text preview, timestamp, accessible edit/delete actions.
- `NoteEditor.vue`: create/edit form, character limits, local draft, errors, and unsaved-change handling.
- `ConfirmDialog.vue`: title-specific, default-safe destructive confirmation.
- `EmptyState.vue` and `ToastMessage.vue`: first-run guidance and success feedback.
- `notesApi.js` and `useNotes.js`: HTTP boundary and application state.

### Automated and browser verification

- Added 10 dependency-free client tests for API normalization, 204 handling, network errors, sorting, create/update state, pessimistic deletion, and failed-delete preservation.
- Root `npm test` now runs both client and server suites: 35 tests passed in the final pipeline.
- Installed only `playwright-core` for the E2E gate and reused the existing Microsoft Edge installation; npm reported zero vulnerabilities.
- The required Computer Use skill was inspected, but its mandatory `node_repl` automation tool was unavailable in this session. The local Playwright/Edge test provided the safe browser fallback.
- Browser flow passed: empty state → create → reload persistence → edit → mobile check → unsaved-draft cancel/confirm → delete cancel → confirmed delete → reload empty state.
- Verified the editor initially focuses Title, delete confirmation initially focuses Cancel, and focus moves to the main collection after confirmed deletion.
- Verified 360px layout has no horizontal overflow and visually inspected 1440px desktop plus 360px mobile screenshots.
- Browser console/page errors: zero after adding the intended SVG favicon.
- `npm.cmd run check` passed after the final focus change: clean lint, 10 client tests, 25 server/live-MySQL tests, and production build.
- E2E cleanup left the database empty; ports 3001/5173 and all Notespace Node/Edge processes were stopped.

**Phase 2 gate status:** complete and verified; waiting for user review before Phase 3.

## 2026-12-03 - Phase 3: search, design, and accessibility

### Approval and scope

- The user approved Phase 3 after reviewing the verified Vue CRUD gate.
- Add local search across titles and content with an explicit clear control and distinct no-results state.
- Audit keyboard navigation, focus, dialog behavior, responsive layouts, reduced motion, and automated accessibility rules at desktop and mobile sizes.
- Keep search client-side and dependency-light; do not expand the API for the small single-user dataset.

### Implementation decisions

1. Added a pure `filterNotes` utility rather than mixing filtering into API or mutation state. Search trims the query, matches title/content without case sensitivity, and never mutates the source collection.
2. Added a labelled search control with a visible clear action, Escape-to-clear behavior, maintained focus, and a result count such as `1 of 3 notes`.
3. Reused `EmptyState` with explicit modes so an empty database and zero search matches communicate different next actions.
4. Added skip navigation and a focusable collection heading. After deleting the invoking card, focus moves to that heading; dialog cancellation still returns focus to the original button.
5. Linked editor errors through `aria-describedby`, retained semantic `required`, and disabled native form popups with `novalidate` so the app's accessible error message is consistently used.
6. Added forced-colors borders and retained the existing reduced-motion override for all animations/transitions.
7. Added `axe-core` directly to the existing Playwright/Edge harness instead of adopting another test framework or wrapper.

### Verification and findings

- Added five search unit tests: blank query identity, title matching, content matching, no matches, and source immutability. Client suite now has 15 tests.
- Final `npm.cmd run check` passed: zero lint findings, 15 client tests, 25 server/live-MySQL tests, and a successful 21-module production build.
- Edge E2E passed with zero console/page errors and six zero-violation axe audits: empty state, note editor, note collection, no search results, mobile collection, and delete confirmation.
- Keyboard checks passed for skip navigation, editor initial focus and reverse-tab order, unsaved-change confirmation, search Escape clearing/focus retention, safe delete focus, and post-delete collection focus.
- Search checks passed for content matching, result count, no-results copy, explicit clear action, case-insensitive title matching, and Escape clearing.
- Responsive checks passed at 1440×900 and 360×800 with no horizontal overflow. Both screenshots were visually inspected for hierarchy, clipping, readability, and practical controls.
- Reduced-motion emulation confirmed the transition duration collapses to `0.01ms` (serialized by Edge as equivalent `1e-05s`).
- The first axe run found a serious brand-link name mismatch because an explicit label omitted the visible tagline. Removing the overriding label aligned visible and accessible names; all subsequent audits passed.
- npm audited 225 packages after adding `axe-core` and reported zero vulnerabilities.
- Browser cleanup removed the smoke note and stopped all Notespace Edge/Node processes; ports 3001 and 5173 are free.

**Phase 3 gate status:** complete and verified; waiting for user review before Phase 4.

## 2026-12-03 - Phase 4: production and failure-state verification

### Approval and scope

- The user approved Phase 4 after reviewing the completed search/accessibility gate.
- Verify the compiled Vue application through Express in production mode, including SPA refresh and JSON API fallback behavior.
- Exercise invalid forms and recoverable load/save/delete failures while proving drafts and notes are preserved.
- Run final lint, client tests, live MySQL tests, browser accessibility checks, build, dependency audit, and repository hygiene review.
- Reconcile README claims with actual commands/results and add authentic AI-development examples without inventing URLs or outcomes.

### Implementation and verification decisions

1. Extended the existing browser acceptance test instead of adding another runner or browser dependency. Its base URL and screenshot directory are environment-configurable, so the same flow can verify Vite during development and the Express-served build in production.
2. Simulated API `503` responses at the browser network boundary for load, create, and delete. This exercises the real Vue error handling deterministically without stopping MySQL or weakening the database configuration.
3. Verified that a failed create keeps both title and multiline content in the editor, and a failed delete keeps both the note and confirmation dialog available for retry.
4. Added explicit browser checks for blank-title rejection, frontend-route refresh, unknown `/api` JSON 404 behavior, and the existing delete-cancel flow.
5. Kept production security behavior unchanged: `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=false` in the production process. The local-development exception remains loopback-only and is rejected by configuration when `NODE_ENV=production`.
6. Generated one desktop and one mobile screenshot from the passing production flow and visually inspected both before referencing them in the README.

### Commands and measured results

| Command/check | Outcome |
| --- | --- |
| `npm.cmd run lint` | Passed with zero errors and warnings after the E2E extension. |
| `npm.cmd run check` | Passed: 15 client tests, 25 server/live-MySQL tests, ESLint, and Vite 8.4.1 production build; 21 modules transformed. |
| Production `npm.cmd start` with `NODE_ENV=production` and public-key retrieval disabled | Express verified MySQL, listened on `127.0.0.1:3001`, and served the compiled Vue application and API from one origin. |
| Production `npm.cmd run test:e2e` | Passed CRUD, persistence/reload, invalid form, retryable load/save/delete failures, search, dialog cancellation, focus, reduced motion, frontend refresh, JSON API 404, and responsive overflow checks. |
| Seven `axe-core` states | No violations in load error, empty state, note editor, note collection, no-results, mobile collection, or delete confirmation states. |
| Browser error capture | Zero unexpected console errors or page errors after expected simulated failures were recovered. |
| 1440px and 360px screenshots | Visually inspected; controls are legible, layouts are unclipped, and the mobile page has no horizontal overflow. |
| `npm.cmd audit --audit-level=high` | Official registry advisory check found zero vulnerabilities. |
| `npm.cmd ls --depth=0` and `npm.cmd prune --dry-run` | Dependency tree resolved cleanly; no extraneous packages were found. |
| Secret-pattern review excluding `.env`, generated output, lockfile, and dependencies | Only empty `.env.example` placeholders, configuration property access, documented prompts, and an explicitly fake test password matched. No credential value was found. |
| Dump/backup scan | No `.dump`, `.bak`, `.sql.gz`, SQLite, or database export artifact found; `database/schema.sql` is the only SQL file. |
| `git check-ignore -v .env` | Confirmed the real environment file is ignored by the tracked `.gitignore` rule. |
| Process cleanup | The production server and browser closed; ports 3001 and 5173 were free afterward. |

### Failure found and corrected during the gate

The first production E2E attempt failed the skip-link focus assertion after the new retry button disappeared. The browser retained a different tab-sequence origin after removing the focused error state. The test now reloads the successfully recovered empty state before starting its independent first-tab assertion. The complete production flow then passed. This changed test isolation only; application behavior was not weakened or hidden.

### Documentation and AI-assistance record

- Updated the README with the verified production command, architecture rationale, API example, screenshots, measured test/audit results, realistic limitations, and explicit Phase 5 deployment status.
- Added three representative prompt excerpts that actually occurred in this project and separated AI contributions from candidate-controlled approvals, credential entry, MySQL administration, and verification.
- No live URL, GitHub URL, deployment claim, secret, or fabricated test result was added.

**Phase 4 gate status:** complete and verified. The build is clean, no known high-severity functional defect or dependency vulnerability was found, documentation matches the commands that ran, and Phase 5 remains blocked pending explicit user approval.

## 2026-12-03 - Phase 5: GitHub publication and Railway deployment

### Approval and scope

- The user explicitly approved Phase 5 and completed GitHub and Railway browser authorization locally.
- Publish the verified source, deploy exactly one Express application service and one MySQL service, use private database networking and persistent storage, generate HTTPS, and prove live CRUD plus persistence across redeploy.
- Keep all account passwords, database passwords, access tokens, and environment values out of chat, Git, application logs, and command arguments.

### Provider verification and deployment decisions

1. Reviewed current official Railway documentation before provisioning. Railway's current Node builder detects the root npm workspace, injects `PORT`, and supports explicit build/start commands and HTTP health checks. Its MySQL template is private by default and mounts a persistent volume at `/var/lib/mysql`.
2. Kept the two-service architecture from the specification: one `notespace` application service and one `MySQL` service. The database has no public TCP proxy.
3. Configured the application with private reference variables for host and port, a separate database name/user, `NODE_ENV=production`, and Railway-scoped MySQL 8 authentication behavior.
4. Extended the public-key retrieval guard to allow production only when `DB_HOST` matches `*.railway.internal` and Railway injects an environment ID. Loopback production, a Railway-looking hostname outside Railway, and arbitrary public hosts remain rejected. Railway documents that its private service network is isolated and encrypted with WireGuard.
5. Created `notespace_app` with `caching_sha2_password` and only `SELECT`, `INSERT`, `UPDATE`, and `DELETE` on `notespace.*`. The running application does not receive administrator credentials.
6. Applied explicit `npm run build`, `npm start`, `/api/health`, 120-second HTTP health-check, and on-failure restart settings through Railway's service API, then queried the non-secret service configuration to confirm them.

### GitHub publication

- Renamed the unborn default branch from `master` to `main`.
- Added `.gitattributes` so source is normalized to LF while screenshots remain binary.
- Reviewed all staged paths and assigned-secret patterns before the first commit; only `.env.example` was staged, while the real `.env`, dependencies, build output, and test output remained ignored.
- Created root commit `7f6e0e4` (`Build Notespace full-stack CRUD application`).
- Created the public repository `https://github.com/shawnng078-ops/notespace`, pushed `main`, and verified the remote tree contains no real environment file or ignored build/dependency path.
- Added and pushed commit `6c1c13d` (`Support Railway private MySQL authentication`) after 15 client and 28 server/live-MySQL tests plus lint/build passed.

### Database provisioning and credential handling

- Railway provisioned MySQL 8 with a ready persistent volume mounted at `/var/lib/mysql`.
- A broad diagnostic configuration command unexpectedly returned the template-generated administrator value in its tool output. That credential was treated as exposed and immediately replaced in both MySQL and Railway before deployment; the displayed value is no longer valid.
- The replacement administrator password and dedicated application password were generated cryptographically in process memory. They were delivered to Railway through standard input and to MySQL through a private SSH tunnel; neither value was printed, committed, written into a command argument, or retained in the provisioning script.
- Railway required an SSH key for its private tunnel. Generated a dedicated `notespace-railway` Ed25519 key under the local user `.ssh` directory and registered only the public key with Railway. The private key is outside the repository.
- The provisioning connection verified the `notes` table and the restricted account's grants. The temporary helper remains under ignored `test-results` and contains no credential.

### Live deployment and acceptance results

| Check | Result |
| --- | --- |
| Railway build | Railpack used Node 24.22.3, installed the locked workspace, found zero npm vulnerabilities, and completed the 21-module Vite build. |
| Railway resources | `notespace` application and `MySQL` database both report Online; MySQL has a persistent volume and private endpoint. |
| Public domain | `https://notespace-production-c2d7ef41.up.railway.app` is active over HTTPS. |
| Health/API | Live `/api/health` returned `{"status":"ok"}` and `/api/notes` returned an empty collection before testing. |
| Live E2E | Passed blank validation, recoverable load/save/delete failures, CRUD, reload, search, cancel paths, frontend refresh, JSON API 404, focus, reduced motion, responsive overflow, and seven axe audits. |
| Browser diagnostics | Zero unexpected console or page errors on the live domain. |
| Live screenshots | Captured at 1440px and 360px, visually inspected, and copied into `docs/screenshots`. |
| Redeploy persistence | Created a temporary note, redeployed the application to a new successful deployment, fetched the same note afterward, and then removed it. |
| Final hosted data | `/api/notes` returned zero notes after cleanup. |
| Final service configuration | API query confirmed build `npm run build`, start `npm start`, HTTP health path `/api/health`, timeout 120, and on-failure restart policy. |

### Issues encountered and resolved

- Railway's new `environment edit --service-config` command reported no changes while a non-secret service query still showed unset command/health fields. Used Railway's documented `serviceInstanceUpdate` API mutation and verified each saved field explicitly.
- The first private tunnel attempt stopped before any database action because no SSH key existed. Registered the dedicated public key, then reran provisioning successfully.
- The temporary PowerShell provisioning helper required three compatibility corrections for Windows PowerShell 5 (numeric literal, RNG API, and process arguments). Each failed before connecting or changing credentials. The successful run then rotated and provisioned atomically through the already-authenticated tunnel.
- PowerShell's `Invoke-WebRequest` produced a local null-reference error while parsing the successful `204` DELETE response; a subsequent live list confirmed the deletion completed and the database was empty.

### Candidate control and AI assistance

- Candidate control: approved Phase 5, authorized GitHub and Railway in the local browser, retained ownership of both accounts, and never shared credentials in chat.
- AI assistance: verified current provider behavior, installed official CLIs with approval, created/pushed the repository, provisioned least-privilege infrastructure, deployed, exercised the live application, corrected provider configuration, and recorded measured results.
- The public README now includes the real GitHub URL, live HTTPS URL, live screenshots, deployment architecture, and final measured test results.

**Phase 5 gate status:** complete and verified. An independent reviewer can open the HTTPS URL and create, edit, search, and delete notes; application redeployment preserves MySQL data.





