# CELPIP Coach

Practice app for CELPIP-General aimed at level 12 in all four skills. One codebase: a web app (PWA, works on a laptop) and an Android app (Capacitor).

All content is original. Nothing is copied from official CELPIP materials. Level estimates are practice estimates, not official scores.

## What is in it

| Area | Content |
|---|---|
| Listening | 3 full sets (18 parts, 114 questions), bundled audio with several voices, questions after the audio, real timers |
| Reading | 3 full sets (12 parts, 114 items), real timers per part |
| Speaking | 128 prompts over the 8 tasks, timed, recorded, measured on the device, rated from the audio by Gemini |
| Writing | 48 prompts over the 2 tasks, timer and word count, rated on the four CELPIP dimensions |
| Vocabulary | 330 items in 7 decks, spaced repetition |
| Shadowing | 80 model sentences |
| Exam mode | Full test or one section, test order, no pause, no replay |
| Drive mode | Audio only: listening, speaking, vocabulary, shadowing. Android app only; the website does not show it |
| Coach | Weak cells per task and dimension, error log, readiness, next actions |
| Generator | New listening, reading, speaking and writing items on demand; listening and reading items are kept only if a second model reproduces the whole answer key without seeing it |

Research and design notes: `docs/CELPIP-12-PLAYBOOK.md`, `docs/APP-DESIGN.md`, `docs/API-NOTES.md`, `docs/research/`.

## Look and first run

The screens follow the layout of the computer-delivered test so that the real thing feels familiar: one white panel with a
grey title strip (title on the left, time remaining and NEXT on the right), blue instruction lines, the text to read on grey
and the answers on pale blue, a grey box for Playing, Preparation Time and Recording, and BACK in the strip at the bottom.
Only the layout is followed. No official text, question, recording, picture or logo is used anywhere, and instructions are in
the app's own words. The font is Fira Sans (SIL Open Font License), bundled with the app.

Everything can be looked at without an account: a visitor's home page (`src/screens/Landing.tsx`) shows what the site has,
with one open sample question, and every section, the coach and the playbook open normally. Signing in is asked for when
something starts (a part, a task, an exam, a vocabulary round, shadowing): the real screen is shown blurred with the sign-in
card over it, and the test starts after signing in (`src/ui/gate.tsx`). The Android app also offers "Continue without an
account" there, because Google sign-in does not work inside it. This is a prompt, not protection: the content is in the
bundle. The pictures in `public/tour/` are screenshots of the app; retake them if those screens change.

After signing in, the home page asks once (`src/lib/firstRun.ts`) for a Gemini API key if none is set (with a link to
Google AI Studio; declining shows what will be missing), then for the scores from the last test. `#/setup` shows the key page again later.

## AI keys

AI features use keys you enter in Settings. They are stored on the device only and are never part of an account or its online copy.

Separately from accounts, the website can report what people do in it to a small activity server (`server-events/`, Cloudflare Worker + D1): which screens
they open, attempts and their results, settings, errors. It is on only when the build has `VITE_SYNC_URL`; see
`server-events/README.md` and `docs/SERVER-SYNC.md`. Recordings and the text people write are not sent. The Android app
sends nothing yet.

- Gemini key (required for speaking feedback, transcription, HD voices, images): https://aistudio.google.com/apikey
- Anthropic key (optional; used for writing feedback and item generation when present): https://console.anthropic.com/

Without keys everything except AI feedback and generation works.

## Run the web app

```
npm install
npm run dev        # development
npm run build      # production build in dist/
npm run preview    # serve dist/
```

`dist/` is a static site and can be hosted anywhere. Microphone access needs HTTPS or localhost.

Live at https://celpipcoach.vercel.app. It is the Vercel project `celpip-coach`, connected to this repository: Vercel builds every push to `claude/selfie-prep-program-9lavnl` with the settings in `vercel.json` (Hobby plan, no cost; `celpip-coach.vercel.app` itself belongs to someone else's project).

Until 14 December 2026 the site was on GitHub Pages (https://behradmoeini.github.io/celpip-app/). `.github/workflows/pages.yml` still deploys the same build there, only so that Android apps installed before the move update once and learn the new address (`SITE` in `src/lib/update.ts`); a browser at the old address sees a "moved" notice. Practice saved in a browser belongs to the address it was saved at, so it does not move by itself: signing in at both addresses carries it over.

## Build the Android app

Needs JDK 21 and the Android SDK (platform 36).

```
npm run build
npx cap sync android
cd android && ./gradlew assembleSideloadDebug
# android/app/build/outputs/apk/sideload/debug/app-sideload-debug.apk
```

The Android project has two product flavors: `sideload` (this APK, self-updating) and `play` (Google Play, below).

A built copy is kept at `release/CELPIP-Coach.apk`. Builds are signed with `android/app/sideload.keystore`, a fixed sideload key kept in the repository so that a new build installs over the old one without losing data. It is not a Play Store release key.

On the phone: open the APK, allow installation from that source, and grant the microphone permission on the first recording. In Android the export button opens the share sheet with a backup file.

## Updates

The app updates itself from the website. Each build writes `dist/version.json` (build id, Android versionCode, what changed, SHA-256 of every file) and the deploy workflow publishes it with the site and `release/CELPIP-Coach.apk`.

- Android, same versionCode: changed files download in the background (unchanged files, including the audio, are reused from the installed app) and the new build starts the next time the app is opened. A build that fails to start is rolled back automatically.
- Android, higher versionCode (native code or plugins changed): the app offers the new APK, downloads it and opens the Android installer. Android requires the user to confirm the install.
- Web: the service worker loads the new files; the app offers a reload.

To ship a web-only change: rewrite `release-notes.md` (see What's new), commit and push. To ship a native change: raise `versionCode` in `android/app/build.gradle`, build the APK, copy it to `release/CELPIP-Coach.apk`, commit and push.

## What's new

`release-notes.md` tells people what an update changed. Rewrite it with every update (do not add to the old lines):

- 1 to 5 lines, each starting with `- `, at most 120 characters, in plain English. Say what the person notices, nothing technical. For something tiny one line is enough, but say where: `- Small bug fixes in listening.`
- The lines are built into every version. After an update, however it arrived, the first open shows them once (`src/lib/whatsNew.ts`); a deploy with the same lines shows nothing again. They are also in `version.json`, so the "new version" banner shows them before updating.
- Put the same lines in Google Play's "What's new" field when uploading the bundle.

If the app's source changed and the lines did not, the release stops before anything is built (`npm run check:notes`, `scripts/release-notes.mjs`): on Vercel and in the Pages workflow (compared with the live `version.json`), and at the start of `npm run android:play` (also compared with the last bundle built on this computer, remembered in the local git ref `refs/play-builds/<versionCode>`). `npm run test:notes` tests both.

## Google Play build

A separate build of the same app for Google Play: versionCode 5, versionName 1.3, minSdk 24 (Play automatic protection needs it; the sideload APK keeps 23), targetSdk 36. It does not update itself (no `REQUEST_INSTALL_PACKAGES`, no APK download, no background web updates, no `version.json`); Play delivers updates. It shows AdMob ads; the web build and the sideload APK have none.

```
npm run android:play
# = the release-notes.md check, vite build --mode play, npx cap sync android, ./gradlew bundlePlayRelease
# copies the signed bundle to release/play/CELPIP-Coach-play.aab (git-ignored)
```

- The switch is `VITE_PLAY=1` from `.env.play` (Vite mode `play`) plus the `play` Gradle flavor (`android/app/src/play/AndroidManifest.xml`).
- Ad IDs: `.env.play` holds Google's test IDs. Put the real ones in `.env.play.local` (git-ignored): `VITE_ADMOB_APP_ID` (the app ID, `ca-app-pub-…~…`; Gradle reads it into the manifest, or pass `-PadmobAppId=…`), `VITE_ADMOB_BANNER_ID`, `VITE_ADMOB_INTERSTITIAL_ID`. Rebuild after changing them.
- Ads: an adaptive banner at the bottom of the home and menu screens; an interstitial at most every 4 minutes, only when going back to a menu screen after a practice attempt. Never during a timed part, while audio plays or while recording, and never in exam or drive mode. Google's consent form (UMP) runs before any ad loads; Settings shows "Privacy options" when it is required. If ads fail to load, the app works as usual.
- Signing: the upload key lives in `~/.play-upload-keys/` (`celpip-coach-upload.properties` with `storeFile`, `storePassword`, `keyAlias`, `keyPassword`), never in this repository. Another path can be given with `-PplayUploadProperties=…` or `PLAY_UPLOAD_PROPERTIES`.
- Each Play release needs a higher `versionCode` in the `play` flavor in `android/app/build.gradle`.
- A universal APK for testing: `java -jar bundletool-all.jar build-apks --mode=universal --bundle=release/play/CELPIP-Coach-play.aab --output=play.apks` (add `--ks …` to sign it with the upload key).

## Accounts and sync

The website asks for an account when a test starts; the Android app also works without one, with all data on the device. Signing in (Account page) also keeps attempts, feedback, profile, vocabulary progress, generated content and settings in the user's account, so they follow the user to another device. API keys, recordings and cached audio stay on the device.

- Service: `server/`, deployed as the Vercel project `celpip-coach-api` (https://celpip-coach-api.vercel.app). One endpoint, `POST /api/rpc` with `{ op, ... }`; one private JSON document per user in a private Vercel Blob store (`celpip-coach-users`).
- Sign-in is email and password. Passwords are hashed with scrypt; sessions are signed tokens kept in the app; a password change ends other sessions. The service sends no email and does not verify addresses, so a forgotten password is reset with the recovery code shown at sign-up.
- Sync (`src/lib/account.ts`, `src/lib/merge.ts`): the device copy is merged with the account copy when the app opens, when it returns to the foreground and shortly after a change. Attempts are merged by id (newest version wins, deletions are remembered), vocabulary cards by last review, practice time per day by the larger value, settings and profile by last change. Writes to the server are conditional on the version read, so two devices cannot overwrite each other.
- Google sign-in: on since 13 December 2026. The button appears in the web app because the Vercel project `celpip-coach-api` has a `GOOGLE_CLIENT_ID` environment variable (Production and Preview). The client ID is the "CELPIP Coach website" client (type "Web application") in the Google Cloud project "CELPIP Coach" (`celpip-coach-517704`), with `https://celpipcoach.vercel.app` as its only authorized JavaScript origin. The consent screen is External, published ("In production"), and asks only for the basic sign-in details, so Google needs no review and nothing is billed. To let another address use it, add the origin to that client; after changing the variable, redeploy the service. It does not work inside the Android app (Google blocks sign-in in embedded web views).
- Deploying the service: `cd server && vercel deploy --prod`, or deploy the repository's `server/` directory to the project from the Vercel dashboard. The project is not connected to Git, so a push does not redeploy it.

```
npm run test:api      # the service, against a local copy with folder storage
npm run test:merge    # 3000 random merges: order-independent, idempotent, deletions win
npm run test:sync     # two browser profiles against a local service (needs Playwright)
node server/test/api.test.mjs https://celpip-coach-api.vercel.app   # the deployed service; also the "Account service check" workflow
```

Limits: the Vercel Hobby plan is for non-commercial use and its Blob store has monthly caps on storage and operations; request limiting is per server instance, so it slows abuse but is not a hard guarantee; an account copy is limited to about 3.5 MB.

## Content tools

```
npm run validate                       # schema and consistency checks on src/content/seed
node scripts/blind-export.mjs export <dir>   # export items without keys for an independent solver
node scripts/blind-export.mjs check <answers.json>
cd scripts/audio && npm install && node build-audio.mjs   # rebuild bundled listening audio (Kokoro TTS, needs ffmpeg)
cd scripts/audio && node verify-audio.mjs                 # transcribe the audio with Whisper and compare it with the scripts
```

## Known limits

- As of the first build, the Gemini and Claude calls (transcription, speaking and writing rating, generation, HD voices, images) were not run against the live APIs. The Gemini request shapes are checked at compile time against the SDK types (`src/lib/ai.contract.ts`). Use the Test buttons in Settings first.
- The Android build was not run on a device or emulator. The same web code was tested in desktop Chromium.
- After the screens were restyled like the computer-delivered test (14 December 2026), sign-up, the key set-up and sync were checked by hand in a browser against a local copy of the service. `scripts/test/sync.e2e.cjs` covers this and was run on 24 December 2026.
- Accounts and sync were tested in desktop Chromium against a local copy of the service, and the deployed service was tested from GitHub Actions. They were not run inside the Android app, and a real Google sign-in has not been run yet: the button was only checked to load on the live site with the real client ID.
- Speaking and writing bands are AI estimates given as ranges. They are calibrated against the published CELPIP level descriptors, not against official ratings.
