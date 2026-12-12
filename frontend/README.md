# FinEdge frontend

Responsive React application for the existing FinEdge Express backend. A feature-based source layout separates authentication, pages, API access, formatting, and reusable components. The application uses React Router, TanStack Query, Lucide icons and Recharts.

## Local setup

Start the backend from `backend/` with a strong `JWT_SECRET` configured in `.env`:

```sh
cd backend
npm ci
npm run dev
```

In another terminal:

```sh
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The Vite development server proxies `/api/*` to `http://localhost:3000/*` (stripping `/api`). For deployment set `VITE_API_BASE_URL`, and configure the server to serve SPA history fallbacks. If deployed on separate origins, the backend must permit CORS and the Authorization header; a same-origin reverse proxy is preferable.

## API mapping

| Frontend | API |
| --- | --- |
| Registration, login and profile | `POST /users`, `POST /users/login`, `GET /users/me` |
| Transaction CRUD and filters | `GET/POST /transactions`, `PATCH/DELETE /transactions/:id` |
| Dashboard | `GET /summary`, `GET /summary?month=YYYY-MM`, `GET /transactions` |
| Budgets | `GET/POST /budgets`, `PUT /budgets/:month`, `GET /summary` |
| Analytics | `GET /summary`, `GET /summary/categories`, `GET /summary/trends` |
| User preferences | `PATCH /users/me/preferences` |

All finance APIs use the bearer token for authorization. Cached data is cleared on sign-out or account switch. Sessions are stored in sessionStorage (tab-scoped); for production applications HttpOnly cookie-backed sessions with CSRF protection would be stronger.

The currency preference is presentation metadata and **never performs FX conversion**. Monthly budgets are expense ceilings; full-month progress comes from backend reporting. The frontend never supplies `userId`.

## Commands

`npm run dev`: development server. `npm run build`: production bundle. `npm test`: Vitest tests.

Note: CI/build and tests should run with dependencies installed. Do not commit secret .env files or production financial records.
