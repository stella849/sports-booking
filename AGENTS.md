# AI Agent Guidance for Sports Booking Homework

## Project overview
- Static single-page app for a local sports center booking system.
- Uses plain `index.html` + `app.js` in the browser.
- Supabase is the backend for auth, profiles, lessons, and bookings.
- `supabase_schema.sql` defines the database tables, RLS policies, triggers, and seed data.

## Key files
- `index.html`
  - The full UI markup and layout.
  - Includes Tailwind CSS via CDN and Supabase JS via CDN.
- `app.js`
  - Main client-side application logic.
  - Handles authentication, lesson rendering, booking/cancellation, profile updates, and account deletion.
- `supabase_schema.sql`
  - Database schema and policy definitions for Supabase.
  - Includes `profiles`, `lessons`, and `bookings` tables and access rules.

## What agents should know
- There is no backend server code in this repo; all logic runs in the browser.
- Vite is the build tool (`npm run dev` / `npm run build`); env vars (`VITE_*`) come from `.env.local` — see `.env.example`.
- `app.js` uses Supabase JS v2 with `window.supabase.createClient(...)`.
- Authentication flow relies on:
  - `supabaseClient.auth.signUp(...)`
  - `supabaseClient.auth.signInWithPassword(...)`
  - `supabaseClient.auth.signOut()`
  - `supabaseClient.auth.getSession()`
  - `supabaseClient.auth.onAuthStateChange(...)`
- The app stores the currently authenticated user in the global `currentUser` variable.
- UI text is primarily Korean; preserve existing Korean text when changing labels or copy.

## Supabase-specific behavior
- `profiles` rows are created automatically by a Supabase trigger when auth users are created.
- `supabase_schema.sql` enables RLS and grants minimal permissions for:
  - public read access to `lessons`
  - authenticated user access to their own `profiles` and `bookings`
  - lesson enrollment updates for authenticated users
- Booking actions do multiple Supabase operations in sequence:
  - create `bookings` row
  - decrement `profiles.remaining_passes`
  - increment/decrement `lessons.current_enrolled`
- Account deletion is simulated by deleting `profiles` and adjusting related enrollments; it does not delete Supabase auth user records with the anon key.

## Agent recommendations
- When modifying behavior, update both UI state and backend data refresh paths.
- Keep DOM access id-based and avoid introducing frameworks or build dependencies.
- If schema changes are required, update `supabase_schema.sql` and preserve the existing RLS setup style.
- If improving UX, prefer enhancing `renderLessons`, `renderMyBookings`, and profile state handling.

## Helpful conventions
- UI sections are rendered by `renderLessons()` and `renderMyBookings()`.
- `fetchUserProfile()`, `fetchLessons()`, and `fetchMyBookings()` are the main data refresh functions.
- `setLoggedInUI()` / `setLoggedOutUI()` control authentication visibility.
- Button click handlers are attached with DOM event listeners in `app.js`.

## No explicit tests or scripts
- There are no test files or package scripts in this repository.
- For local changes, use direct browser preview or static hosting.
