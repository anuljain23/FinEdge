# Transaction and Summary authentication contract

All six endpoints under `/transactions` and `/summary` require `req.user.id`.
The transaction and summary controllers and services are already user-scoped.
The authentication teammate must verify a JWT and set `req.user = { id: verifiedToken.sub }`
**before** these route handlers execute. The ID must never come from an unverified
request header, query parameter or body.

Temporary identity support is intentionally restricted to:
- `NODE_ENV=development`: fixed identity `dev-user-001` for local-only development.
- `NODE_ENV=test`: `x-test-user-id` for isolated integration tests only.
- All other environments: missing verified identity returns HTTP 401.

Before deployment, replace the development/test identity adapter with the actual
JWT middleware. Never expose the development server to real users or financial data.
Do not accept client-supplied `userId` as ownership; POST overwrites it with the
verified user ID. Existing transactions without a `userId` are inaccessible;
clear demo data or migrate only with verified ownership.

Transaction endpoints: POST, GET list, GET by ID, PATCH, DELETE.
Summary endpoint: GET. List and summary filters: type, category, month,
startDate, endDate. Invalid month/date ranges return 400. Cross-user
GET/PATCH/DELETE by ID return 404, missing identity returns 401.

The future auth integration should replace `requireUser` or install JWT
verification upstream while retaining the `req.user.id` contract.
