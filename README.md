# PocketMe

PocketMe is a private web app that helps someone keep their advice, humour, rituals, and perspective close to the people they love. The archive is the foundation; the purpose is a grounded PocketMe that loved ones can return to without demanding the owner’s time. The person answering the questions is always at the centre: they choose what to share and who they hope will keep it close.

## Current MVP journey

1. Landing page with product explanation and FAQ.
2. Account setup, then an owner-led onboarding that collects optional place, focus, response, cadence, and sensitivity preferences to tailor the interview.
3. A 30-step interview with two AI-generated follow-ups per story.
4. A private memory archive.
5. A companion chat that unlocks after ten completed stories and answers only from saved responses.

The current browser pilot stores the current account setup and responses locally so this complete flow can be tested on one device. That is appropriate for product testing, but it is **not** a safe public deployment for private memories.

## Run locally

```bash
npm install
cp .env.example .env
# Set OPENAI_API_KEY in .env
npm run dev
```

Open `http://127.0.0.1:5173`.

The OpenAI key is read only by the Express server; it is never sent to the browser. The server uses the [Responses API](https://developers.openai.com/api/docs/quickstart) for the interview follow-ups and companion.

## Netlify feedback preview

This repository is configured for Netlify: Vite builds the frontend and Netlify Functions serve the existing `/api/interview/follow-up`, `/api/chat`, and `/api/health` routes. See [NETLIFY_DEPLOY.md](docs/NETLIFY_DEPLOY.md) for the exact setup.

## Before sending it to real people

Set up the production foundation described in [MVP_ARCHITECTURE.md](docs/MVP_ARCHITECTURE.md):

- Supabase Auth, Postgres, Storage, and RLS for private, durable archives.
- Single-use server-verified invitation links for gift recipients.
- HTTPS hosting for the React app and Express API, with `OPENAI_API_KEY` stored as a host secret.

Those services require the project owner’s credentials and account setup. Do not deploy the current browser-local store as a public memory archive.
## Durable storage (Supabase, free tier)

Without this, entries live only in the browser's localStorage. With it, each
signed-in user's archive syncs to Postgres behind row-level security, and
Settings gains one-tap JSON export/import either way.

1. Create a free project at https://supabase.com/dashboard (no card required).
2. In the project's SQL editor, run both migrations in order:
   `supabase/migrations/202611290001_owner_access.sql`, then
   `supabase/migrations/202612170001_archive_sync.sql`.
3. Authentication → URL Configuration: set Site URL to
   `https://pocketme-prototype.netlify.app` and add
   `http://127.0.0.1:5173` as a redirect URL for local dev.
   (Email magic links are on by default; no password auth needed.)
4. Project Settings → API: copy the Project URL and the `anon` public key.
5. Netlify → Site settings → Environment variables: set
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then redeploy.
   For local dev, put the same two values in `.env`.

The anon key is safe in the browser; RLS policies make each archive readable
and writable only by its owner. Never put the `service_role` key in the
frontend or Netlify env for this app.

Free-tier caveats: 500 MB database (an archive is kilobytes), but projects
pause after ~7 days of low activity — resume from the Supabase dashboard,
data intact, and use the JSON export as your offline backup.
