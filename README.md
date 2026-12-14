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
  - `/profile` displays the authenticated user's name, email, role, verification status, and account creation date.

### Bonus Features Included
- **Email Verification (`POST /api/v1/auth/verify-email`, `POST /api/v1/auth/resend-verification`)**:
  - Registration generates a 6-digit OTP (10-minute expiry, SHA-256 hashed in `email_verification_tokens`), logs it to the NestJS server console (`[MOCK EMAIL] Verification OTP ...`), and redirects to `/verify-email` to enter the OTP.
  - Unverified accounts have limited access: `VerifiedEmailGuard` returns `403 Forbidden` on verified-only endpoints (`GET /api/v1/users` and admin management routes).
- **Password Reset Flow (`POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password`)**:
  - Generates a 1h single-use token (SHA-256 hashed in `password_reset_tokens`) and logs the reset link (`http://localhost:3000/reset-password?token=...`) to the NestJS server console without revealing account existence.
  - Resetting a password hashes the new password and revokes all active refresh tokens for that user.
- **Role-Based Access Control (RBAC) & Admin User Management**:
  - `USER` and `ADMIN` roles enforced by `RolesGuard` + `@Roles(UserRole.ADMIN)` on `/api/v1/users*` (`403 Forbidden` for regular users) and `/admin/users` on the frontend.
  - Admins can **activate/deactivate** accounts (`PATCH /api/v1/users/:id/status`), **reshare verification links** (`POST /api/v1/users/:id/resend-verification`), and **soft-delete** users (`DELETE /api/v1/users/:id`, using `deleted_at` and revoking all active sessions).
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

Demo seeded accounts (created automatically on Docker startup, pre-verified):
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
   # Update DB_PASSWORD and DATABASE_URL in backend/.env to match your PostgreSQL password
   npm install

   # PowerShell example to run TypeORM migrations & optional seed:
   $env:DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/auth_db"
   npm run migration:run
   npm run seed

   npm run start:dev
   ```
   *(Alternatively, set `RUN_MIGRATIONS=true` in `backend/.env` or execute `backend/sql/schema.sql` directly in PostgreSQL / TablePlus.)*

3. **Frontend setup:**
   ```bash
   cd frontend
   cp .env.example .env.local
   npm install
   npm run dev
   ```

4. **Mocked Email OTP & Reset Links:**
   - After registering (redirected to `/verify-email`) or submitting `/forgot-password`, check the **backend terminal output** (`[MOCK EMAIL] ...`) for the 6-digit verification OTP or password reset link.

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | Backend HTTP port | `4000` |
| `FRONTEND_URL` | Allowed CORS origin & base URL for mocked email links | `http://localhost:3000` |
| `DATABASE_URL` | PostgreSQL connection URL (optional if `DB_*` vars are set) | `postgresql://postgres:postgres@localhost:5432/auth_db` |
| `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_NAME` | Individual PostgreSQL settings | `localhost`, `5432`, `postgres`, `postgres`, `auth_db` |
| `RUN_MIGRATIONS` | Automatically run pending TypeORM migrations on app boot | `false` (`true` in Docker) |
| `JWT_ACCESS_SECRET` | Signing secret for 15m access JWTs | *(required in prod)* |
| `JWT_REFRESH_SECRET` | Signing secret for 7d refresh JWTs | *(required in prod)* |
| `JWT_ACCESS_EXPIRES_IN` | Access token lifetime | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token lifetime | `7d` |
| `COOKIE_SECURE` | Set `true` over HTTPS in production | `false` |
| `LOGIN_RATE_LIMIT_MAX_ATTEMPTS` | Failed login threshold before `429` | `5` |
| `LOGIN_RATE_LIMIT_WINDOW_MS` | Rate-limit window in milliseconds | `900000` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | Optional SMTP server settings for real email delivery | `smtp.gmail.com`, `587`, `false` |
| `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional SMTP auth credentials & sender address (falls back to console logs if unset) | *(empty)* |

### Frontend (`frontend/.env.local`)
| Variable | Description | Default |
| :--- | :--- | :--- |
| `API_PROXY_TARGET` | Backend URL used by Next.js rewrite proxy | `http://localhost:4000` |
| `NEXT_PUBLIC_API_BASE_URL` | API prefix used by browser fetch calls | `/api/v1` |

---

## Database Tables (`PostgreSQL` + `TypeORM`)
All tables include `created_at` and `updated_at` timestamps:
1. `users` — User accounts (`role`, `is_active`, `password_hash`, `email_verified_at`, `deleted_at`)
2. `refresh_tokens` — SHA-256 hashed refresh tokens with `expires_at` & `revoked_at`
3. `email_verification_tokens` — SHA-256 hashed 24h verification tokens (`used_at`)
4. `password_reset_tokens` — SHA-256 hashed 1h single-use reset tokens (`used_at`)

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
   - **Why:** App Router gives us `middleware.ts` for fast server-side route redirects and nested protected layouts. Proxying `/api/v1/*` keeps `httpOnly` cookies first-party across both local dev and Docker Compose.
   - **Trade-off:** Adds a lightweight proxy hop on frontend-originated API calls; backend remains directly accessible at `:4000` for Swagger/API clients.

2. **`httpOnly` Cookies + Zustand (No `localStorage` Tokens)**:
   - **Why:** Storing JWTs in `httpOnly` cookies protects tokens from XSS. Zustand only holds non-sensitive UI state (`user`, `isAuthenticated`, `isLoading`).
   - **Trade-off:** Requires `credentials: 'include'` and `SameSite=Lax`.

3. **Hashed Tokens in PostgreSQL with Rotation & Single-Use Enforcement**:
   - **Why:** Storing SHA-256 hashes of refresh, verification, and password-reset tokens prevents raw token leakage if the database is compromised while allowing instant revocation and single-use checks.
   - **Trade-off:** Refresh, logout, verification, and reset require a DB lookup rather than being purely stateless.

4. **Nest.js Layered Structure with TypeORM**:
   - **Why:** Separates HTTP (`controllers/`), business rules (`services/`), contracts (`domain/`), and persistence (`infrastructure/database/`). Services depend on repository interfaces so unit tests run fast in memory without requiring a live database.
   - **Trade-off:** Slightly more files than placing TypeORM calls directly in services, but keeps business logic clean and testable.

5. **In-Memory Login Rate Limiter & Mocked Email Logger**:
   - **Why:** Zero external infrastructure (no Redis or SMTP server required) for clean local setup.
   - **Trade-off:** In multi-instance production deployments, rate-limit buckets should move to Redis and mocked logs to a transactional email provider.
