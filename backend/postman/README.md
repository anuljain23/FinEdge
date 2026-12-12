# FinEdge Postman collection

Import `FinEdge.postman_collection.json` into Postman and start the backend at `http://localhost:3000` (or change `baseUrl`).

Run the folders **in order** using the Collection Runner: Health → Users → Transactions → Analytics & Reporting → Authentication & Ownership → Cleanup. Use an **empty backend data directory** for the exact analytics assertions.

The Users folder registers an example user, saves `userEmail` and `userId`, logs in, and stores the JWT as `authToken`. Transaction, reporting, and cleanup requests automatically send `Authorization: Bearer {{authToken}}`. The ownership folder creates a second user and stores a separate `secondToken` for cross-user isolation tests.

The collection covers all 12 distinct API routes, transaction filtering, analytics, missing/invalid JWTs, rejected ownership spoofing, and second-user isolation. Only generated example accounts and fictional transaction amounts are used. Do not commit real access tokens or production financial data.

The collection runner creates temporary sample transactions and deletes them in Cleanup. It does not remove the sample users. Re-run with a fresh data directory to keep expected summary totals deterministic.
