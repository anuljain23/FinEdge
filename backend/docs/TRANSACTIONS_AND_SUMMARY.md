# Authenticated transactions and summary

All transaction CRUD endpoints and GET /summary require `Authorization: Bearer <JWT>` from POST /users/login.
The existing authentication middleware verifies the JWT and sets `req.user.id`. Client-supplied userId, id and createdAt are rejected on transaction creation. Each stored transaction includes the authenticated userId. The server never accepts an ownership transfer on PATCH.

- POST /transactions: create an income or expense with numeric positive amount, nonblank category, YYYY-MM-DD date and optional string note; returns 201.
- GET /transactions: list only your transactions, optionally filtering by type (income/expense), category (exact match), or month (YYYY-MM).
- GET /transactions/:id: retrieve only your transaction; otherwise 404.
- PATCH /transactions/:id: partial update of type, amount, category, date, note; otherwise 404 or 400.
- DELETE /transactions/:id: delete only your transaction; returns 204 or 404.
- GET /summary: user-specific income, expenses, balance, transactionCount, monthlyTrends, with the same filters.

Invalid filters or payloads return 400. Missing, expired, or invalid JWTs return 401.
Existing records without userId are deliberately not visible to any authenticated user; migrate ownership only through a trusted, audited process.
Data remains in the existing JSON file store, intended for a single-process learning/demo deployment.
