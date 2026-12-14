# Server, sign-in and sync: proposal

> Status, 13 December 2026: the owner approved the five recommendations below. Step 1 (the event log, website only)
> is built and tested against a local server: `server-events/`, `src/lib/sync.ts`. It is not online yet; `server-events/README.md`
> lists the steps. In step 1 an attempt is logged as a summary (task, time, result); its text and feedback go to the
> server with the user's records in step 3.

Status: proposal, 2026-12-13. Nothing here is built. No account, cloud resource or OAuth client has been created.

## The requirement

Everything a person does on the website is sent to a server, for two reasons:

1. The owner can monitor the system from the server side.
2. A person who signs in with their Google account on another device gets all of their data there.

## Where the app is today

The app keeps everything in the browser and has no account and no server.

| Data | Where it lives now | Code |
|---|---|---|
| Settings (models, voice speed, the user's own Gemini and Anthropic keys) | localStorage `cc.settings` | `saveSettings` in `src/lib/store.ts` |
| Profile (previous scores, test dates, target) | localStorage `cc.profile` | `saveProfile` |
| Practice time per day | localStorage `cc.days` | `addActivity` |
| Vocabulary review state, one record per word | localStorage `cc.srs` | `saveSrs` |
| Exam in progress | localStorage `cc.exam` | `src/screens/Exam.tsx` |
| Attempts (answers, text, transcript, measurements, feedback) | IndexedDB `attempts` | `saveAttempt`, `updateAttempt`, `deleteAttempt` |
| Generated practice content | IndexedDB `generated` | `addGenerated`, `removeGenerated` |
| Speaking recordings (audio) | IndexedDB `rec:<attempt id>` | `saveAttempt` |

Every change already goes through the nine functions above. That is the one place where sending to the server is added; screens do not change.

## What is proposed

### 1. Sign-in

- "Sign in with Google" on the website, using Google Identity Services. The browser gets an ID token from Google; the server checks its signature and reads the Google user id, e-mail and name. Only the basic scopes (`openid email profile`) are asked for, so Google needs no app review.
- The server then gives the browser its own session token (a random string; the server stores only its hash). No cookies, so it works across the two addresses (website and API).
- A visitor who has not signed in can use the whole app. The device gets a random id on first visit, and everything is sent under that id. On sign-in, that device and its history are attached to the account. (Decision 1 below: the alternative is to require sign-in before any use.)

### 2. What is sent

Two things for every change:

- **An event**: one row in an append-only log, never edited. This is what monitoring reads. Fields: event id (made on the device, so a retry cannot create a duplicate), user id or device id, device time, server time, type, content id, small JSON payload. Types: app opened, screen opened, attempt saved, feedback received, attempt deleted, vocabulary card reviewed, exam started, exam finished, content generated, settings changed, profile saved, AI call failed, app error.
- **The current record**: the latest version of the thing that changed (an attempt, a vocabulary card, the profile, a generated item). This is what a second device downloads.

Not sent:

- **The user's AI keys.** They stay on the device, as the export file already does by default. A second device asks for the key again. (Decision 3.)
- **Audio recordings, in the first version.** Everything about a speaking attempt is sent (transcript, measurements, feedback, length); the audio stays on the device where it was recorded, and other devices show the attempt without a play button. (Decision 2 explains why.)

### 3. Sync

- The app stays local-first: every change is saved on the device first, exactly as now, and also put in an outbox. The outbox is sent in batches (when something is waiting, when the tab is hidden, when the network comes back). The app works offline as it does today.
- **First sign-in on a device that already has data:** the app downloads the account's records and merges, never overwrites. Attempts and generated items have unique ids, so the result is the union of both sides. Records only the device has are uploaded.
- **Two devices changing the same record:** the later change wins, per record. Deleting leaves a marker so a deleted attempt does not come back from another device. Practice time is kept per device and per day and added up, so two devices never cancel each other.
- **Sign-out** leaves the data on the device. Settings gets "Delete my account and data", which removes everything on the server. Google Play requires this for apps with accounts.

### 4. Monitoring

The server answers the owner's questions straight from SQL:

- People: new, active per day, week and month, returning after 1, 7 and 30 days, signed in or anonymous, website or Android, app version.
- Use: attempts per skill and task per day, minutes practised, exams started and finished, vocabulary reviews, content generated.
- Health: AI call failures by model and error, app errors by screen and version, attempts that never got feedback, sync failures.
- One person: their full history in order, to answer a support request.

First as a protected address that returns the numbers (same pattern as `namayesh-stats`: a secret key in the URL); later a small dashboard page.

### 5. Where it runs

| Option | Free limits it relies on | What happens past the limit | Fit |
|---|---|---|---|
| **Cloudflare Workers + D1** (recommended) | 100,000 requests a day; D1: 100,000 rows written and 5 million rows read a day, 5 GB in total, 500 MB per database | Requests fail until 00:00 UTC. Nothing is billed, and the free plan needs no card | SQL for monitoring; the API and database are in one place; `namayesh-stats` in this workspace is already written for it |
| Turso (database) behind a Cloudflare Worker | Turso: 5 GB, 500 million row reads and 10 million row writes a month | Queries are blocked; no bill on the free plan | About three times the write allowance, but two services to run and it shares the Opptrak account's allowance. A possible later move, since both are SQLite |
| Firebase (Auth + Firestore, Spark plan) | 20,000 writes and 50,000 reads a day, 1 GiB | Refused until the next day; no bill on Spark | Least code for sign-in and sync, but a fifth of the writes, and monitoring questions need a paid export to answer well |
| Supabase (free plan) | 500 MB Postgres | Free projects pause when unused | Good SQL and built-in Google sign-in; the pausing and the small database make it the weakest fit. Its limits could not be fully confirmed |

Capacity of the recommended option: one change costs about two to four row writes (the event, the record, their indexes). At roughly 100 row writes per active person per day, the free plan carries about 1,000 active people a day. Past that, writes fail and the app keeps them in the outbox; nothing is billed. The next step up is Cloudflare's paid Workers plan, which is a spend the owner would have to approve at that point.

Recordings are the reason they are left out of the first version: audio needs object storage (Cloudflare R2, 10 GB free). R2 bills for use above the free amount instead of refusing it, and needs billing set up on the account. That conflicts with the rule that nothing may cost money unless the server itself enforces a hard cap. At about 0.5 MB per recording, 10 GB is about 20,000 recordings.

The limits above were read from the providers' pages on 2026-12-13 and must be read again on the day of deployment.

### 6. Wording and store listing

Sending data makes these statements false; they change in the same release that first sends anything:

- Home: "Everything stays on this device."
- Settings: "Recordings stay on the device." (still true for audio in the first version; the rest of the sentence changes)
- The comment at the top of `src/lib/store.ts`, `README.md`, `docs/APP-DESIGN.md`.
- A privacy policy page on the website: what is collected, why, how to delete it.
- Google Play data-safety form, when the Android app gets this: it now collects name, e-mail, user id, app activity and user content; data is encrypted in transit; deletion can be requested.

### 7. Build order

Each step can ship on its own. Website first.

1. **Server and event log.** Worker, database tables, the address that accepts events, the outbox in the app, events from the nine store functions plus screen opens and errors, the numbers address for the owner, new wording and privacy page. After this step monitoring works for every visitor.
2. **Sign in with Google.** Button, token check, sessions, account section in Settings, attaching the device's history to the account.
3. **Sync.** Upload and download of records, the merge on first sign-in, restore on a new device, delete account.
4. **Dashboard page** for the owner.
5. **Android app.** The same code already runs there; it needs native Google sign-in, the Play data-safety update and a new build for the closed testing track.
6. **Recordings**, if decided.

Steps 1 to 3 need two things only the owner can do: create a Cloudflare account (free, no card) and sign in to it once with `npx wrangler login`; create an OAuth client id in Google Cloud Console (free, no billing account) with `https://celpipcoach.vercel.app` (the site's address since 14 December 2026) as the allowed origin.

## Decisions for the owner

1. **Use without signing in?** Recommended: yes, anonymous use is allowed and still recorded under a device id; sign-in adds the account. The alternative, sign-in before any use, gives cleaner data and loses visitors at the door.
2. **Recordings.** Recommended: stay on the device for now. The alternative needs R2 with billing set up and a hard cap enforced by the server.
3. **AI keys.** Recommended: never sent. The alternative, syncing them, means storing people's keys on the server.
4. **Cloudflare Workers + D1** as the server, and creating the Cloudflare account and the Google OAuth client.
5. **Android.** Recommended: after the website (step 5). The alternative is to hold the website until both are ready.

## Sources

- Cloudflare D1 pricing and limits: https://developers.cloudflare.com/d1/platform/pricing/ and https://developers.cloudflare.com/d1/platform/limits/
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing
- Turso pricing: https://turso.tech/pricing
- Firebase pricing: https://firebase.google.com/pricing
