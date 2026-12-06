# FinEdge — Personal Finance & Expense Tracker

Single repository for the Airtribe group project and future web client. Phase 1 builds only the Node.js 22 / Express MVC backend; Phase 2 will add a separately installable frontend. No framework has been chosen for the frontend.

## Structure
- `backend/`: Express REST API, independent npm project, JSON persistence via `fs/promises`, feature-specific tests.
- `frontend/`: reserved directory, no dependencies or build yet.
- `docs/`: shared API contract, team plan and GitHub web setup.
- `.github/`: mandatory-review configuration files and CI workflow (GitHub rulesets must be enabled separately).

## Run the backend (Node.js 22)
From the repository root:

```sh
cd backend
npm install
# Generates package-lock.json. Commit it before activating required CI.
cp .env.example .env
npm run dev
```
On Windows copy `.env.example` to `.env` using Explorer or `Copy-Item .env.example .env` in PowerShell. The server runs at `http://localhost:3000/health`. From `backend/`, run `npm run test:coverage`; from repository root, run `npm --prefix backend run test:coverage`. Once the lockfile exists, use `npm ci` instead of `npm install` for normal installs.

## API and learning scope
Existing routes retain their original paths (`/health`, `/users`, `/transactions`, `/summary`). See [API contract](docs/API_CONTRACT.md). The baseline includes registration, transaction CRUD, filters, monthly analytics, validation, logging, custom errors and asynchronous JSON persistence. User authorization, budget endpoints, JWT sessions, TTL summary caching, CORS/rate limiting and improved money handling remain team tasks. Choose analytics/reporting and advanced middleware as the two bonus tracks. Never expose the starter to real user data: transactions are currently shared and unauthenticated. JSON storage is single-process learning/demo storage, not a production database.

## Team workflow
Read [team plan](docs/TEAM_PLAN.md) and [GitHub web setup](docs/GITHUB_SETUP.md). Work on feature branches; review and squash merge via GitHub. CI runs backend tests on every PR to main/master, including frontend-only changes. Line and function coverage each must reach 80%. The PR author cannot approve their own PR. The PR template and CODEOWNERS are already configured for @anuljain23.

## Adding the frontend later
See [frontend plan](frontend/README.md). Keep its own `package.json`, lockfile, `.env.example`, test and build scripts. Use the documented API contract; the backend stays independently runnable. Add a frontend CI job and require its check only after it exists and passes. Keep the existing backend check name stable.

## Submission
Public GitHub repository link and merged PR link; do not commit real financial data, secrets or local runtime JSON files.

## Verification status
JavaScript syntax and workflow structure can be checked without npm packages. This archive does not ship a dependency lockfile: npm registry access was unavailable during preparation. Generate and commit `backend/package-lock.json` and run coverage locally before publishing/enforcing CI.
