# FinEdge backend

Node.js 22 and Express 5 with MVC controllers, reusable services, JWT login,
JSON-file persistence, and isolated automated tests.

## Getting started

1. Run `npm ci` from the `backend/` directory.
2. Copy `.env.example` to `.env` and set a strong `JWT_SECRET`.
3. Run `npm run dev` to start the API.
4. Run `npm test` and `npm run test:coverage` to verify changes.

Files in `src/data/` are development-only JSON records. The file store is
appropriate for the assignment, not a multi-process production deployment.

## Authentication and transaction ownership

Register a user using `POST /users`, then log in using `POST /users/login`.
Send the returned token with **every transaction and summary request**:

```http
Authorization: Bearer <JWT>
```

Only the authenticated user's transactions are returned or modified. The server
derives `userId` from the verified token. It does not trust an ID provided by
the client. Missing, expired or invalid tokens return HTTP 401. Accessing another
user's transaction by ID returns HTTP 404, the same as an unknown transaction.

Records created by older unauthenticated versions have no `userId`. These are
intentionally invisible to every user to prevent leaking historical shared data.
If existing development data matters, migrate it only after confirming ownership
from a trusted external source; never assign all legacy data to one user.

## Assigned routes

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/transactions` | Create an income or expense |
| GET | `/transactions` | List only the signed-in user's transactions |
| GET | `/transactions/:id` | Read an owned transaction |
| PATCH | `/transactions/:id` | Update permitted fields on an owned transaction |
| DELETE | `/transactions/:id` | Delete an owned transaction |
| GET | `/summary` | Signed-in user's income, expenses, balance and reports |
| GET | `/summary/categories` | Category totals for the signed-in user |
| GET | `/summary/trends` | Monthly trends for the signed-in user |

Create requests require `type` (`income` or `expense`), a positive finite numeric
`amount`, nonempty `category`, and a real `date` in `YYYY-MM-DD` format.
`note` is optional text. PATCH accepts a nonempty subset of these fields.
Clients cannot change `id`, `userId`, or `createdAt`.

List and report endpoints share optional filters: `type`, case-insensitive
`category`, `month` (`YYYY-MM`), `from`, and `to` (inclusive ISO dates).
Invalid filters and invalid request bodies return HTTP 400.

The existing analytics helpers remain unchanged; every report first loads
only the authenticated user's transactions.

## Verification

`tests/transactions.test.js` checks CRUD and validation;
`tests/summary.test.js` checks filtered reports; and
`tests/ownership.test.js` covers JWT enforcement, two-user isolation,
foreign-ID access, ownership forgery, and legacy unowned data.

A Postman collection is available in `postman/FinEdge.postman_collection.json`.
Older collection requests may need the JWT header added before use.

## Monthly budgets (mandatory Budget entity)

Budget records are owned by the authenticated user and persisted in `data/budgets.json`.
A user may have one budget per month. Each record stores `monthlyGoal` and
`savingsTarget` as non-negative numeric amounts.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/budgets` | Create a monthly budget (201, or 409 for duplicates) |
| GET | `/budgets` | List the authenticated user's budgets |
| GET | `/budgets/:month` | Read a budget by YYYY-MM (404 if missing/foreign) |
| PUT | `/budgets/:month` | Replace goal and savings target for an existing month |

Example create or update body:
```json
{ "month": "2026-12", "monthlyGoal": 40000, "savingsTarget": 10000 }
```
All routes require `Authorization: Bearer <JWT>`. User IDs are never accepted
from clients. Budget amounts are not automatically linked to transactions.

## User preferences

`GET /users/me` now returns `preferences.currency` (default `INR`).
`PATCH /users/me/preferences` accepts `{ "currency": "USD" }` with
an authenticated JWT. The currency must be exactly three uppercase letters.
Existing users without stored preferences receive the default currency.

## Currency preference across financial APIs

The authenticated user's `preferences.currency` is returned in
`meta.currency` for transaction, budget, summary, category and trend responses.
Clients should use this metadata to choose currency formatting consistently,
rather than relying on a global currency setting. The profile endpoint exposes
the same preference.

**Important:** Currency preference is presentation metadata, not foreign-exchange
conversion. Changing it does not recalculate or convert existing transaction
or budget amounts. All stored amounts remain numerically unchanged. Do not
represent historical amounts as converted values; real multi-currency support
would require recording denominations and exchange rates separately.

## Budgets and preferences in reporting

The existing `/summary` totals and category breakdown are preserved.
Summary responses also include the authenticated user's `currency`,
a `budget` object for an unfiltered `?month=YYYY-MM` request, and a
`budgetOverview` array for an unfiltered overall summary. Monthly trends
include a `budget` object (or `null`) for each reported month.

`monthlyGoal` is interpreted as the **maximum monthly expenses**.
`remainingBudget = monthlyGoal - expenses`, and
`actualSavings = income - expenses`. Budget progress includes
`budgetUsedPercent`, `overBudget`, `savingsRemaining`, and
`savingsTargetMet`. Months without transactions count as zero activity.
Filtered monthly summaries omit budget progress to avoid comparing a
partial month's transactions against a full-month target. Filtered trends
still compare budgets against **complete** monthly totals.

Currency preference applies to response metadata and reporting context.
It does not perform exchange-rate conversion; all amounts retain their
original stored numeric values.

## Bonus D: Advanced middleware

- **Rate limiting:** in-memory, per-IP fixed window; defaults to 1,000
  requests per 60 seconds. Exceeding the limit returns HTTP 429 with
  `Retry-After` and `RateLimit-*` headers. Configure with
  `RATE_LIMIT_MAX` and `RATE_LIMIT_WINDOW_MS`.
- **CORS:** configure a comma-separated allowlist in `CORS_ORIGINS`.
  Allowed preflight requests return 204; unknown preflights return 403.
  Non-browser clients are not restricted by CORS and still require JWT.
- **Request logging:** existing middleware logs method, path, status,
  and duration for all requests.
- **Summary TTL cache:** `GET /summary` responses are cached for 30 seconds
  by authenticated user and normalized query parameters, after authentication
  and validation. `X-Cache: MISS|HIT|BYPASS` indicates cache behavior.
  Successful transaction, budget, and preference writes invalidate only the
  authenticated user's cached summaries. Configure `SUMMARY_CACHE_TTL_MS`
  (0 disables caching). Other summary endpoints are not cached.

The rate limiter and cache are local to one Node process. Multi-instance
deployments need a shared store (for example Redis) for consistent behavior.
