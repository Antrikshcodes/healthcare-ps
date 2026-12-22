# MediBridge AI

MediBridge pairs a Supabase account and editable profile with a private PDF library, saved appointments and medication schedules, and a safety-focused AI health assistant. This is a development prototype. Do not enter real patient information.

<img src="public/hero.webp" width="340" alt="MediBridge AI landing page artwork" />

## Start locally

Use Node.js 24 and npm.

```sh
git clone https://github.com/Antrikshcodes/healthcare-ps.git
cd healthcare-ps
npm ci
cp .env.example .env.local
```

Follow the [database, Storage and authentication setup](PROJECT.md#supabase-setup) before creating accounts. Supply the project URL, publishable key and server-only Supabase secret key, then run `npm run dev` and visit [localhost:3000](http://localhost:3000). Missing configuration leaves the landing page available and account access disabled.

## Try the workspace

1. Select **Get Started** and register with an email you control. Confirm in the same browser when prompted.
2. Change the profile name in **Settings** and reload to verify it persists.
3. Upload a fictional PDF in **Health Records**. Reload, preview the PDF, edit its details and delete it. Appointments and medication schedules persist to your authenticated account. You can remove appointments, add medication schedules, mark schedules completed, remove them, and save reminder preferences. No clinic is contacted and no device alerts are delivered.
4. Open **AI Health Assistant** and ask a general health question. This feature requires a server-side `OPENAI_API_KEY`; set it in your deployment environment (or `.env.local`) and restart the server. Optionally set `OPENAI_CHAT_MODEL`. The key is never sent to the browser. The assistant provides general educational information, not diagnosis or treatment.
5. Use the profile menu to sign out.

The AI assistant is not a clinician. Do not enter real patient information or identifiers. Clinic integrations and notification delivery are outside this phase.

See [PROJECT.md](PROJECT.md) for the architecture, route map, migration order and verification guide.

## Production deployment setup (Vercel)

The repository includes a manually triggered deployment workflow at **Actions → Deploy production to Vercel → Run workflow**. It intentionally does not deploy automatically on every push.

Before triggering it:

1. Create/import this repository as a project in Vercel and select the Next.js framework with the repository's root as the project root.
2. In the Vercel project's **Settings → Environment Variables**, add these for the **Production** environment:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY` (server-only; never expose with a `NEXT_PUBLIC_` prefix)
   - `OPENAI_API_KEY` (server-only)
   - Optional: `OPENAI_CHAT_MODEL` (defaults to `gpt-4o-mini`)
3. In GitHub repository **Settings → Secrets and variables → Actions → New repository secret**, add:
   - `VERCEL_TOKEN`: a Vercel access token with access to this project
   - `VERCEL_ORG_ID`: the Vercel team/user ID that owns the project
   - `VERCEL_PROJECT_ID`: the Vercel project ID
4. In the Supabase SQL Editor for the dedicated prototype project, review and apply the five migrations in `supabase/migrations` in ascending filename order. The workflow does not apply database migrations automatically.
5. In Supabase **Authentication → URL Configuration**, set the Site URL to the exact Vercel production domain and add `https://YOUR-DOMAIN/auth/callback` and `https://YOUR-DOMAIN/auth/callback?flow=recovery` to Redirect URLs. Replace `YOUR-DOMAIN` with the assigned domain. Configure email confirmation and SMTP with a test mailbox.
6. Run the deployment workflow manually. It checks that the required production environment keys were pulled, builds the app and deploys the prebuilt artifact. Then follow the hosted verification guide in [PROJECT.md](PROJECT.md#verify-a-hosted-project-manually) using two fictional accounts and synthetic records.

The workflow cannot provision the external Vercel/Supabase projects or create their credentials. Never commit environment files, tokens, API keys, patient records or signed URLs. This project remains a prototype; do not use real patient data or represent it as production medical software.
