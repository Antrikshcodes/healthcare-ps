# MediBridge AI · Phase 1

MediBridge brings records, appointments and schedules into one patient workspace. This phase demonstrates how a person could plan a visit, find a document and track follow-up activities. The app has no clinical decision-making functionality.

## What works

| Route           | Experience                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `/`             | Responsive introduction, feature links, product preview and demo privacy notice                                                 |
| `/dashboard`    | Live demo counts, next visit, daily medication cards, recent records, activity timeline and four quick actions                  |
| `/records`      | Local search by document, provider, category or date, category filters, summaries and a simulated upload using bundled examples |
| `/appointments` | Upcoming and past visits, sample provider selection, local dates and times, duplicate slot and future-time validation           |
| `/medications`  | Active and completed schedules, dosage labels and switches for in-app reminder previews                                         |
| `/assistant`    | Conversation history, suggested prompts, scripted navigation help, fallback for free text and a medical disclaimer              |
| `/settings`     | Demo identity, notification filters, larger text and hidden notification details                                                |

### Try the demo

1. Choose **Book Appointment** on the overview. Pick a future date and time. Check the updated count and activity timeline.
2. Use **Add Health Record** to choose a fictional document. Find it in the workspace search and open its summary.
3. Enable a reminder on **Medications**. Open the bell to see the sample notification. Turn on privacy mode under **Settings** and open the bell again.
4. Try a suggested prompt in **AI Health Assistant**. Free text receives a fixed explanation of the demo limits.

## Development

Use Node.js 24 with npm. Run `npm ci` from the repository root, then `npm run dev` and open [localhost:3000](http://localhost:3000). No services, credentials or environment files are required. The lockfile pins package versions.

| Command                | Purpose                                                                      |
| ---------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`          | Local Next.js development server                                             |
| `npm run lint`         | ESLint with the Next.js and TypeScript presets, warnings treated as failures |
| `npm run typecheck`    | Generate route types and run strict TypeScript without emitting files        |
| `npm test`             | Node test runner for local calendar dates, display times and ordering        |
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

The workspace resolves the local calendar day on first mount after hydration. Demo dates use this session’s day as the reference. Refresh after midnight to reset the relative dates. The workspace layout keeps state across internal navigation. Leaving the workspace or reloading resets it. Chat history lives only on the assistant screen.

### Design system

Tailwind CSS 4 tokens live in `src/app/globals.css`. Deep teal (#006D62) marks primary actions. The off-white workspace uses white surfaces and light borders. Muted blue, orange and purple distinguish appointments, medicines and assistant content. Labels convey status alongside color. Inter Variable handles controls and body text. Instrument Serif italic accents the hero. Both ship via Fontsource.

The sidebar collapses on wide displays and becomes a modal drawer below 1024px. Radix manages focus and Escape for modal dialogs. Controls have visible focus outlines. Framer Motion provides a short route transition and respects the reduced-motion preference. Class Variance Authority, clsx and tailwind-merge support button variants. Zod validates the appointment form.

## Data and scope

Use only fictional information. The record picker inserts predefined metadata without opening or transmitting a local file. No real appointments, background notifications, uploads, authentication, database, server-side storage, AI requests, diagnostics or treatment recommendations are implemented. Notification privacy hides detail text in the menu only. It provides no access control.

For future Supabase work, move data access behind the workspace interface, design per-user authorization and storage policies, and replace fixtures with validated responses. Possible future configuration includes `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Any privileged server key or future model provider key must remain server-only. No variables are read by this phase. Never commit credentials or real patient data.
