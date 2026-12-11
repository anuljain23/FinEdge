# Backend

Node.js 22 and Express 5, MVC layers. Run `npm install` once to generate the missing lockfile, then `npm run dev` and `npm run test:coverage`. Commit the lockfile; subsequent installs should use `npm ci`. Copy `.env.example` to `.env` before running. Test files use isolated temporary JSON directories and never touch development records.

See [shared API contract](../docs/API_CONTRACT.md) and [team plan](../docs/TEAM_PLAN.md). This starter is not an authenticated multi-user service.

## Analytics & Reporting

All report endpoints and `GET /transactions` accept the same optional filters: `type` (`income`/`expense`), `category` (not case-sensitive), `month` (`YYYY-MM`), and `from`/`to` (`YYYY-MM-DD`, inclusive). An invalid filter returns `400`.

| Route | Returns |
|---|---|
| `GET /summary` | `income`, `expenses`, `balance`, `savingsRate` (% of income kept), `transactionCount`, the applied `filters`, `categoryBreakdown` and `monthlyTrends` |
| `GET /summary/categories` | Totals per category and type, largest first. `share` is the category's % of all income or all expenses |
| `GET /summary/trends` | Per month, in date order: income, expenses, balance, savings rate, count, and `expenseChangePercent` compared with the previous month |

Amounts are rounded to 2 decimals. The calculations are pure functions in `src/utils/analytics.js`. To try the endpoints, use the Postman collection described below.

## Postman collection

[`postman/FinEdge.postman_collection.json`](postman/FinEdge.postman_collection.json) covers every endpoint, and each request has test assertions. Run the folders in order: Health, Users, Transactions, Analytics & Reporting, Cleanup. Requests pass IDs to each other through collection variables, and Cleanup deletes the transactions that the run created.

The Analytics tests assert exact totals. Run the collection against an empty data directory, or the numbers will include your existing records.

**Postman app:** Import the file. Set the `baseUrl` collection variable if your server does not run on port 3000. Then run the collection.

**Postman CLI** (from `backend/`, with the server running):

```sh
postman collection run postman/FinEdge.postman_collection.json --env-var baseUrl=http://localhost:3000
```
