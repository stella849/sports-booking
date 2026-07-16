# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Single-page web app for a local ("동네") sports center booking system — a course homework prototype. Built with Vite (no framework — vanilla JS). Three files carry the entire app:

- `index.html` — full UI markup, layout, and styling. Loads Tailwind CSS and Supabase JS v2 via CDN `<script>` tags; loads `app.js` as a module script (Vite entry point).
- `app.js` — all client-side logic: auth, lesson rendering, booking/cancellation, profile editing, account deletion, Google Maps section, scroll animations.
- `supabase_schema.sql` — the entire backend: table definitions, trigger, and RLS policies. Run manually in the Supabase Dashboard SQL Editor; there is no migration tooling.

There is no backend server code — Supabase (Postgres + Auth) is the only backend, accessed directly from the browser with the anon key. Google Maps JavaScript API renders the location section.

## Running / testing

- `npm run dev` — Vite dev server. `npm run build` — production build to `dist/`. `npm run preview` — serve the build.
- No lint or test command — intentional. To verify a change, drive the actual page in a browser (sign up, sign in, book/cancel a lesson, edit profile, delete account).
- Opening `index.html` directly from the filesystem no longer works — `app.js` reads `import.meta.env`, so it must go through Vite.
- **Env vars**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GOOGLE_MAPS_API_KEY` live in `.env.local` (gitignored; template in `.env.example`) and are registered on Vercel production (`vercel env ls`). These are client-side keys — they end up visible in the served bundle by design; the Maps key must be protected by HTTP-referrer + API restrictions in Google Cloud Console, and Supabase by RLS.
- Deployed to Vercel (project `sports-booking`, see `.vercel/project.json`); `vercel.json` pins the Vite build (`npm run build` → `dist`). Push to `master` auto-deploys.

## Architecture

**State**: a single global `currentUser` in `app.js` holds the authenticated Supabase user (or `null`). All UI branches on this.

**UI mode switching** is handled by two functions that toggle Tailwind `hidden` classes and repopulate content — there's no framework or virtual DOM:
- `setLoggedInUI(user)` / `setLoggedOutUI()` — toggle nav/auth-card visibility, trigger data refresh.
- `switchAuthMode(mode)` — toggles the signup/signin tab UI within the auth card.

**Data refresh functions** (call these after any mutation instead of assuming local state is correct):
- `fetchLessons()` → `renderLessons()`
- `fetchMyBookings()` → `renderMyBookings()`
- `fetchUserProfile(userId)` — also self-heals: if a user has no `profiles` row (e.g. re-login after account deletion), it inserts a fresh one with 10 passes and alerts the user.

**Booking / cancellation are multi-step, not transactional.** Since this is anon-key-only client code with no RPC/stored procedure, `bookLesson()` and `cancelBooking()` each do a sequence of separate Supabase calls: re-check current `remaining_passes`/`capacity`, insert/delete the `bookings` row, then update `profiles.remaining_passes` and `lessons.current_enrolled` in parallel via `Promise.all`. When touching this logic, preserve the "re-fetch latest value immediately before mutating" pattern — it's the only race-condition mitigation in place — and keep the three post-mutation refreshes (`fetchLessons`, `fetchUserProfile`, `fetchMyBookings`) together so the UI doesn't drift from the DB.

**Account deletion is simulated**, not a real Supabase Auth user deletion: the anon key can't call the admin API, so `handleDeleteAccount()` only returns lesson capacity, deletes the `profiles` row (which cascades to `bookings` via FK), and signs out. The `auth.users` record itself survives — this is why `fetchUserProfile` needs the self-healing insert described above for users who log back in.

**Schema/RLS** (`supabase_schema.sql`) is idempotent and re-runnable: uses `create table if not exists`, `drop policy if exists` + `create policy`, and guarded seed-data inserts. `profiles` rows are normally auto-created by the `handle_new_user()` trigger on `auth.users` insert, pulling `full_name`/`phone` out of `raw_user_meta_data` (set via `signUp()`'s `options.data`). If you change what data signup collects, update both the trigger function and `handleSignUp()` in `app.js` together. When changing schema, keep the RLS policy style (owner-only access via `auth.uid() = id`/`user_id`, public read on `lessons`).

## Conventions

- UI text is Korean; preserve existing Korean copy and tone when editing labels or messages.
- DOM access is id-based (`document.getElementById`); there's no component system, so keep new UI wiring consistent with that style rather than introducing one.
- Keep the app framework-free (vanilla JS + Tailwind/Supabase via CDN). Vite is present only as a build tool for env-var injection — don't add UI frameworks or more dependencies unless the user asks.
