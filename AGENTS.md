# AGENTS.md

Fullstack job-application tracker: React SPA (`frontend/`) + Express API (`backend/`), deployed separately on Vercel.

## Layout and commands

There is **no root `package.json` or workspace**. `frontend/` and `backend/` are independent npm projects; run every command from the relevant subdirectory.

| Task | Backend (`backend/`) | Frontend (`frontend/`) |
| --- | --- | --- |
| Install | `npm ci` | `npm ci` |
| Dev server | `npm run dev` (`tsx watch`, port 3000) | `npm run dev` (Vite, port 5173) |
| Lint | `npm run lint` | `npm run lint` |
| Tests | `npm test` | `npm test` |
| Single test | `npx vitest run src/path/file.test.ts` | `npx vitest run src/path/file.test.ts` |
| Build | `npm run build` (tsc → `dist/`) | `npm run build` (`tsc -b && vite build`) |
| Typecheck | `npm run typecheck` | no script; use `npx tsc -b` |

CI (`.github/workflows/ci.yml`, Node 24, branch `master`) runs **lint → test → build** for each project. Match that order before pushing. CI does not run coverage or backend `typecheck` separately (the build covers it).

## Backend

- ESM with `module: NodeNext`: **relative imports must end in `.js`** in TypeScript source (`./config/db.js`), not `.ts` or extensionless.
- Layering is strict: `route → validation util → service → pg pool`. Routes parse input and shape HTTP responses; **all SQL belongs in `services/`**, parameterised and scoped by `user_id`.
- Auth is a 24h JWT in an HTTP-only `token` cookie (`isAuthenticated` reloads the user row on every request). Google OAuth redirects with a 60s exchange token that only `/api/auth/exchange` accepts; don't treat it as a session token.
- The Google callback path is hardcoded to `${BACKEND_URL}/api/auth/google/secrets`; it must stay in sync with the Google console config.
- `src/config/db.ts` throws at import time if `DATABASE_URL` is unset. `JWT_SECRET` is read lazily. Both `.env` files already exist locally and are gitignored — never commit them.
- **No migrations or schema files exist in the repo.** The PostgreSQL schema (Neon) is managed out of band; schema changes are manual, and tests never touch a real database.
- Tests mock `../config/db.js` and service modules and use `src/test/helpers.ts` (`TEST_USER`, `authCookie()`, `createTestApp()`); follow that pattern instead of spinning up a server or DB.
- Limits enforced transactionally with per-user advisory locks: 20 applications, 2 CVs.

## Frontend

- React 19 + Vite + MUI 7. `@/` aliases `src/` (via `vite-tsconfig-paths`).
- Redux Toolkit holds **auth only**; server data lives in `useApplications` / `useCVs` local state. Theme and cookie consent use context/`localStorage`.
- Each component keeps its styles in a sibling `*.styles.ts`. Use MUI palette tokens, not hardcoded colours (dark mode depends on it).
- All user-facing strings go through i18next: add every key to **both** `src/locales/en/translation.json` and `src/locales/el/translation.json`.
- Tests run under `TZ=Europe/Athens` (set in `vite.config.ts`) because date/follow-up logic is DST-sensitive; don't remove it. `react-i18next` is mocked to return translation keys, and `src/test/factories.ts` provides `makeApplication` / `makeCV`.
- No `typecheck` script: `tsc -b` is part of `npm run build`.

## Cross-cutting

- Types and constants are **duplicated** between `backend/src/types` and `frontend/src/types` (e.g. `MAX_APPLICATIONS`, `APPLICATION_STATUSES`). Change both sides together. Backend timestamps are `Date`; frontend ones are `string`.
- `frontend/vercel.json` rewrites `/api/*` to a **hardcoded** backend URL and all other paths to `/index.html`. Changing the backend deployment requires editing that destination.
- Dev requires the backend's `FRONTEND_URL` to be `http://localhost:5173` for CORS/cookies; production uses `SameSite=None` cookies.
- Code owner: `@platias318` (`.github/CODEOWNERS`); PRs target `master`.
