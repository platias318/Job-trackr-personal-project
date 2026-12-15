# AGENTS.md

Fullstack job-application tracker: React SPA (`frontend/`) + Express API (`backend/`), deployed separately on Vercel.

## Layout and commands

There is **no root `package.json` or workspace**. `frontend/` and `backend/` are independent npm projects; run every command from the relevant subdirectory.

| Task        | Backend (`backend/`)                   | Frontend (`frontend/`)                   |
| ----------- | -------------------------------------- | ---------------------------------------- |
| Install     | `npm ci`                               | `npm ci`                                 |
| Dev server  | `npm run dev` (`tsx watch`, port 3000) | `npm run dev` (Vite, port 5173)          |
| Lint        | `npm run lint`                         | `npm run lint`                           |
| Tests       | `npm test`                             | `npm test`                               |
| Single test | `npx vitest run src/path/file.test.ts` | `npx vitest run src/path/file.test.ts`   |
| Build       | `npm run build` (tsc → `dist/`)        | `npm run build` (`tsc -b && vite build`) |
| Typecheck   | `npm run typecheck`                    | no script; use `npx tsc -b`              |

CI (`.github/workflows/ci.yml`, Node 24, branch `master`) runs **lint → test → build** for each project. Before finishing a change, run the same three in every project you touched. For backend changes, also run `npm run typecheck`: the build excludes tests (`tsconfig.build.json`), so CI never type-checks them.

A separate workflow (`security-audit.yml`) runs `npm audit --audit-level=high` when package files change, and weekly.

## Backend

- ESM with `module: NodeNext`: **relative imports must end in `.js`** in TypeScript source (`./config/db.js`), not `.ts` or extensionless.
- Layering: `route → validation util → service → pg pool`. Routes parse input and shape HTTP responses; **new SQL belongs in `services/`**, parameterised and scoped by `user_id`. Existing exceptions: `auth.routes.ts`, `authMiddleware.ts` and `passport.ts` query the pool directly. Don't copy that pattern, and don't refactor it unless asked.
- Auth is a 24h JWT in an HTTP-only `token` cookie (`isAuthenticated` reloads the user row on every request). Google OAuth redirects with a 60s exchange token that only `/api/auth/exchange` accepts; don't treat it as a session token.
- The Google callback path is hardcoded to `${BACKEND_URL}/api/auth/google/secrets`; it must stay in sync with the Google console config.
- `src/config/db.ts` throws at import time if `DATABASE_URL` is unset. `JWT_SECRET` is read lazily. `.env` files are gitignored; never commit them.
- Env vars: `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, `BACKEND_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `BLOB_READ_WRITE_TOKEN`, `GROQ_API_KEY`, `GROQ_MODEL` (optional), `NODE_ENV`, `PORT`.
- **No migrations or schema files exist in the repo.** The PostgreSQL schema (Neon) is managed by hand. If a change needs new or altered schema, give the SQL to the user and say it must be applied before deploying; don't run it yourself. Tests never touch a real database.
- `application_events` is the status history. Write events in the same transaction as the change, only when the status really changes. `application_id` deliberately has no foreign key so history survives deletion; never store company, title, notes or links in an event.
- Tests mock `../config/db.js` and service modules and use `src/test/helpers.ts` (`TEST_USER`, `authCookie()`, `createTestApp()`); follow that pattern instead of spinning up a server or DB.
- Limits enforced transactionally with per-user advisory locks: 20 applications, 5 documents (resumes, cover letters, reference letters — one shared pool, `is_default` per kind). Only `kind = 'resume'` rows may be linked from `applications.cv_id` or appear in CV stats.
- `POST /api/applications/parse-description` sends pasted job adverts to Groq (`jobExtraction.service.ts`). It saves nothing, is rate-limited per user in memory (per serverless instance, so not a hard guarantee), and treats the advert as untrusted data. Keep it that way. If what is sent, or to whom, changes, update the privacy text and the paste-box helper text in both locales.

## Frontend

- React 19 + Vite + MUI 7. `@/` aliases `src/` (via `vite-tsconfig-paths`).
- Redux Toolkit holds **auth only**; server data lives in hook-local state (`useApplications`, `useCVs`, `useApplicationEvents`, `useStatusLayout`).
- API calls go through `src/services/*.service.ts`, using the shared axios instance in `services/api.ts` (`withCredentials`). In dev it calls `VITE_API_URL` (default `http://localhost:3000`); in production it uses same-origin `/api`. Theme and cookie consent use context/`localStorage`.
- Component styles go in a sibling `*.styles.ts`. Use MUI palette tokens from `src/theme/theme.ts` rather than new hardcoded colours. The app defaults to dark mode; check both modes.
- All user-facing strings go through i18next: add every key to **both** `src/locales/en/translation.json` and `src/locales/el/translation.json`.
- Tests run under `TZ=Europe/Athens` (set in `vite.config.ts`) because date/follow-up logic is DST-sensitive; don't remove it. `react-i18next` is mocked to return translation keys, and `src/test/factories.ts` provides `makeApplication` / `makeCV`.
- No `typecheck` script: `tsc -b` is part of `npm run build`.

## Cross-cutting

- Types and constants are **duplicated** between `backend/src/types` and `frontend/src/types` (e.g. `MAX_APPLICATIONS`, `MAX_CVS`, `MAX_DESCRIPTION_LENGTH`, `APPLICATION_STATUSES`). Change both sides together. Backend timestamps are `Date`; frontend ones are `string`.
- Statuses are a fixed, code-owned pipeline. Users can only hide and reorder columns (stored in `users.status_layout`, normalised by `mergeStatusLayout` on both sides). Adding or renaming one touches both `types/application.types.ts` files (including the frontend's `STATUS_TRANSLATION_KEYS` and `STATUS_META`), both locales, and the stats logic; check whether existing rows or database constraints need SQL.
- `frontend/vercel.json` rewrites `/api/*` to a **hardcoded** backend URL and all other paths to `/index.html`. Changing the backend deployment requires editing that destination.
- Dev requires the backend's `FRONTEND_URL` to be `http://localhost:5173` for CORS/cookies; production uses `SameSite=None` cookies.
- Code owner: `@platias318` (`.github/CODEOWNERS`); PRs target `master`.
