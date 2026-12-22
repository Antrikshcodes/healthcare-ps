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
