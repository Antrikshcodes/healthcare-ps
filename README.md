# MediBridge AI

MediBridge pairs a Supabase account and editable profile with a fictional care workspace. This is a development prototype. Do not enter real patient information.

<img src="public/hero.webp" width="340" alt="MediBridge AI landing page artwork" />

## Start locally

Use Node.js 24 and npm.

```sh
git clone https://github.com/Antrikshcodes/healthcare-ps.git
cd healthcare-ps
npm ci
cp .env.example .env.local
```

Follow the [database and authentication setup](PROJECT.md#supabase-setup) before creating accounts. Supply the project URL and a publishable key, then run `npm run dev` and visit [localhost:3000](http://localhost:3000). Missing configuration leaves the landing page available and account access disabled.

## Try the workspace

1. Select **Get Started** and register with an email you control. Confirm in the same browser when prompted.
2. Change the profile name in **Settings** and reload to verify it persists.
3. Add a sample document, open a report, schedule a fictional appointment and toggle a reminder. These changes reset on refresh.
4. Use the profile menu to sign out.

The assistant plays scripted examples. File storage, clinic integrations and notification delivery are outside this phase.

See [PROJECT.md](PROJECT.md) for the architecture, route map, migration order and verification guide.
