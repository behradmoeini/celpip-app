# CELPIP Coach server

Step 1 of `docs/SERVER-SYNC.md`: the website reports what people do (screens opened, attempts and their results,
vocabulary reviews, exams, settings, errors) to this Cloudflare Worker, which stores it in a D1 database.
There is no sign-in yet; each browser has a random id. API keys, recordings and the text people write are not sent.

Cost: Cloudflare's free plan (100,000 requests and 100,000 rows written a day). Past a limit requests fail and the
app keeps the events on the device until they can be sent; nothing is billed. Do not add a paid plan or R2.

## Files

- `worker.js`: the server. `schema.sql`: the two tables. `wrangler.toml`: name, allowed websites, database.
- App side: `src/lib/sync.ts` (outbox and sending), called from `src/lib/store.ts` and a few screens.

## Run it locally

```bash
npm install
```

```bash
npm run db:local
```

```bash
npm run dev
```

The app's dev server sends to it when `celpip-app/.env.development.local` has `VITE_SYNC_URL=http://localhost:8787`.
The local stats key is in `.dev.vars` (`local-test-key`): `http://localhost:8787/v1/stats?key=local-test-key`.

## Put it online (the owner does steps 1 to 3 once)

1. Make a Cloudflare account (free, no card) and sign in from this folder:

   ```bash
   npx wrangler login
   ```

2. Create the database and copy the `database_id` it prints into `wrangler.toml`:

   ```bash
   npx wrangler d1 create celpip-coach
   ```

3. Choose a long random stats key and store it as a secret (it asks for the value):

   ```bash
   npx wrangler secret put STATS_KEY
   ```

4. Create the tables and deploy:

   ```bash
   npm run db:remote
   ```

   ```bash
   npm run deploy
   ```

   Deploy prints the address, like `https://celpip-coach-api.<account>.workers.dev`.

5. Turn it on for the website: in the GitHub repository, Settings, Secrets and variables, Actions, Variables, add
   `SYNC_URL` with that address. The next publish of the site starts sending. Remove the variable to turn it off.

## Read the numbers

- `GET /v1/stats?key=<STATS_KEY>`: active devices today, 7 and 30 days, new devices a day, events by type, attempts by
  skill and mode, minutes practised, exams started and finished, AI failures, app errors, versions in use.
- `GET /v1/device?key=<STATS_KEY>&id=<device id>`: the latest 500 events of one device. A person finds their device id
  at the bottom of Settings.
- Anything else: `npx wrangler d1 execute celpip-coach --remote --command "SELECT ..."`.

## Limits built in

- Only the websites in `ALLOWED_ORIGINS` may send. 50 events a request, 2,000 events a device a day, 2,000 characters
  of data an event.
- An event id is stored once, so a retry cannot count twice.
- `POST /v1/forget` deletes a device and all of its events (the "Delete my data on the server" button in Settings).

## Not built yet

Sign-in with Google, the user's records on the server, and sync between devices (steps 2 to 4 of the plan), and
sending from the Android app (step 5).
