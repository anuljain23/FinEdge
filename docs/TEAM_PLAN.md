# Parallel development plan (3–4 contributors)

## Shared contracts and kickoff (day 0)
- Owner creates public GitHub repository, uploads scaffold (including backend/package-lock.json), configures ruleset, invites collaborators with **Write** (not Admin) permissions.
- Agree on API payloads and response format `{data: ...}` / `{error: {message: ...}}`.
- Each member creates an issue and feature branch from `main`; no direct pushes to `main`.
- The starter contains a baseline implementation; each member owns improvement, hardening, tests and documentation for their area.

| Member | Primary ownership | Deliverables | Main files |
|---|---|---|---|
| 1 | Users / authentication | user registration, duplicate validation, password handling, user tests; optional JWT | `userRoutes`, `userController`, `userService`, `userModel`, `tests/users*` |
| 2 | Transactions | CRUD, query filters, transaction validation contract, transaction and budget tests | `transactionRoutes`, `transactionController`, `transactionService`, `transactionModel`, `tests/transactions*` |
| 3 | Middleware / persistence | error handling, request logging, validators, atomic JSON file store, concurrency tests | `middleware/*`, `models/fileStore.js`, `tests/middleware*` |
| 4 | Analytics / docs / CI | monthly insights, summary caching with TTL, API examples/Postman, CI and PR docs | `summary*`, `utils/analytics.js`, `docs/*`, `.github/*`, `tests/summary*` |

**Three-person option:** Member 3 also owns CI/README; Member 1 owns Postman; Member 2 owns summary and analytics. Divide tests by feature rather than having a single testing owner.

All API file paths in the table are relative to `backend/src/` and all test paths to `backend/`. Member 3 owns CORS/rate limiting for the planned advanced middleware bonus; Member 4 owns TTL caching and coordinates cache invalidation with Member 2. Reserve `frontend/` for phase 2. Shared contract and CI changes are coordinated with the owner.

## Integration schedule
- Day 0: owner merges scaffold, establishes branch rules and API contracts.
- Days 1–2: members independently build features and tests in `feature/users-*`, `feature/transactions-*`, etc.
- Day 3: small PRs (ideally under 300 changed lines), CI, peer reviews; resolve conflicts via rebase.
- Day 4: end-to-end integration, error cases, Postman verification, demo, final submission.

## Review matrix
- Members can peer review each other, but the owner must still approve each contributor PR.
- Owner is CODEOWNER; for owner-authored PRs, add a trusted second code owner with write access first (ordinary peer approval alone is not enough if code-owner review is required).
- Avoid having all members edit `backend/src/app.js`, `backend/package.json`, and `.github/workflows/ci.yml` simultaneously; coordinate shared changes in an issue.

## Definition of done
- Contract and docs updated; meaningful positive/negative tests added; 80% coverage thresholds pass; review approved; CI green; no secrets; branch up-to-date; PR merged through GitHub.
