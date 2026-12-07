# App design

One codebase: a React + TypeScript web app (installable PWA) wrapped with Capacitor for the Android APK.
No backend. All data stays on the device. AI calls go straight from the app to the provider with the user's
own API key.

## Principles taken from the research

1. **Start from the last attempt.** Onboarding asks for the previous four scores and the test date; the plan
   weights the weakest skill.
2. **Diagnose by cell, not by number.** Speaking is 8 tasks × 4 dimensions, Writing is 2 × 4. Listening and
   Reading errors are logged by part, question type and trap type.
3. **Measure delivery, then explain it.** Pauses, speech rate and pitch range are computed on the device from
   the recording. The audio model receives the recording plus those numbers and must quote evidence.
4. **Ranges, not single levels.** Every AI estimate is shown as a band with the reason it is not higher.
5. **Structure yes, sentences no.** The app teaches moves per task and flags sentences the user reuses across
   different prompts.
6. **Same prompt again.** After feedback the default action is "redo this prompt with one target".
7. **Exact simulation.** Timers, single play, hidden spoken questions in Listening 1–3, no going back.
8. **Original content only.** Nothing is copied from official tests. The app links out to them.

## Modes

| Mode | Time | What it does |
|---|---|---|
| Quick | 5 min | One of: a speaking task with feedback, a vocabulary round, a listening part, a writing micro-drill. Chosen from the weakest logged cell. |
| Section | 15–30 min | One full part or task set of the user's choice, real timers, review afterwards. |
| Exam | up to 3 h | Full test in order (Listening → Reading → Writing → Speaking) or one full section. No pause, no back, optional unscored duplicate part. |
| Drive | any | Audio only, no screen interaction: listening with spoken questions and spoken answers, speaking prompts recorded for later review, vocabulary pause-and-reveal, shadowing. |

## Screens

- **Home**: streak, minutes this week, readiness per skill, the four mode buttons, "next best action".
- **Speaking**: task picker → prep timer → record → local metrics → AI feedback → redo loop. History per task.
- **Writing**: task picker → exam editor (timer, word count, spell check without autocorrect) → AI feedback in the
  four dimensions with strengths / weaknesses / solutions → personal error log. Drills: specificity rewrite,
  register switch.
- **Listening**: part picker → exact flow → review with transcript, error tagging.
- **Reading**: part picker → per-part timer → review.
- **Vocabulary**: paraphrase pairs, idioms, phrasal verbs, stance scale, collocations, feeling words; spaced
  repetition.
- **Coach**: grid of weakest cells, trend of measured speaking metrics, repeated-sentence warnings, error log.
- **Playbook**: the strategy from `CELPIP-12-PLAYBOOK.md`, per task.
- **Settings**: API keys and models, generation, data export/import, links to official material.

## Content

| Source | What | Needs a key |
|---|---|---|
| Bundled | Original listening tests with pre-generated audio (Kokoro voices), reading tests, speaking prompts for all 8 tasks, writing prompts, vocabulary decks | No |
| Generated on demand | New listening and reading parts, prompts and scenes, written to the specs in `docs/research/04` §10, then checked by a second "blind solver" pass that must reproduce the answer key; items that fail are discarded | Yes |
| Official | Links to the two free official practice tests, webinars and the Score Comparison Chart | No |

Pictures for Speaking Tasks 3, 4 and 8 are composed scenes shipped with the app; with a key the app can also
generate an illustration from the scene description.

## AI pipeline

Speaking response (about 90 s of audio):

```
recording ─► L0 on-device metrics: pauses (count, longest, >1 s), phonation ratio, pitch range, loudness
          ─► L1 verbatim transcript (gemini-3.5-transcribe) → words/min, fillers, repeated words
          ─► L3 rater (gemini-4-hydrogen): audio + transcript + L0/L1 numbers + rubric in our own words
                 → JSON: band per dimension, evidence quotes, completeness checks, three priorities,
                   an upgraded version of the user's own answer, one target for the redo
```

Writing response: `claude-opus-5-5` if an Anthropic key is present, otherwise `gemini-4-hydrogen`; structured
output; four dimensions and their factors; line-level edits; errors appended to the personal log.

Without any key the app still runs every timer, recording, local metric, self-review checklist, bundled test
and vocabulary deck. AI feedback and unlimited generation need a Gemini key.

| Function | Model (changeable in Settings) |
|---|---|
| Transcript | `gemini-3.5-transcribe` |
| Speaking rater, generation fallback | `gemini-4-hydrogen` |
| Text-to-speech for generated listening | `gemini-3.8-flash-tts` |
| Writing evaluation, content generation | `claude-opus-5-5`, else `gemini-4-hydrogen` |

Not in this version: Azure pronunciation assessment (word and phoneme scores), word-level timestamps for
mid-clause pause detection, a native Android foreground service for background audio.

## Data

IndexedDB: attempts (with audio blobs), generated content, cached audio. localStorage: settings, profile,
streak, spaced-repetition state. Export and import as one JSON file (without audio).

## Honest limits

- AI levels are estimates. Only CELPIP raters assign levels.
- Bundled Listening and Reading sit at official-sample difficulty or above; nobody has independently verified
  any third-party material against the live test, including this.
- On Gemini's free tier, submitted recordings are used to improve Google products. The paid tier is not.
- In-car speaking practice is recorded through whatever microphone Android selects; Bluetooth car microphones
  degrade quality, so those attempts are marked low-confidence.
