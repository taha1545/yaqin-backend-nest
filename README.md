# Yaqin Backend

[![NestJS](https://img.shields.io/badge/NestJS-11-e0234e)](https://nestjs.com)
[![Node.js](https://img.shields.io/badge/Node.js-20-43853d)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6)](https://www.typescriptlang.org)
[![Prisma](https://img.shields.io/badge/Prisma-7-2d3748)](https://www.prisma.io)

> Yaqin is a structured, modular **NestJS educational backend** built around students, parents, teachers, members (content creators), and administrators.

The backend powers an Algerian-oriented educational platform: it manages users and student accounts, organizes curriculum content (grades → modules → units → lessons), runs quiz challenges with automatic grading and XP, exposes dashboards for parents and students, and provides AI-powered features (lesson question generation and student performance reports) .

It is designed as a serious production backend: strong authentication (JWT + Google OAuth + OTP), role-based authorization, PostgreSQL/Prisma persistence, object storage (S3) with signed URLs, transactional email (Resend), centralized exception handling, standardized API responses, rate limiting, validation, logging, and a modular architecture built for future expansion.

---

## Technology Stack

| Technology | Why it is used |
| --- | --- |
| **NestJS 11** | Structured, modular backend framework (controllers, services, guards, interceptors, filters, pipes). |
| **PostgreSQL 16** | Primary relational database (provided via `docker-compose`). |
| **Prisma 7** | Type-safe ORM; schema-first models, migrations, and a generated client (`generated/prisma`). |
| **JWT ** | Stateless access-token authentication; signed refresh tokens. |
| **Google OAuth ** | "Sign in with Google" for parent accounts. |
| **Resend** | Transactional email provider (OTP delivery). |
| **AWS S3 SDK ** | Object storage for profile images, lesson resources, and badges; signed URLs for read access. |
| **OpenRouter** | AI provider gateway for question generation and student report generation. |
| **Socket.IO ** | Real-time connection layer for students. |
| **Redis** | Provisioned in `docker-compose` and configured, but **not yet used by application code**. |
| **Winston + Morgan** | Structured application logging and HTTP request logging. |
| **helmet / compression** | Security headers, response compression, cookie parsing. |

---

### Request Flow

1. **Middleware** hardens and prepares requests (security headers, compression, cookies, request logging).
2. **Global guards** enforce throttling, JWT authentication, and role authorization (unless the route is `@Public`).
3. The **global `ValidationPipe`** validates and transforms the DTO before it reaches the controller.
4. The **controller** delegates to a **service**, which implements business logic and talks to the database (usually through a thin **repo** layer) and external services.
5. Every response is wrapped by the **`TransformInterceptor`** into a consistent envelope.
6. Every thrown error is converted by the **`HttpExceptionFilter`** into a consistent error envelope.

---

## Authentication

All routes live under the global prefix **`/api/v1`**.

### JWT (Access + Refresh)

The backend issues a **token pair** on every successful registration, login, and Google sign-in:

| Token | Where it is used | Lifetime (default) |
| --- | --- | --- |
| **Access token** | Returned in the response body; sent by clients as `Authorization: Bearer <token>` | `1d` (`JWT_ACCESS_EXPIRES_IN`) |
| **Refresh token** | Stored in an **`httpOnly`** cookie named `refresh_token` | `60d` (`JWT_REFRESH_EXPIRES_IN`) |

Both tokens are JWTs signed with different secrets (`JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`) and carry a `type` claim (`access` / `refresh`) plus `sub`, `email`, and `role`. Verification rejects tokens whose `type` does not match the expected usage.

- **Enforcement:** the global `JwtAuthGuard` runs on every route except those marked `@Public`. It extracts the Bearer token, verifies it, and attaches `request.user = { id, email, role }`.
- **Refresh flow:** `POST /auth/refresh` reads the `refresh_token` cookie, verifies it, loads the user, and returns a fresh access token.
- **Logout:** `POST /auth/logout` (authenticated) clears the refresh-token cookie.
- **Cookie behavior:** the refresh cookie is `httpOnly`, optional `secure` / `sameSite` / `domain` (from `COOKIE_SECURE`, `COOKIE_SAME_SITE`, `COOKIE_DOMAIN`), with a `maxAge` matching the refresh-token lifetime.

### Google OAuth

```text
Client
  ↓  redirect
GET /api/v1/auth/google        (passport GoogleStrategy)
  ↓
Google OAuth consent
  ↓  redirect with profile
GET /api/v1/auth/google/callback
  ↓
Backend finds user by email
  ↓
  • existing user without googleId → attach googleId
  • existing user with googleId    → authenticate
  • no user                        → create new PARENT account
  ↓
Sign access + refresh tokens, set refresh cookie
  ↓
Application
```

- The strategy requests the `email` and `profile` scopes.
- If Google returns no email, the strategy fails the flow with an error.
- Successful callbacks return `{ user, accessToken }` and set the refresh cookie.

### OTP & Password Reset

The OTP system is used for the **forgot-password** flow (an `EMAIL_VERIFICATION` OTP type also exists in the schema/enum but is not currently exposed by an endpoint).

- **Generation:** `POST /auth/forgot-password` with an email triggers a 6-digit code, hashed with **bcrypt (cost 10)** and stored in the `Otp` table with a **15-minute expiry** (single-use). The plain code is emailed through **Resend**.
- **Verification:** `POST /auth/reset-password` accepts `email`, `code`, and `newPassword`. The backend looks up the latest **unused, non-expired** OTP for that user/type, bcrypt-compares the submitted code, marks it used, and updates the password (bcrypt-hashed).
- **Invalid/expired codes** return `400 Bad Request` with `"Invalid or expired code."`
- **Rate limiting:** `forgot-password` is limited to 3 requests/min and `reset-password` / `login` to 5 requests/min.

---

## Authorization

Authorization is role-based, layered on top of JWT authentication.

### Roles

```text
ADMIN   → full administrative control (users, content, badges, AI, reports)
PARENT  → creates and manages students, parent dashboard, AI reports
TEACHER → manages their own profile and assigned modules
MEMBER  → educational content authoring (lessons, units, skills, questions, resources, AI questions)
```

**Students are not a `UserRole`.** They authenticate through a **student code** instead (see [Student access](#student-access)).

### How access is enforced

| Layer | Mechanism |
| --- | --- |
| **JWT authentication** | Global `JwtAuthGuard` (skipped on `@Public` routes). |
| **Role authorization** | Global `RolesGuard` reads `@Roles(...)` metadata from the handler/class. |
| **Rate limiting** | Global `ThrottlerGuard` (100 req/min default; stricter on auth routes). |
| **Student authentication** | `StudentAuthGuard` on selected routes; requires the `x-student-code` header and loads the student from the database. |
| **Ownership checks** | Service-level checks, e.g. users may only update their own profile, parents only delete their own students. |

### Decorators

```text
@Public
Marks an endpoint as publicly accessible and bypasses the global JWT guard.

@Roles(...)
Restricts an endpoint to specific application roles (ADMIN, PARENT, TEACHER, MEMBER).

@CurrentUser
Injects the authenticated user ({ id, email, role } or a single property) into the handler.

@CurrentStudent
Injects the authenticated student ({ code, fullName, gradeCode } or a single property) into the handler.

@ApiMessage(...)
Customizes the `message` field of the success response envelope.
```

### Student access

Students authenticate with a **student code** (`x-student-code` header) rather than a JWT:

- `POST /students/login` validates a code (and optionally records the device name).
- `StudentAuthGuard` (used by student-scoped routes such as `/students/me`, comments, attempts, and dashboards) resolves the header to a real student record.
- Codes are human-readable identifiers generated as `NAME-RANDOM-DATE` (see [Students](#students)).

### Pagination

List endpoints accept `page`, `limit` (max 100), `sortBy`, and `order` (asc/desc), with sensible whitelisted sort fields per resource. Paginated responses include a `meta` object:

```json
{ "page": 1, "limit": 20, "total": 157, "totalPages": 8 }
```

---

## API Response Format

### Success

```json
{
  "success": true,
  "message": "Lesson created successfully.",
  "data": { }
}
```

### Paginated success

```json
{
  "success": true,
  "data": [ ],
  "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 }
}
```

### Error

```json
{
  "success": false,
  "statusCode": 404,
  "message": "Lesson not found."
}
```

### Validation error (400)

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation error",
  "details": {
    "email": "must be a valid email",
    "password": "must be at least 8 characters"
  }
}
```

HTTP status codes follow the actual operation: `200`/`201` on success, `400` for validation/bad input, `401` for missing/invalid credentials, `403` for role/ownership violations, `404` for missing resources, `409` for conflicts (e.g. duplicate email), `500` for unhandled errors.

---

## Logging

Logging is handled by a global **Winston** logger (`LoggerService`) plus **Morgan** for HTTP access logs.

- **Application logs** use `LoggerService` with `service` metadata:
  - Development: colorized console output **and** daily rotating files.
  - Production: JSON lines written to daily rotating files only.
  - Files: `logs/app-YYYY-MM-DD.log`, kept for **14 days**, zipped when rotated.
- **HTTP request logs** are produced by `morgan` (`combined` format in production, `dev` in development).
- **Error logging:** the global exception filter logs every unhandled exception with its stack trace; services (mail, storage, AI) log failures with stack traces.
- Security: credentials and secrets are never logged (only entity IDs and sanitized messages).

## AI Architecture

AI features are kept **behind the backend** — provider credentials (`OPENROUTER_API_KEY`) never reach clients. All AI calls go through a single `OpenRouterService` that talks to the OpenRouter chat-completions API and requests JSON output.

```text
Client
  ↓
NestJS AI endpoint  (POST /api/v1/ai/question · POST /api/v1/ai/report/:studentCode)
  ↓
AI service          (QuestionService / ReportService)
  ↓
Context preparation (lesson + skills + grade, or student activity + stats)
  ↓
Prompt template     (Arabic, Algerian curriculum, strict JSON schema)
  ↓
OpenRouter          (model configured via OPENROUTER_MODEL)
  ↓
Structured result   (parsed JSON, validated at runtime)
  ↓
API response
```

### Question generation

`POST /api/v1/ai/question` (`MEMBER`, `ADMIN`)

Loads the full lesson context — content, difficulty, unit, module, grade, and linked skills — and asks the model to produce `count` (1–20) questions of the types `SINGLE_CHOICE`, `TRUE_FALSE`, or `SHORT_ANSWER`, following strict rules (4 options for single choice, no "all of the above", Arabic, no Markdown, valid JSON). Returns the parsed `{ questions: [...] }` payload for review; questions are **not** auto-inserted into the database.

### Student reports

`POST /api/v1/ai/report/:studentCode` (`ADMIN`, `PARENT`)

Builds a context from the student's recent progress — attempted/completed lessons, accuracy, per-skill statistics, and the previous report — and asks the model for an Arabic report (`summary`, `strengths`, `weaknesses`, `progress`, `recommendations`). Reports are cached:

- A fresh report is only generated if the latest one is **older than one week**; otherwise the cached report is returned (`cached: true`).
- Activity is incremental — only progress created after the previous report's `coveredUntil` is included.

`GET /api/v1/ai/report/:studentCode` (public) lists a student's report history.

---

## Running the Project

Requirements: **Node.js 20+** (modern LTS), a package manager, PostgreSQL 16, and Redis (both provided by Docker Compose).

```bash
# 1. Clone and install
git clone <repository-url>
cd yaqin-backend
npm install

# 2. Configure environment
cp .env.exmple .env        # note: the example file is named .env.exmple in the repo

# 3. Start PostgreSQL + Redis
docker compose up -d

# 4. Generate the Prisma client and apply migrations
npm run prisma:generate
npx prisma migrate dev

# 5. (Optional) Seed the database — requires SEED_ADMIN_EMAIL / SEED_ADMIN_NAME / SEED_ADMIN_PASSWORD
npm run db:seed

# 6. Run
npm run start:dev
```
