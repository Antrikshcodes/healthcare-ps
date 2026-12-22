# MediBridge AI · Phase 3

MediBridge brings records, appointments and medication schedules into one patient workspace. Supabase stores account profiles, private PDF records, appointments and medication schedules. The AI assistant provides general health information when its server API key is configured. This remains a development prototype; use fictional data only. It does not contact providers, deliver device notifications or make clinical decisions.

## What works

| Route                                 | Experience                                                                                                                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                   | Responsive introduction, feature links, product preview and demo privacy notice                                                       |
| `/dashboard`                          | Saved PDF count, recent uploads, upload shortcut, persisted appointments and medication schedules, and activity                                             |
| `/records`                            | Private PDF upload, search, filters, sorting, pagination, preview, download, metadata editing and deletion                            |
| `/appointments`                       | Account-persisted appointment creation and removal, provider selection, local dates and times, duplicate-slot and future-time validation |
| `/medications`                        | Account-persisted schedule creation, reminder preferences, completion and removal actions; no notification delivery                    |
| `/assistant`                          | Conversation history, suggested prompts and authenticated server-side AI chat with medical-safety guidance and disclaimer               |
| `/settings`                           | Saved account details, notification filters, larger text and hidden notification details                                              |
| `/login`, `/signup`                   | Email and password access, password visibility, consent and confirmation states                                                       |
| `/forgot-password`, `/reset-password` | Email recovery request and authenticated password replacement                                                                         |
| `/auth/callback`                      | Server-side PKCE code exchange and safe redirects                                                                                     |
| `POST /api/records`                   | Verified JSON requests for listing, reserving, publishing, editing, accessing and removing records and checking unfinished operations |

### Try the demo

1. Choose **Book Appointment** on the overview. Pick a future date and time. The visit is saved to your account; remove it from the appointment card if needed.
2. Use **Add Health Record** to upload a fictional PDF. Reload, use workspace search to find it and open its preview. Delete it when finished.
3. Add a medication schedule using details provided by your clinician. Toggle its reminder preference, mark it completed or remove it. These preferences are saved, but alerts are not delivered.
4. Configure `OPENAI_API_KEY` server-side, then ask a general health question in **AI Health Assistant**. The endpoint requires an authenticated account and gives cautious educational information, not diagnosis or treatment.

## Development

Follow the [Supabase setup](#supabase-setup) first. The lockfile pins package versions. The automated suite runs without hosted credentials.

| Command                | Purpose                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| `npm run dev`          | Local Next.js development server                                                          |
| `npm run lint`         | ESLint with the Next.js and TypeScript presets, warnings treated as failures              |
| `npm run typecheck`    | Generate route types and run strict TypeScript without emitting files                     |
| `npm test`             | Node tests for authentication, profiles, RLS, dates, PDF validation and record operations |
| `npm run build`        | Compile a production build with Webpack and prerender the routes                          |
| `npm start`            | Serve a completed production build                                                        |
| `npm run test:browser` | Start a temporary production server on loopback port 3197 and run Playwright              |

For the browser suite, run `npm run build` and `npx playwright install --only-shell chromium` first. On a fresh Linux machine add `--with-deps` to the Playwright install. The suite checks route responses, visible headings and document width at 360, 390, 430, 768, 1280 and 1440 pixels, then exercises a two-page PDF upload, preview, download, edit, deletion, dialogs, search, scheduling, reminders, mobile navigation, settings and chat. It collects console errors and uncaught page errors. Run additional manual checks for reading order, keyboard focus, zoom and touch behavior before release.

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
| `src/hooks/use-demo.tsx`   | React context that reads/writes patient-owned appointments and medication schedules through Supabase; local display preferences and activity preview |
| `src/lib` and `src/types`  | Date helpers, class merging and domain types                                                                            |
| `public/hero.webp`         | Optimized original AI-generated landing artwork                                                                         |
| `tests`                    | Node tests and browser checks                                                                                           |

The workspace resolves the local calendar day on first mount after hydration. Demo dates use this session’s day as the reference. Refresh after midnight to reset the relative dates. The workspace layout keeps state across internal navigation. Appointments and medication schedules persist in Supabase; display and notification preview preferences persist in browser local storage. Activity preview and assistant chat history remain session/screen-local. Saved profile values and uploaded documents persist.

### Design system

Tailwind CSS 4 tokens live in `src/app/globals.css`. Deep teal (#006D62) marks primary actions. The off-white workspace uses white surfaces and light borders. Muted blue, orange and purple distinguish appointments, medicines and assistant content. Labels convey status alongside color. Inter Variable handles controls and body text. Instrument Serif italic accents the hero. Both ship via Fontsource.

The sidebar collapses on wide displays and becomes a modal drawer below 1024px. Radix manages focus and Escape for modal dialogs. Controls have visible focus outlines. Framer Motion provides a short route transition and respects the reduced-motion preference. Class Variance Authority, clsx and tailwind-merge support button variants. Zod validates appointment, account and record inputs.

## Supabase setup

Use a dedicated development project with email and password authentication. Keep all patient examples fictional.

1. Install Node.js 24, clone this repository and run `npm ci`. Copy `.env.example` to `.env.local` if the latter does not already exist.
2. In Supabase, open your project's **Connect** panel. Copy the project URL and the publishable key. Set `NEXT_PUBLIC_SUPABASE_URL` to the HTTPS origin and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the key starting with `sb_publishable_`. A loopback HTTP URL is accepted for local Supabase. In **Project Settings → API Keys**, create a dedicated secret key starting with `sb_secret_`. Put it in `SUPABASE_SECRET_KEY` only in the server environment. The app needs this key to reserve paths and commit document state changes. It bypasses RLS. Never give it a public prefix, put it in a client bundle, paste it into chat or commit it. No legacy service role key or database password is required.
3. In the SQL Editor, run the five files under [supabase/migrations](supabase/migrations) once each, in the order below. Use the project owner for migration administration. For an existing database, review conflicts and back up data before applying changes. Stop on errors and fix the failed transaction before continuing. For a Phase 2 database with the first three migrations applied, run only 00400 and then 00500. Check that the project file size limit permits at least 20 MiB. In Storage verify that `health-records` is private with a 20 MiB limit and only `application/pdf` allowed. The migration creates the bucket and its policies.
4. Under **Authentication → Providers**, enable email/password and email confirmation. Leave anonymous sign-ins disabled. Configure a minimum password length of at least 10 in Supabase as well. Configure SMTP and a test recipient you control for email verification.
5. Under **Authentication → URL Configuration**, set Site URL to `http://localhost:3000` for development. Add both `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/callback?flow=recovery` to Redirect URLs. Keep the standard confirmation and recovery templates using the Supabase confirmation URL. Do not replace the links with bare app URLs.
6. Run `npm run dev`, open [localhost:3000/signup](http://localhost:3000/signup) and use a test address. Open confirmation and recovery links in the same browser and on the same origin that initiated the request. The PKCE verifier is stored in browser cookies.
7. For a hosted environment, set all three variables in the hosting platform, set Site URL to the exact HTTPS app origin and allow the two corresponding callback URLs on that origin. Restart or redeploy after changing configuration. Avoid wildcard redirect domains. Do not cache private routes or responses carrying session cookies at a CDN. Exclude callback query strings, cookies, signed Storage URLs, record requests and account form bodies from infrastructure logs.

Missing public settings disable account forms. A missing server secret blocks uploads and deletion. The public landing page remains available. The app has no unauthenticated workspace bypass.

### Migrations and access controls

| Migration                                                                                                  | Changes                                                                                                                                                                                          |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [20261222000100_patient_tables.sql](supabase/migrations/20261222000100_patient_tables.sql)                 | Creates the four tables, timestamps, constraints, indexes and update triggers. Enables RLS and revokes public, anonymous and authenticated grants in the same transaction.                       |
| [20261222000200_auth_profiles.sql](supabase/migrations/20261222000200_auth_profiles.sql)                   | Creates a restricted trigger function with an empty search path. Provisions profiles for new and existing email accounts. Auth controls the email. Signup metadata supplies a display name only. |
| [20261222000300_patient_policies.sql](supabase/migrations/20261222000300_patient_policies.sql)             | Grants only the necessary operations and columns to authenticated users and checks ownership in PostgreSQL.                                                                                      |
| [20261222000400_record_files.sql](supabase/migrations/20261222000400_record_files.sql)                     | Extends health_records with immutable file metadata, state and indexes. Replaces its original policy and grants and adds owner-scoped search.                                                    |
| [20261222000500_private_record_storage.sql](supabase/migrations/20261222000500_private_record_storage.sql) | Configures the private bucket, restricts object operations and guards metadata deletion.                                                                                                         |

All four tables reference `auth.users(id)` with cascading deletion. Remove documents through the app before deleting an Auth user. Database cascades do not clean up Storage objects. Each table has creation and update timestamps. The migrations seed no patient data.

| Table            | Fields and access                                                                                                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `profiles`       | The Auth user ID is the primary key. The owner can read the row and edit name, nullable avatar URL, phone, birth date and gender. The UI uses initials and leaves avatar uploads out of scope. No client insert, delete, email change or owner update. |
| `health_records` | UUID, owner, title, category, record date, optional description and provider, storage path, original file name, size in bytes, MIME type and file state. Indexed by owner, state and date.                                                             |
| `appointments`   | UUID, owner, title, type, timestamp with timezone, status and optional provider, location and notes. Indexed by owner and time.                                                                                                                        |
| `medications`    | UUID, owner, name, dosage, frequency, JSON schedule, dates, notes and status. Indexed by owner, status and start date.                                                                                                                                 |

On appointments and medications, authenticated users can create, read, update and delete their own rows through the database API. The workspace now uses those owner-scoped tables for appointment booking/removal and medication schedule creation, reminder-preference updates, completion and removal. The owner defaults to `auth.uid()`. Column grants exclude IDs, owners and timestamps. Policies use `USING` to filter visible or mutable rows and `WITH CHECK` to validate the resulting row against the same session user. RLS is the authorization boundary even for direct API calls.

### Request and session flow

- `src/lib/supabase/config.ts` validates the public settings. `browser.ts` creates the browser client. `server.ts` creates a client scoped to the request and uses Supabase Auth to verify the account.
- `src/proxy.ts` refreshes session cookies, forwards updates to rendering and the browser, and redirects signed-out visitors to sign-in. Signed-in visitors skip login and registration. Protected responses specify private, no-store caching. The app does not trust a cookie's embedded user for authorization.
- `/auth/callback` exchanges a PKCE code and redirects to a fixed destination. Recovery uses `/reset-password`, which requires a verified account. An expired link returns to a public form. Login accepts only known workspace paths as return destinations.
- The server layout and settings use a request-scoped profile read. Server actions independently verify the account. Profile changes pass a strict Zod schema and an owner filter. Email is read-only. Invalid sessions return to login. The profile menu signs out the current device.
- `src/features/auth` implements account forms, password updates and logout. `src/features/profile` contains the editor and save action. `src/lib/auth` holds schemas, redirect logic and profile access. The client workspace receives display identity separately from fictional health activity.

## Private PDF records

### How an upload becomes visible

1. The form in `src/features/records/form.tsx` accepts one PDF by picker or drop. It checks the name, MIME type, size and signature and collects title, category, provider, record date and description. Provider and description are optional. Categories are Lab Report, Prescription, Medical History, Imaging, Discharge Summary, Vaccination and Other.
2. `src/app/api/records/route.ts` accepts JSON POST requests up to 32 KiB with an app header and rejects cross-site browser requests. Every command verifies the cookie session through Auth and passes a strict schema in `src/lib/records/contracts.ts`. The service derives the owner from that session. There is no user-supplied owner or path. Responses are private and uncached.
3. `src/lib/records/service.ts` reserves a pending row and generates the path `<user-uuid>/<record-uuid>/document.pdf`. The original name stays in metadata. Only `control.ts` creates the privileged server client. It inserts reservations, changes state with owner, ID and prior-state checks and requests final deletion. Ordinary reads, edits, file operations and signing use the patient session.
4. The browser sends the file directly to private Supabase Storage with its session token and overwrite disabled. Progress and cancellation apply to transfer. The file bypasses the web server's request body limit. Storage RLS restricts authenticated operations to matching rows under the caller's UUID using `auth.uid()`. Only a pending path permits insert. Reads require a matching non-legacy row, including during verification and cleanup. Updates and anonymous access are blocked. Deletion requires the deleting state. Restrictive policies guard this bucket even alongside permissive policies.
5. Before marking the row ready, the server downloads the stored PDF. It compares the MIME type and actual byte length against the reservation and enforces 20 MiB (20,971,520 bytes). A Node worker in `scripts/validate-pdf.mjs` checks the header, end marker, cross-reference offset and page structure with pdf-lib. It rejects encrypted PDFs, unsupported actions and documents outside 1–500 pages. The worker has a 10-second deadline and a 192 MiB V8 old-generation limit. The app does not extract text or infer diagnoses.

### Library, preview and deletion

- `search_health_records` runs as the caller with RLS and an explicit owner check. It searches title, provider and category with literal case-insensitive matching. The library sorts by record date or title and loads ten rows per page. The dashboard requests the latest uploads and an exact total. Only ready files appear. Legacy rows remain intact outside the PDF library. Authenticated users can update only the five editable fields of their own ready records.
- The API checks the owner, record ID, state and expected path before issuing a signed URL valid for 60 seconds. Treat it as a bearer credential until expiry. The client fetches bytes without cookies, redirects, caching or referrer and requests fresh authorization once on an expiry response. Preview and download check size and type. Download uses a temporary blob URL. Files saved on a device remain there after deletion.
- `src/features/records/viewer.tsx` loads PDF.js on demand and renders one canvas page at a time. It supports page navigation, fit, zoom, download and keyboard dismissal. `scripts/pdf-assets.mjs` copies the worker and supporting assets to the ignored `public/pdfjs` folder during predev and prebuild. Serve those assets locally, including the worker as JavaScript. Use a Node runtime with worker threads and include the traced validator files when deploying.
- After confirmation, the server marks the row deleting, removes the object through the Storage API and calls `finish_record_deletion`. This service-only function verifies the same owner and state and requires the object to be absent before removing the row. Invalid or cancelled uploads use the same cleanup. A failed operation can leave a pending or deleting row. Under **Health Records → Unfinished records**, discard stopped uploads or retry deletion. Check other tabs before discarding. The list shows ten at a time. There is no background cleanup job.

### Verify a hosted project manually

Use two fictional accounts and a synthetic PDF after setup. Upload as the first user, reload and verify the count, filters, preview, download and metadata edit. Check the second account sees no record and cannot use its own session to request access to the first ID or read or delete the first path. Confirm the bucket has no public read access. Check a temporary link expires and reopening the viewer succeeds. Delete through the UI and verify that both the object and row disappear. Inspect unfinished operations after interrupted transfers.

The automated suite uses simulated Auth and Storage endpoints and PostgreSQL test roles. It does not verify a hosted project's settings. Structural validation can reject unusual valid PDFs or miss damaged content. It is not a malware scanner. Large or complex pages may exceed rendering or hosting limits. Before any real patient use, review access, retention, audit logging, backups, rate limits, file scanning and applicable privacy requirements.

## Verification and limits

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. The Node tests cover auth and profile validation, redirects, dates, migrations, file validation, lifecycle failures and signed URL authorization. PGlite executes the actual SQL against an embedded PostgreSQL engine with test roles, minimal Auth and Storage tables and an emulated `auth.uid()`. It checks two-user isolation, denied ownership changes, email sync, deletion cascades, search and Storage policies.

The browser suite uses an isolated loopback HTTP fixture started by the test process. It exercises the real Next.js routes and Supabase clients, including login, session renewal, a profile save and reload, PDF management, logout, recovery and revoked-session behavior. No test mode is implemented in the app. Browser tests require permission to bind local ports and start Chromium.

Before relying on a hosted project, verify signup, real email links, password replacement, session renewal and sign-out on that project. Use two test accounts to check profile separation. Confirm all four tables have RLS enabled. Inspect the provider's email and rate-limit settings. Automated checks cannot establish hosted configuration, email delivery or production readiness.

The prototype excludes real patient use, external clinic integrations, provider-confirmed/live scheduling, device reminder delivery and clinical medical advice. The AI assistant is an educational chat endpoint that requires server-side OpenAI configuration. Optional profile values persist until changed or cleared. Use test data only. No compliance certification is claimed.

References include the [Supabase SSR setup](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [redirect settings](https://supabase.com/docs/guides/auth/redirect-urls), [profile trigger guidance](https://supabase.com/docs/guides/auth/managing-user-data) and [RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security).
