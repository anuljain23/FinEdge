# FinEdge API contract — phase 1

Base URL in local development: `http://localhost:3000`. Requests with bodies use `Content-Type: application/json`. Route paths remain identical to the assignment; a future proxy can expose them under `/api` without changing Express routes.

| Method | Path | Body / query | Success |
|---|---|---|---|
| GET | `/health` | — | 200 `{ "status": "ok" }` |
| POST | `/users` | name, email, password (8+ chars) | 201 user without password hash |
| POST | `/transactions` | type, amount, category, date, optional note | 201 transaction |
| GET | `/transactions` | optional type, category, month (YYYY-MM) | 200 array |
| GET | `/transactions/:id` | UUID | 200 transaction |
| PATCH | `/transactions/:id` | subset of transaction input fields | 200 updated transaction |
| DELETE | `/transactions/:id` | UUID | 204 empty body |
| GET | `/summary` | same filters as list | 200 income, expenses, balance, transactionCount, monthlyTrends |

Success responses use `{ "data": ... }` except health and 204. Errors use `{ "error": { "message": "..." } }`. Invalid input 400, missing route/entity 404, duplicate email 409, unexpected failure 500.

Example transaction: `{ "type": "expense", "amount": 199.5, "category": "food", "date": "2026-01-15", "note": "Lunch" }`. `type` is income or expense; amount is a positive finite number; date is YYYY-MM-DD. Amounts are currently JS numbers, so precise currency handling is a planned improvement. IDs are server-generated; client should treat IDs as opaque strings. Monthly trends are sorted by month and contain month, income and expenses.

Current implementation is a local educational baseline: no authenticated session, ownership checks or CORS configuration yet. Before connecting a real frontend, define login/session contracts and enforce per-user access. Budget routes, date range filters and TTL invalidation are planned. No live service should use real financial data until security and money handling are addressed.
