# MediBridge AI · Phase 2

MediBridge brings records, appointments and schedules into one patient workspace. This phase demonstrates how a person could plan a visit, find a document and track follow-up activities. Supabase stores the account profile. The care modules use fictional data and have no clinical decision-making functionality.

## What works

| Route                                 | Experience                                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                   | Responsive introduction, feature links, product preview and demo privacy notice                                                 |
| `/dashboard`                          | Live demo counts, next visit, daily medication cards, recent records, activity timeline and four quick actions                  |
| `/records`                            | Local search by document, provider, category or date, category filters, summaries and a simulated upload using bundled examples |
| `/appointments`                       | Upcoming and past visits, sample provider selection, local dates and times, duplicate slot and future-time validation           |
| `/medications`                        | Active and completed schedules, dosage labels and switches for in-app reminder previews                                         |
| `/assistant`                          | Conversation history, suggested prompts, scripted navigation help, fallback for free text and a medical disclaimer              |
| `/settings`                           | Saved account details, notification filters, larger text and hidden notification details                                        |
| `/login`, `/signup`                   | Email and password access, password visibility, consent and confirmation states                                                 |
| `/forgot-password`, `/reset-password` | Email recovery request and authenticated password replacement                                                                   |
| `/auth/callback`                      | Server-side PKCE code exchange and safe redirects                                                                               |

### Try the demo

1. Choose **Book Appointment** on the overview. Pick a future date and time. Check the updated count and activity timeline.
2. Use **Add Health Record** to choose a fictional document. Find it in the workspace search and open its summary.
3. Enable a reminder on **Medications**. Open the bell to see the sample notification. Turn on privacy mode under **Settings** and open the bell again.
4. Try a suggested prompt in **AI Health Assistant**. Free text receives a fixed explanation of the demo limits.

## Development

Follow the [Supabase setup](#supabase-setup) first. The lockfile pins package versions. The automated suite runs without hosted credentials.

| Command                | Purpose                                                                      |
| ---------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`          | Local Next.js development server                                             |
| `npm run lint`         | ESLint with the Next.js and TypeScript presets, warnings treated as failures |
| `npm run typecheck`    | Generate route types and run strict TypeScript without emitting files        |
| `npm test`             | Node tests for authentication, profiles, RLS and dates                       |
| `npm run build`        | Compile a production build with Webpack and prerender the routes             |
| `npm start`            | Serve a completed production build                                           |
| `npm run test:browser` | Start a temporary production server on loopback port 3197 and run Playwright |

For the browser suite, run `npm run build` and `npx playwright install --only-shell chromium` first. On a fresh Linux machine add `--with-deps` to the Playwright install. The suite checks route responses, visible headings and document width at 360, 390, 430, 768, 1280 and 1440 pixels, then exercises dialogs, search, scheduling, reminders, mobile navigation, settings and chat. It collects console errors and uncaught page errors. Run additional manual checks for reading order, keyboard focus, zoom and touch behavior before release.

## Architecture

| Location                   | Responsibility                                                                                                          |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `src/app`                  | Next.js App Router, root metadata, locally bundled fonts, icon, global CSS and landing page                             |
| `src/app/(workspace)`      | Shared layout, transition template and six page entry points with distinct titles                                       |
| `src/components/layout`    | AppSidebar, mobile Navigation, AppHeader, search and popovers                                                           |
| `src/components/ui`        | Local shadcn-style Button and Dialog built on Radix, plus Tile, Badge, Filters, PageHeader, EmptyState and LoadingState |
| `src/components/brand.tsx` | Linked wordmark and pulse icon                                                                                          |
| `src/config/navigation.ts` | Sidebar labels, routes and Lucide icons                                                                                 |
| `src/features`             | Page components, StatCard, HealthRecordCard, AppointmentCard, MedicationCard, demo forms and fictional fixtures         |
| `src/hooks/use-demo.tsx`   | React context for the current workspace and its in-memory actions                                                       |
| `src/lib` and `src/types`  | Date helpers, class merging and domain types                                                                            |
| `public/hero.webp`         | Optimized original AI-generated landing artwork                                                                         |
| `tests`                    | Node tests and browser checks                                                                                           |

The workspace resolves the local calendar day on first mount after hydration. Demo dates use this session’s day as the reference. Refresh after midnight to reset the relative dates. The workspace layout keeps state across internal navigation. Leaving the workspace or reloading resets the fictional activity and preview preferences. Saved profile values persist. Chat history lives only on the assistant screen.

### Design system

Tailwind CSS 4 tokens live in `src/app/globals.css`. Deep teal (#006D62) marks primary actions. The off-white workspace uses white surfaces and light borders. Muted blue, orange and purple distinguish appointments, medicines and assistant content. Labels convey status alongside color. Inter Variable handles controls and body text. Instrument Serif italic accents the hero. Both ship via Fontsource.

The sidebar collapses on wide displays and becomes a modal drawer below 1024px. Radix manages focus and Escape for modal dialogs. Controls have visible focus outlines. Framer Motion provides a short route transition and respects the reduced-motion preference. Class Variance Authority, clsx and tailwind-merge support button variants. Zod validates the appointment form.

## Supabase setup

Use a dedicated development project with email and password authentication. Keep all patient examples fictional.

1. Install Node.js 24, clone this repository and run `npm ci`. Copy `.env.example` to `.env.local` if the latter does not already exist.
2. In Supabase, open your project's **Connect** panel. Copy the project URL and the publishable key. Set `NEXT_PUBLIC_SUPABASE_URL` to the HTTPS origin and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the key starting with `sb_publishable_`. A loopback HTTP URL is accepted for local Supabase. No service role, secret key or database password belongs in this application.
3. In the SQL Editor, run the three files under [supabase/migrations](supabase/migrations) once each, in the order below. Use the project owner for migration administration. For an existing database, review conflicts and back up data before applying changes. Stop on errors and fix the failed transaction before continuing.
4. Under **Authentication → Providers**, enable email/password and email confirmation. Leave anonymous sign-ins disabled. Configure a minimum password length of at least 10 in Supabase as well. Configure SMTP and a test recipient you control for email verification.
5. Under **Authentication → URL Configuration**, set Site URL to `http://localhost:3000` for development. Add both `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/callback?flow=recovery` to Redirect URLs. Keep the standard confirmation and recovery templates using the Supabase confirmation URL. Do not replace the links with bare app URLs.
6. Run `npm run dev`, open [localhost:3000/signup](http://localhost:3000/signup) and use a test address. Open confirmation and recovery links in the same browser and on the same origin that initiated the request. The PKCE verifier is stored in browser cookies.
7. For a hosted environment, set both variables in the hosting platform, set Site URL to the exact HTTPS app origin and allow the two corresponding callback URLs on that origin. Restart or redeploy after changing configuration. Avoid wildcard redirect domains. Do not cache private routes or responses carrying session cookies at a CDN. Exclude callback query strings, cookies and account form bodies from infrastructure logs.

A missing or invalid configuration disables account forms. The public landing page remains available. The app has no unauthenticated workspace bypass.

### Migrations and access controls

| Migration                                                                                      | Changes                                                                                                                                                                                          |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [20261222000100_patient_tables.sql](supabase/migrations/20261222000100_patient_tables.sql)     | Creates the four tables, timestamps, constraints, indexes and update triggers. Enables RLS and revokes public, anonymous and authenticated grants in the same transaction.                       |
| [20261222000200_auth_profiles.sql](supabase/migrations/20261222000200_auth_profiles.sql)       | Creates a restricted trigger function with an empty search path. Provisions profiles for new and existing email accounts. Auth controls the email. Signup metadata supplies a display name only. |
| [20261222000300_patient_policies.sql](supabase/migrations/20261222000300_patient_policies.sql) | Grants only the necessary operations and columns to authenticated users and checks ownership in PostgreSQL.                                                                                      |

All four tables reference `auth.users(id)` with cascading deletion. Deleting an Auth account also deletes that account’s rows. Each table has creation and update timestamps. The migration does not create storage buckets or seed patient data.

| Table            | Fields and access                                                                                                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `profiles`       | The Auth user ID is the primary key. The owner can read the row and edit name, nullable avatar URL, phone, birth date and gender. The UI uses initials and leaves avatar uploads out of scope. No client insert, delete, email change or owner update. |
| `health_records` | UUID, owner, title, type, record date and optional description, provider and storage path. Indexed by owner and date.                                                                                                                                  |
| `appointments`   | UUID, owner, title, type, timestamp with timezone, status and optional provider, location and notes. Indexed by owner and time.                                                                                                                        |
| `medications`    | UUID, owner, name, dosage, frequency, JSON schedule, dates, notes and status. Indexed by owner, status and start date.                                                                                                                                 |

On the three future care tables, authenticated users can create, read, update and delete their own rows through the database API. The UI still uses local fixtures. The owner defaults to `auth.uid()`. Column grants exclude IDs, owners and timestamps. Policies use `USING` to filter visible or mutable rows and `WITH CHECK` to validate the resulting row against the same session user. RLS is the authorization boundary even for direct API calls.

### Request and session flow

- `src/lib/supabase/config.ts` validates the public settings. `browser.ts` creates the browser client. `server.ts` creates a client scoped to the request and uses Supabase Auth to verify the account.
- `src/proxy.ts` refreshes session cookies, forwards updates to rendering and the browser, and redirects signed-out visitors to sign-in. Signed-in visitors skip login and registration. Protected responses specify private, no-store caching. The app does not trust a cookie's embedded user for authorization.
- `/auth/callback` exchanges a PKCE code and redirects to a fixed destination. Recovery uses `/reset-password`, which requires a verified account. An expired link returns to a public form. Login accepts only known workspace paths as return destinations.
- The server layout and settings use a request-scoped profile read. Server actions independently verify the account. Profile changes pass a strict Zod schema and an owner filter. Email is read-only. Invalid sessions return to login. The profile menu signs out the current device.
- `src/features/auth` implements account forms, password updates and logout. `src/features/profile` contains the editor and save action. `src/lib/auth` holds schemas, redirect logic and profile access. The client workspace receives display identity separately from fictional health activity.

## Verification and limits

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. The Node tests cover auth and profile validation, redirects, dates and migrations. PGlite executes the actual SQL against an embedded PostgreSQL engine with test roles, a minimal Auth table and an emulated `auth.uid()`. It checks two-user isolation, denied ownership changes, email sync and deletion cascades.

The browser suite uses an isolated loopback HTTP fixture started by the test process. It exercises the real Next.js routes and Supabase clients, including login, session renewal, a profile save and reload, logout, recovery and revoked-session behavior. No test mode is implemented in the app. Browser tests require permission to bind local ports and start Chromium.

Before relying on a hosted project, verify signup, real email links, password replacement, session renewal and sign-out on that project. Use two test accounts to check profile separation. Confirm all four tables have RLS enabled. Inspect the provider's email and rate-limit settings. Automated checks cannot establish hosted configuration, email delivery or production readiness.

The demo excludes real patient records, storage, live scheduling, reminder delivery, medical advice and live AI. Optional profile values persist until changed or cleared. Use test data only. No compliance certification is claimed.

References include the [Supabase SSR setup](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [redirect settings](https://supabase.com/docs/guides/auth/redirect-urls), [profile trigger guidance](https://supabase.com/docs/guides/auth/managing-user-data) and [RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security).
