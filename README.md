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
| Drive mode | Audio only: listening, speaking, vocabulary, shadowing |
| Coach | Weak cells per task and dimension, error log, readiness, next actions |
| Generator | New listening, reading, speaking and writing items on demand; listening and reading items are kept only if a second model reproduces the whole answer key without seeing it |

Research and design notes: `docs/CELPIP-12-PLAYBOOK.md`, `docs/APP-DESIGN.md`, `docs/API-NOTES.md`, `docs/research/`.

## AI keys

The app has no server. AI features use keys you enter in Settings; they are stored on the device only.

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

The workflow in `.github/workflows/pages.yml` builds and deploys it to GitHub Pages on every push. It pushes the build to the `gh-pages` branch. Live at https://behradmoeini.github.io/celpip-app/

## Build the Android app

Needs JDK 17+ and the Android SDK (platform 35).

```
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
# android/app/build/outputs/apk/debug/app-debug.apk
```

A built copy is kept at `release/CELPIP-Coach.apk`. Builds are signed with `android/app/sideload.keystore`, a fixed sideload key kept in the repository so that a new build installs over the old one without losing data. It is not a Play Store release key.

On the phone: open the APK, allow installation from that source, and grant the microphone permission on the first recording. In Android the export button opens the share sheet with a backup file.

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
- Speaking and writing bands are AI estimates given as ranges. They are calibrated against the published CELPIP level descriptors, not against official ratings.
