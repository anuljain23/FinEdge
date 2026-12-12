# FinEdge Postman collection

Import `FinEdge.postman_collection.json` into Postman, start the backend at `http://localhost:3000`, and adjust the `baseUrl` collection variable if necessary.

Run folders **in order**: **Health → Users → Transactions → Budgets → Analytics & Reporting → Authentication & Ownership → Cleanup**.

Use a **fresh backend data directory** for deterministic analytics totals and budget assertions. The Users folder registers and logs in a test user, saves the JWT as `authToken`, and changes that user's currency preference from INR to USD. Transactions and budgets use the authenticated account. The ownership folder creates a second user and stores `secondToken` to verify account isolation.

The collection now covers the routes present on `main`, including `PATCH /users/me/preferences`, `POST /budgets`, `GET /budgets`, `GET /budgets/:month`, and `PUT /budgets/:month`. Tests check invalid inputs, duplicate budgets, missing budgets, ownership, preferred currency in financial responses, budget progress, and monthly trends.

The Cleanup folder deletes generated transactions, but **does not delete the generated users or budgets**, since the backend does not expose delete endpoints for them. Use a new data directory for another exact-value run.

Only synthetic user accounts and fictional financial amounts are used. Do not commit actual tokens or personal financial data.

**Scope:** This branch updates the Postman collection against the latest `main` API. The separate Bonus D middleware branch is not part of `main` and is therefore not included here.
