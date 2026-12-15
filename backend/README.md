# Job Trackr — Backend

The REST API behind [Job Trackr](https://www.jobtrackrproject.work): authentication (Google OAuth + passwordless email OTP), job application tracking, and CV management with PDF storage.

Built with **Node.js, Express 4 and TypeScript** (ESM), backed by **PostgreSQL on Neon**, **Resend** for email and **Vercel Blob** for file storage.

---

## Table of contents

- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [How a request flows through the app](#how-a-request-flows-through-the-app)
- [Authentication](#authentication)
- [API reference](#api-reference)
- [Business rules](#business-rules)
- [Running locally](#running-locally)
- [Deployment and CI](#deployment-and-ci)
- [Security notes](#security-notes)

---

## Tech stack

| Concern             | Choice                                                                     |
| ------------------- | -------------------------------------------------------------------------- |
| Runtime / framework | Node.js, Express 4, TypeScript 5 (`NodeNext` modules)                      |
| Database            | PostgreSQL (Neon) via `pg` connection pool, raw parameterised SQL          |
| Auth                | Passport.js (`passport-google-oauth20`), JSON Web Tokens, HTTP-only cookie |
| Email               | Resend                                                                     |
| File storage        | Vercel Blob (public store)                                                 |
| Uploads             | Multer (in-memory, 3 MB limit, PDF only)                                   |
| Tooling             | `tsx` for dev, ESLint 9 + `simple-import-sort`, GitHub Actions             |

---

## Project structure

```
backend/src
├── app.ts                  Express app: CORS, JSON, cookies, Passport, routes
├── server.ts               Starts the HTTP listener (local / long-running hosts)
├── config/
│   ├── db.ts               pg Pool (SSL in production) + withTransaction / per-user lock helpers
│   └── passport.ts         Google OAuth strategy + find-or-create user
├── middleware/
│   └── authMiddleware.ts   isAuthenticated: cookie → JWT → user row → req.user
├── routes/                 HTTP layer only: parse input, call services, shape responses
│   ├── index.ts            Mounts "/" and "/api"
│   ├── api.routes.ts       Mounts /auth, /applications, /cvs
│   ├── auth.routes.ts
│   ├── application.routes.ts
│   ├── cv.routes.ts
│   └── home.routes.ts      "/" and "/health"
├── services/               Business logic and all data access for a resource
│   ├── application.service.ts
│   └── cv.service.ts
├── types/                  Domain types and payload interfaces
│   ├── application.types.ts
│   ├── cv.types.ts
│   └── user.types.ts
└── utils/                  Small, mostly pure helpers
    ├── email.ts            Sends the OTP email through Resend
    ├── jwt.ts              Session token (24h) and OAuth exchange token (60s)
    ├── otp.ts              6-digit code, OTP limits, constant-time compare
    ├── parseBoolean.ts     "true" / true -> boolean (multipart vs JSON bodies)
    ├── parseId.ts          Strict positive-integer route-param parsing
    ├── pdf.ts              %PDF- check, file-name sanitising, blob path builder
    ├── validateApplication.ts   Payload validation for create / update
    └── validateEmail.ts    Trims, lower-cases and validates emails
```

The layering is intentionally simple:

```
route  →  validation util  →  service  →  pg pool  →  PostgreSQL
```

Routes never build SQL for the resource modules; they validate, call a service function and translate the result into an HTTP status. Payload types are explicit (`CreateXPayload` and `UpdateXPayload` are separate interfaces) and mirror the frontend's types, with timestamps typed as `Date` here and `string` on the client.

---

## How a request flows through the app

`app.ts` registers middleware in this order:

1. **CORS** — only `FRONTEND_URL` (default `http://localhost:5173`) is allowed, with `credentials: true` so the auth cookie is accepted.
2. **`express.json()`** — JSON body parsing.
3. **`cookie-parser`** — exposes `req.cookies.token`.
4. **`passport.initialize()`** — Passport is used only for the Google handshake (`session: false`).
5. **Routes** — `/` (health) and `/api/*`.

Every route under `/api/applications` and `/api/cvs` is protected by `isAuthenticated`, which:

1. reads the `token` cookie,
2. verifies the JWT signature and expiry,
3. loads the user from the database (so a deleted user is locked out immediately, not when the token expires),
4. attaches `{ id, email, name }` to `req.user`.

All data queries are scoped with `WHERE user_id = $n`, so a user can only ever read or modify their own rows.

---

## Authentication

There are no passwords. Both flows end in the same place: a signed JWT (`{ id }`, 24 h) stored in an **HTTP-only cookie** named `token`. Sessions are therefore stateless — there is no server-side session store.

Cookie attributes: `httpOnly`, `secure` in production, `SameSite=None` in production (cross-site deployment) and `Lax` in development, 24 h `maxAge`.

### Google OAuth 2.0

```mermaid
sequenceDiagram
    participant B as Browser (SPA)
    participant API as Express API
    participant G as Google

    B->>API: GET /api/auth/google
    API-->>B: 302 to Google consent screen
    B->>G: Sign in and consent
    G-->>B: 302 to /api/auth/google/secrets
    B->>API: GET /api/auth/google/secrets
    API->>G: Exchange code, fetch profile
    API->>API: Find user by google_id OR email, else create
    API-->>B: 302 to FRONTEND_URL/auth/callback?code=TOKEN
    B->>API: GET /api/auth/exchange?code=TOKEN
    API-->>B: Set-Cookie token (HttpOnly) and { ok: true }
    B->>API: GET /api/auth/me
    API-->>B: { user }
```

The extra **exchange** step exists because browsers and Vercel can drop cookies that are set on a cross-site redirect. Instead of setting the cookie during the redirect, the backend redirects with a short-lived token, and the SPA swaps it for the real cookie in a direct API response.

The token in the redirect URL is **not** a session token: it is valid for 60 seconds, carries a `purpose` claim and is accepted only by `/api/auth/exchange`. Session tokens are rejected there, and the exchange token is rejected as a cookie.

If a Google account's email already exists (for example the user first signed in with an email code), the existing row is reused rather than duplicated.

### Email one-time password (OTP)

1. `POST /api/auth/email/send-code` — the email is trimmed, lower-cased and validated. A 6-digit code is generated with `crypto.randomInt` and stored with a **10-minute** expiry (one active code per email), then emailed through Resend. Requesting another code within **60 seconds** returns `429` with a `Retry-After` header. If the email fails to send, the slot is freed so the user can retry immediately.
2. `POST /api/auth/email/verify-code` — each guess consumes one of **5 attempts** in a single atomic `UPDATE` before the code is compared (in constant time), so parallel requests cannot get extra guesses. After 5 wrong guesses, or after expiry, the code is dead and a new one must be requested. On success the code is deleted, the user is found (case-insensitively) or created (display name defaults to the part of the email before `@`), `email_verified` is set, and the cookie is issued.

---

## API reference

All endpoints return JSON. Errors have the shape `{ "error": "message" }`. Endpoints marked 🔒 require the auth cookie.

### Health

| Method | Path      | Description                   |
| ------ | --------- | ----------------------------- |
| GET    | `/`       | Plain-text liveness message   |
| GET    | `/health` | `{ status: "ok", timestamp }` |

### Auth — `/api/auth`

| Method | Path                 | Body / query      | Description                                                   |
| ------ | -------------------- | ----------------- | ------------------------------------------------------------- |
| GET    | `/google`            | —                 | Starts the Google OAuth redirect                              |
| GET    | `/google/secrets`    | —                 | OAuth callback; redirects to the SPA with a short-lived token |
| GET    | `/exchange`          | `?code=TOKEN`     | Swaps the token for the auth cookie                           |
| POST   | `/email/send-code`   | `{ email }`       | Emails a 6-digit code (valid 10 min)                          |
| POST   | `/email/verify-code` | `{ email, code }` | Verifies the code and sets the cookie                         |
| GET    | `/me`                | —                 | Returns `{ user: { id, email, name } }`                       |
| POST   | `/logout`            | —                 | Clears the cookie                                             |

### Applications — `/api/applications`

| Method | Path   | Description                                                                             |
| ------ | ------ | --------------------------------------------------------------------------------------- |
| GET    | `/`    | All of the user's applications, newest `date_applied` first → `{ applications }`        |
| POST   | `/`    | Create. `201 { application }`. `400` on validation failure or when the limit is reached |
| PUT    | `/:id` | Partial update → `{ application }`. `404` if not found / not yours                      |
| DELETE | `/:id` | Delete → `{ message }`. `404` if not found / not yours                                  |
| GET    | `/events` | Every status change of the user's applications, oldest first → `{ events }`          |
| POST   | `/parse-description` | `{ description }` (50–15,000 characters) → `{ draft }`. Saves nothing. `400`, `429`, `502` |

A `429` from `/parse-description` carries `code`: `rate_limited` (the user has used up their five
requests for this minute) or `ai_busy` (the AI provider is at its own limit). The two need
different wording in the UI, so they are kept apart instead of merged into one error.

Each event is `{ id, application_id, user_id, from_status, to_status, event_type, inferred, created_at }`.
`from_status` is `null` for the event written when an application is created. `event_type` is
`created`, `status_changed` or `deleted`. Events are written in the same transaction as the change that
caused them, only when the status really changes.

**History survives deletion.** `application_events.application_id` has no foreign key, and the event
stores only the id, statuses and timestamps — never the company, title, notes or links. Deleting an
application therefore removes its personal data but keeps its anonymous outcome, which is what the
stats tab counts. Deleting the *user* still cascades and removes the events.

The table is managed by hand, like the rest of the schema, and the change is applied directly in the
Neon SQL editor — there are no migration files in this repo. Its live shape is: `event_type` defaults
to `status_changed`, `inferred` marks the rows written by the backfill, and `application_id` has no
foreign key so the history outlives the application. The backfill gives every live application one
`inferred` event at its `updated_at` for the status it currently has, and only when that status is not
already in its history.

Create body:

```json
{
  "company_name": "Acme",
  "job_title": "Junior Frontend Developer",
  "status": "Applied",
  "date_applied": "2026-11-10",
  "job_link": "https://…",
  "linkedin_link": null,
  "notes": "Referred by …",
  "follow_up_date": "2026-11-17",
  "cv_id": 3
}
```

`company_name`, `job_title`, `status` and `date_applied` are required; everything else is optional.

### CVs — `/api/cvs`

Rows carry a `kind` (`resume`, `cover_letter`, `reference`). All three share one
limit and one list endpoint; only resumes can be linked from an application.

| Method | Path        | Description                                                                                                       |
| ------ | ----------- | ----------------------------------------------------------------------------------------------------------------- |
| GET    | `/`         | The user's documents, grouped by kind, default first → `{ cvs }`                                                   |
| POST   | `/`         | `multipart/form-data`: `file` (PDF), `kind`, `name`, optional `version_label`, `notes`, `is_default`. `201 { cv }` |
| PUT    | `/:id`      | Update metadata only (`name`, `version_label`, `notes`, `is_default`); the kind is fixed at upload                  |
| PUT    | `/:id/file` | Replace the stored PDF in place (keeps the row, its kind, its default and every `applications.cv_id`)               |
| DELETE | `/:id`      | Deletes the row **and** the blob in storage                                                                        |

---

## Business rules

**Applications**

- Status is one of: `Applied`, `Interview`, `Technical Test`, `Offer`, `Accepted`, `Rejected`, `Ghosted`, `Withdrawn`.
- Maximum **20** applications per user (`MAX_APPLICATIONS`), enforced inside a transaction under a per-user lock so parallel requests cannot exceed it.
- Notes are capped at **500** characters.
- `cv_id` is optional and links the resume that was sent. It must be one of the user's own **resumes** (otherwise `400 CV not found`); cover letters and reference letters are never accepted, and `null` unlinks it. Deleting a document keeps its applications and sets their `cv_id` to `null` (`ON DELETE SET NULL`).
- `follow_up_date` must be a real calendar date in `YYYY-MM-DD` form (so `2026-02-30` is rejected).
- Updates distinguish _omitted_ from _explicitly null_: required columns use `COALESCE`, while nullable ones (`job_link`, `linkedin_link`, `notes`, `follow_up_date`) use a presence flag, so a client can clear a value by sending `null` without wiping fields it did not mention.

**CVs**

- Maximum **5** documents per user (`MAX_CVS`), one shared pool across all kinds, enforced the same atomic way.
- `kind` is `resume`, `cover_letter` or `reference` and is fixed at upload. Only resumes may be linked from an application (`cv_id`); a cover letter or reference id is rejected with `400 CV not found`.
- PDF only, **3 MB** maximum. The file's `%PDF-` header is checked, not just the mimetype. Rejected uploads return a `400` with a clear message.
- Held in memory and uploaded to Vercel Blob at `cvs/<random uuid>/<sanitised-name>.pdf`, so the URL is unguessable and exposes neither the user id nor the raw file name. If the database then rejects the document, the uploaded file is deleted.
- At most one default per kind; marking one as default clears the flag on the others **of the same kind**. Reference letters are never default.
- Updating a document first confirms it belongs to the user; only then are other documents of that kind un-defaulted.
- `PUT /:id/file` uploads the new PDF first, swaps `file_url` on the row, then deletes the replaced blob. A failed blob cleanup does not fail the request; a failed row update deletes the newly uploaded file.
- Deleting a document removes the database row first, then the stored file.

---

| Script          | What it does                                |
| --------------- | ------------------------------------------- |
| `npm run dev`   | Runs `src/server.ts` with hot reload        |
| `npm run build` | Type-checks and compiles to `dist/`         |
| `npm start`     | Runs the compiled server (`dist/server.js`) |

## Deployment and CI

- `GROQ_API_KEY` is needed for `/parse-description` (free key from console.groq.com). `GROQ_MODEL` optionally overrides the default `openai/gpt-oss-20b`.
- Deployed as its own Vercel project; the frontend proxies `/api/*` to it with a Vercel rewrite.
- **CI** (`.github/workflows/ci.yml`) installs and builds both frontend and backend on every push and pull request to `master`.
- **Security audit** (`.github/workflows/security-audit.yml`) runs `npm audit --audit-level=high` for both projects when dependencies change and every Monday at 08:00 UTC.

---

## Security notes

- No passwords are stored or handled.
- Auth cookie is `HttpOnly`, `Secure` in production and scoped with `SameSite`.
- CORS is restricted to a single configured origin.
- Every SQL statement is parameterised, and every resource query is scoped by `user_id`.
- Uploads are restricted by type (mimetype and file header) and size before they reach storage, and stored under unguessable paths.
- The email code is limited to 5 guesses and one email per minute per address; the OAuth redirect token lives 60 seconds and cannot be used as a session.
- CV files are currently stored in a **public** Vercel Blob store, so anyone who has a file's URL can open it. Moving to a private store with an authenticated download route is a planned improvement.
- Dependencies are audited automatically.

---

## Author

Konstantinos Platias
