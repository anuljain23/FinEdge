# Backend

Node.js 22 and Express 5, MVC layers. Run `npm install` once to generate the missing lockfile, then `npm run dev` and `npm run test:coverage`. Commit the lockfile; subsequent installs should use `npm ci`. Copy `.env.example` to `.env` before running. Test files use isolated temporary JSON directories and never touch development records.

See [shared API contract](../docs/API_CONTRACT.md) and [team plan](../docs/TEAM_PLAN.md). This starter is not an authenticated multi-user service.
