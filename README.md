# Full-Stack User Authentication System

A clean, production-minded user authentication system built with **Next.js (App Router, TypeScript, Zustand)**, **Nest.js (TypeORM, Clean Layered Architecture)**, and **PostgreSQL**, packaged with **Docker Compose**.

---

## Features Implemented

### Core Authentication
- **User Registration (`POST /api/v1/auth/register`)**: Validates name, email, and password strength; enforces unique email (`409 Conflict`); hashes passwords with `bcryptjs` (12 salt rounds).
- **User Login (`POST /api/v1/auth/login`)**: Verifies credentials; issues short-lived **15m JWT access token** and **7d refresh token** stored as **`httpOnly` cookies**; stores SHA-256 hash of the refresh token in PostgreSQL (`refresh_tokens`).
- **Transparent Token Refresh (`POST /api/v1/auth/refresh`)**: Verifies JWT + non-revoked, unexpired DB record; rotates refresh tokens on every refresh. Frontend automatically retries `401` requests after refreshing.
- **Logout (`POST /api/v1/auth/logout`)**: Marks the refresh token as revoked (`revoked_at`) in PostgreSQL and clears `httpOnly` cookies.
- **Protected Routes & Profile Page**:
  - `middleware.ts` + `<AuthGuard>` protect `/dashboard`, `/profile`, and `/admin/users`.
  - `/profile` displays the authenticated user's name, email, role, and account creation date.

### Bonus Features Included
- **Role-Based Access Control (RBAC)**: `USER` and `ADMIN` roles enforced by `RolesGuard` + `@Roles(UserRole.ADMIN)` on `GET /api/v1/users` (`403 Forbidden` for regular users) and `/admin/users` on the frontend.
- **Login Rate Limiting**: Brute-force protection tracking failed login attempts per IP and IP+email (`429 Too Many Requests` after 5 failed attempts in 15 minutes).
- **Docker Compose**: Single-command startup for PostgreSQL, Nest.js API (auto-runs migrations & seeds demo accounts), and Next.js frontend.

---

## Quick Start (Under 10 Minutes)

### Option A: Docker Compose (Recommended)
1. Copy the root environment template:
   ```bash
   cp .env.example .env
   ```
2. Start all services:
   ```bash
   docker compose up --build
   ```
3. Open the apps:
   - **Frontend:** http://localhost:3000
   - **Backend API:** http://localhost:4000/api/v1
   - **Swagger Docs:** http://localhost:4000/api/docs

Demo seeded accounts (created automatically on Docker startup):
- **Admin:** `admin@example.com` / `Admin123!`
- **User:** `user@example.com` / `User123!`

---

### Option B: Run Locally Without Docker
Requires **Node.js 20+** and **PostgreSQL 14+**.

1. **Create PostgreSQL database:**
   ```sql
   CREATE DATABASE auth_db;
   ```
2. **Backend setup:**
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm run migration:run
   npm run seed   # optional: creates demo Admin & User accounts
   npm run start:dev
   ```
   *(Alternatively, you can apply `backend/sql/schema.sql` directly to PostgreSQL.)*

3. **Frontend setup:**
   ```bash
   cd frontend
   cp .env.example .env.local
   npm install
   npm run dev
   ```

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | Backend HTTP port | `4000` |
| `FRONTEND_URL` | Allowed CORS origin | `http://localhost:3000` |
| `DATABASE_URL` | PostgreSQL connection URL (optional if `DB_*` vars are set) | `postgresql://postgres:postgres@localhost:5432/auth_db` |
| `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME` | Individual PostgreSQL settings | `localhost`, `5432`, `postgres`, `postgres`, `auth_db` |
| `JWT_ACCESS_SECRET` | Signing secret for 15m access JWTs | *(required in prod)* |
| `JWT_REFRESH_SECRET` | Signing secret for 7d refresh JWTs | *(required in prod)* |
| `JWT_ACCESS_EXPIRES_IN` | Access token lifetime | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token lifetime | `7d` |
| `COOKIE_SECURE` | Set `true` over HTTPS in production | `false` |
| `LOGIN_RATE_LIMIT_MAX_ATTEMPTS` | Failed login threshold before `429` | `5` |
| `LOGIN_RATE_LIMIT_WINDOW_MS` | Rate-limit window in milliseconds | `900000` |

### Frontend (`frontend/.env.local`)
| Variable | Description | Default |
| :--- | :--- | :--- |
| `API_PROXY_TARGET` | Backend URL used by Next.js rewrite proxy | `http://localhost:4000` |
| `NEXT_PUBLIC_API_BASE_URL` | API prefix used by browser fetch calls | `/api/v1` |

---

## Tests & Linting

```bash
# Backend unit/integration tests, lint, and build
cd backend
npm test
npm run lint
npm run build

# Frontend lint and build
cd frontend
npm run lint
npm run build
```

---

## Architecture Decisions & Trade-offs

1. **Next.js App Router + Rewrite Proxy (`/api/v1/*`)**:
   - **Why:** App Router gives us `middleware.ts` for fast edge/server route redirects and nested protected layouts. Proxying `/api/v1/*` through Next.js keeps `httpOnly` cookies first-party across both local dev and Docker Compose.
   - **Trade-off:** Adds a lightweight proxy hop on frontend-originated API calls; backend remains directly accessible at `:4000` for Swagger/API clients.

2. **`httpOnly` Cookies + Zustand (No `localStorage` Tokens)**:
   - **Why:** Storing JWTs in `httpOnly` cookies protects tokens from XSS (`localStorage` is readable by any injected script). Zustand only holds non-sensitive UI state (`user`, `isAuthenticated`, `isLoading`).
   - **Trade-off:** Requires `credentials: 'include'` and `SameSite=Lax` (or CSRF tokens if cross-site POSTs are ever introduced).

3. **Hashed Refresh Tokens in PostgreSQL with Rotation**:
   - **Why:** Storing SHA-256 hashes of refresh tokens in `refresh_tokens` enables immediate revocation on logout and detects/blocks token reuse without exposing raw tokens if the DB is leaked.
   - **Trade-off:** Refresh & logout require a DB lookup, which is acceptable since refresh happens once every 15 minutes rather than on every API request.

4. **Nest.js Layered Structure with TypeORM**:
   - **Why:** Separates HTTP (`controllers/`), business rules (`services/`), contracts (`domain/`), and persistence (`infrastructure/database/`). Services depend on repository interfaces so unit tests run quickly in memory without needing a live database.
   - **Trade-off:** Slightly more files than putting TypeORM calls straight in services, but keeps business logic testable and isolated.

5. **In-Memory Login Rate Limiter**:
   - **Why:** Zero external dependencies (no Redis required) for a clean single-instance brute-force defense.
   - **Trade-off:** Counters are per-process; in multi-instance production deployments, this would be backed by Redis.
