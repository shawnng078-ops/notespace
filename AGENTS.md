# Notespace Project Instructions

## Authority and scope

- Read `PROJECT_CONTEXT.md` completely before making project changes. It is the authoritative specification; this file only summarizes persistent working rules.
- Build a small, interview-ready Notespace CRUD application with Vue 3, Vite, plain JavaScript ES modules, Express, and MySQL.
- Do not use Superpowers skills for this project unless the user explicitly reverses that instruction.
- Do not implement application code until the user approves the preflight report.
- After approval, work through the phases in `PROJECT_CONTEXT.md` in order and stop at each phase gate for review.

## Engineering priorities

- Prioritize reliable CRUD, persistence, security, accessibility, maintainability, and clear JavaScript fundamentals.
- Keep dependencies lean. Do not add TypeScript, Pinia, authentication, rich text, Markdown rendering, or other out-of-scope features.
- Treat note content as plain text. Never use `v-html` for user content.
- Use async/await, small focused modules, Vue 3 Composition API, semantic HTML, visible focus states, and reduced-motion support.
- Do not claim anything works without running an appropriate verification command or manual check.

## Intended architecture

- Use one repository with a root npm workspace coordinating `client` and `server` packages.
- Development: Vite on port 5173 proxies `/api` to Express on port 3001.
- Production: Express serves `client/dist`; API routes are registered before static assets and the frontend-only SPA fallback.
- Backend code must separate the Express app from the listening entry point so API tests can inject an isolated database pool.
- Use a bounded `mysql2/promise` pool, UTC dates, parameterized SQL, explicit row mapping, and the REST contract from `PROJECT_CONTEXT.md`.

## Secrets and database safety

- Never request, print, log, read, or commit passwords or other secrets.
- Local credentials belong only in an ignored root `.env`; provide safe placeholders in `.env.example`.
- Never expose database variables through Vite or any `VITE_*` variable.
- Use separate, least-privilege `notespace_app` and `notespace_test` MySQL users limited to their own databases.
- Runtime users receive data CRUD privileges only. An administrator applies `database/schema.sql` separately.
- Tests must require explicit test configuration and must refuse destructive setup against the development or production database.
- Never drop/reset databases or tables without explicit user authorization.

## Validation and testing

- Enforce the same title/content limits on client and server: trimmed title 1-120 characters; string content 0-20,000 characters.
- Preserve content whitespace/newlines, reject invalid input shapes and IDs, and return the specified JSON error schema without internal details.
- Do not remove a note from the UI until a successful DELETE response is received.
- Verify API CRUD, sorting, validation, missing resources, JSON 404 behavior, persistence, production static serving, keyboard flows, responsive layouts, and delete cancellation.
- Use an isolated `notespace_test` database for integration tests and close all pools/processes cleanly.

## Workflow and records

- Before each phase, state the intended outcome and important decisions in plain language.
- After each phase, report changed files, commands run, actual results, known limitations, and the next gate.
- Maintain `DEVELOPMENT_LOG.md` with truthful engineering decisions, AI assistance, commands, results, and candidate verification. Do not invent prompts, results, URLs, or screenshots.
- Preserve user work and inspect Git status before edits. Never commit secrets, `.env`, database dumps, `node_modules`, build output, or coverage output.

