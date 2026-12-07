# 06 — AI and technology survey for the CELPIP prep app

**Date of survey: 2026-12-03.** All prices are USD list prices read on that date. Vendors change prices and retire models often (several changes are already scheduled for January and February 2027, see section 0), so re-check before committing.

**How to read the confidence labels**

| Label | Meaning |
|---|---|
| **[verified]** | Read directly on the vendor's official page, or produced by a live check I ran today (for example a CORS preflight request). |
| **[search]** | Taken from a web-search summary or a third-party page. Not read on the vendor's own page. |
| **[estimate]** | My arithmetic or engineering judgement. Not a vendor figure and not measured. |
| **not confirmed** | I could not establish it. Treat as unknown. |

No API keys were available, so nothing here was tested with real audio. Latency figures in particular are estimates, and the claim that any model can judge *your* speech well has to be proven with your own recordings (section F gives a method).

---

## 0. What changed recently (things a stale mental model gets wrong)

| Area | Current state on 2026-12-03 | Source |
|---|---|---|
| Google model line-up | Gemini 4 family: `gemini-4-carbon`, `gemini-4-neon`, `gemini-4-hydrogen`; `gemini-4-argon` is deprecated and reroutes to Carbon from 2026-12-15. Flash line: `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`. The Gemini 4 models and Flash-Lite list audio input [verified]; audio input on 3.8 / 3.6 Flash was not separately checked. | https://ai.google.dev/gemini-api/docs/models |
| Gemini price change | `gemini-3.8-flash`, `gemini-3.6-flash` and the 3.8 TTS models **double in price on 2027-01-01**. [verified] | https://ai.google.dev/gemini-api/docs/pricing |
| Gemini speech-to-text | A dedicated STT model exists: `gemini-3.5-transcribe` (word timestamps, verbatim mode). [verified] | https://ai.google.dev/gemini-api/docs/models/gemini-3.5-transcribe |
| Gemini API keys | Unrestricted keys are rejected. A key must be restricted (for example "Gemini API only"). [verified] | https://ai.google.dev/gemini-api/docs/api-key |
| OpenAI text-to-speech | `tts-1`, `tts-1-hd`, `gpt-4o-mini-tts` are deprecated and **shut down 2027-01-06**. The stated replacement is `gpt-realtime-2.1-mini` on the Realtime API, which is a different workflow, not a drop-in. [verified] | https://developers.openai.com/api/docs/guides/text-to-speech |
| OpenAI speech-to-text | `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe` are deprecated and **shut down 2027-02-26**. Replacement `gpt-transcribe` does not document word timestamps; OpenAI's own guide still points to `whisper-1` for those. [verified] | https://developers.openai.com/api/docs/guides/transcription |
| OpenAI audio chat | Audio input is on **Chat Completions only** with `gpt-audio-1.5`. The Responses API documents text and image input only. [verified] | https://developers.openai.com/api/docs/guides/audio-chat-completions |
| OpenAI text models | Current: `gpt-6.2-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`. [verified] | https://developers.openai.com/api/docs/models |
| Anthropic models | Current: `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`, `claude-fable-5-2`. [verified] | https://platform.claude.com/docs/en/about-claude/pricing |
| Azure content assessment | The built-in content/topic assessment is **retired** from Speech SDK 1.46.0 onward. Microsoft now tells you to send the transcript to a chat model instead. [verified] | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment |
| Capacitor | Latest is **Capacitor 9.0.0** (minSdk 26, target API 37 / Android 17, Node 24+). [verified] | https://capacitorjs.com/docs/updating/9-0 |
| MediaRecorder | Chrome, Chrome for Android and Android WebView can record to MP4 (AAC) since version 126, in addition to WebM/Opus. [verified] | https://chromestatus.com/feature/5163469011943424 |

---

## A. Speaking evaluation from audio

### A.0 What the exam rates

CELPIP Speaking is rated on four dimensions: Content/Coherence, Vocabulary, Listenability, Task Fulfillment. Listenability is the delivery dimension: rhythm, pronunciation, intonation, pauses, interjections, self-correction, plus grammar and sentence variety. Each performance is rated by at least three human raters. [search — celpip.ca returned HTTP 403 to automated access, so this comes from search summaries of the CELPIP Performance Standards PDF and study packs; confirm against research docs 01–05.]

Consequence for design: only Listenability needs the audio. The other three dimensions can be judged from an accurate verbatim transcript. That split drives the architecture in A.4.

### A.1 Audio-native LLMs

#### Which APIs accept recorded audio

| Provider / model | Audio in? | How | Limits | Structured JSON | Browser-direct with user key | Source |
|---|---|---|---|---|---|---|
| **Google `gemini-4-hydrogen`** (also Carbon, Neon, 3.5 Flash-Lite; 3.8 / 3.6 Flash not separately checked) | Yes | Inline base64 (request ≤ 20 MB) or Files API. Accepts WAV, MP3, AAC, OGG, FLAC, M4A, **WebM**, Opus. | 9.5 h of audio per prompt; audio downsampled to 16 kbps, mixed to mono; **32 tokens per second** of audio. | Yes (`response_format` with JSON Schema; the audio guide itself shows audio + structured output). | **Yes.** Preflight with `x-goog-api-key` returned `access-control-allow-origin` for a foreign origin on `generateContent`, `interactions` and the Files upload endpoint. The JS SDK README lists "Browser: supported, with an API key". | [verified] https://ai.google.dev/gemini-api/docs/audio , https://ai.google.dev/gemini-api/docs/structured-output |
| **OpenAI `gpt-audio-1.5`** | Yes | Chat Completions, `input_audio` content part (docs example uses WAV base64). | 128k context, 16,384 output tokens. Audio in = 1 token per 100 ms. | `structured_outputs` is **not** in the model's feature list (only streaming, function calling). Use a function call to get JSON. | **Yes.** `api.openai.com` answers preflight with `access-control-allow-origin`. SDK needs `dangerouslyAllowBrowser: true`. | [verified] https://developers.openai.com/api/docs/models/gpt-audio-1.5 |
| OpenAI `gpt-realtime-2.1` / `-mini`, `gpt-live-1.1` | Yes (streaming sessions) | WebRTC / WebSocket. Designed for live conversation, awkward for scoring a finished recording. | — | Not confirmed | WebRTC is the documented browser path. | [verified] https://developers.openai.com/api/docs/guides/audio |
| **Mistral `voxtral-small-latest`** | Yes | Audio in chat completions. | Docs warn MP3 can be partly unread and recommend WAV at 8 or 16 kHz. | Not confirmed for audio requests | **Yes** (preflight returns `access-control-allow-origin: *`). | [verified] https://docs.mistral.ai/ (Studio → Audio in chat completions) |
| Alibaba Qwen3.5-Omni (Flash / Plus) | Yes | Model Studio (DashScope) | not confirmed | not confirmed | not confirmed | [search] https://www.alibabacloud.com/help/en/model-studio/qwen-omni |
| **Anthropic Claude** | **No** | The Claude API documentation index has no audio, speech or voice input page; models are text + image (+ PDF) in. Use Claude on transcripts only. | — | Yes (text) | Yes (text), see D | [verified by absence] https://platform.claude.com/llms.txt |

#### Price of audio input

| Model | Input price | Output price | Free tier | Source |
|---|---|---|---|---|
| `gemini-4-hydrogen` | $1.50 / 1M tokens (one rate for all modalities) | $7.50 / 1M (thinking tokens billed) | Yes, free of charge; content is used to improve Google products on the free tier | [verified] pricing page |
| `gemini-3.8-flash` | $0.75 / 1M until 2026-12-31, **$1.50 from 2027-01-01** | $3.75, then **$7.50** | Yes | [verified] |
| `gemini-3.5-flash-lite` | $0.30 / 1M (text/image/video/audio) | $2.50 / 1M | Yes | [verified] |
| `gemini-4-neon` / `gemini-4-carbon` | $3.00 / $4.00 per 1M | $15.00 / $20.00 per 1M | No free tier | [verified] |
| `gpt-audio-1.5` | Audio $32 / 1M tokens, text $2.50 / 1M | Text $10 / 1M, audio $64 / 1M | None | [verified] https://developers.openai.com/api/docs/pricing |
| `gpt-realtime-2.1-mini` | Audio $10 / 1M, text $0.60 / 1M | Text $2.40 / 1M, audio $20 / 1M | None | [verified] |
| `voxtral-small` | $0.004 per audio minute | $0.30 / 1M | not confirmed | [verified] https://mistral.ai/pricing/api/ |

Per audio minute [estimate from the token rates above]: Gemini 4 Hydrogen ≈ $0.0029/min (1,920 tokens); Gemini 3.5 Flash-Lite ≈ $0.0006/min; `gpt-audio-1.5` ≈ $0.019/min (600 tokens).

Free-tier rate limits for Gemini are not published as numbers any more. The rate-limits page says to view them per project in AI Studio. **not confirmed**: the exact requests-per-day you would get.

#### How reliable are LLMs at judging delivery from audio?

Short answer: they are useful for description and for content-level rating, and **unreliable as the sole judge of pronunciation and prosody**. The published evidence is consistent on this.

| Finding | Study |
|---|---|
| Zero-shot Qwen2-Audio on 5,000 Speechocean762 utterances: scores for accuracy, fluency, prosody, completeness agree with humans "within ±2", but the model **over-predicts scores for low-quality speech and lacks precision in error detection**. | Parikh et al., 2026-01, https://arxiv.org/abs/2601.16230 [verified abstract] |
| Three audio-capable LLMs on 1,800 L2-Arctic utterances: **39.6% of cells contained coherent-sounding reasoning that supported a wrong rating**, against 15.8% where the reasoning supported a correct one. Phoneme-level feedback collapsed to a fixed list of "typical L2 difficulty" sounds regardless of the speaker's first language or the evidence. Giving the model a *measured* feature helped only for the matching dimension: textual F0 range raised pitch-variation grounding from 0.18–0.19 to 0.45–0.62. | Wang & Sun, 2026-06, https://arxiv.org/abs/2606.15325 [verified abstract] |
| Fine-tuned multimodal models do much better than zero-shot and are competitive at word and sentence level; phoneme level stays hard. Pearson ≈ 0.9 but Spearman only ≈ 0.6. | Wang et al., 2025-09, https://arxiv.org/abs/2509.15701 [verified abstract] |
| Multimodal LLMs beat earlier systems on content and language use; **delivery is the hard aspect** and needs speech-first training. | Fang et al., 2025-08, https://arxiv.org/abs/2508.12591 [verified abstract] |
| Gemini 2.5 Flash given dialogue audio, 0/5/10-shot, 11 rating scales: with 10-shot calibration it approached human–human agreement where humans agreed moderately (ICC .69–.79). Where humans agreed very strongly (ICC > .90), Gemini–human agreement was poor. Word error rate had no significant effect, which the authors read as Gemini using audio features beyond the words. Possible bias for one of ten learner nationalities. | Cooper & Gayed, preprint 2026-08, https://doi.org/10.21203/rs.3.rs-10575517/v1 [verified abstract] |
| A deterministic speech-timing composite (pauses, rate) alone reached ρ = 0.764 against consensus human fluency ratings; blended with one text-LLM fluency judgement, ρ = 0.818, better than 81% of 80 individual trained raters. Writing pause positions into the prompt did not beat giving aggregate pause statistics. | Uehara, 2026-06, https://arxiv.org/abs/2608.26137 [verified abstract; single-author preprint] |

What this means for the app:

1. **Measure delivery, do not ask the model to guess it.** Pause and rate statistics computed from the signal carry most of the fluency signal on their own.
2. **Feed measurements to the LLM as evidence.** A model given a measured F0 range comments on intonation far more accurately than one asked to listen.
3. **Do not trust LLM phoneme-level claims.** Use a dedicated pronunciation engine for "which sound was wrong".
4. **Expect leniency.** Zero-shot models over-score weak speech. Anchor with level-labelled examples (section F).

### A.2 Dedicated pronunciation and fluency APIs

| Service | Unscripted (free speech)? | Scores returned | Word / phoneme detail | Prosody | Max audio | en-CA | Price | Browser | Source |
|---|---|---|---|---|---|---|---|---|---|
| **Azure AI Speech — Pronunciation Assessment** | Yes (omit `ReferenceText`) | Accuracy, Fluency, Prosody, overall PronScore. Completeness is scripted-only. | Word, syllable, phoneme scores. Phoneme names and syllable groups only for `en-US`. | `ProsodyScore` (stress, intonation, speed, rhythm). **`en-US` locale only.** | REST short-audio: 30 s for assessment. Longer audio: Speech SDK continuous mode (no fixed cap stated). | Supported for assessment (33 locales), **but without prosody or phoneme names** | Same as speech-to-text: **$1.00 / audio hour**, plus **$0.30 / hour** for the prosody add-on (Canada Central retail API). Free F0: 5 audio hours / month. Whether F0 covers the prosody add-on: not confirmed. | JS Speech SDK runs in browsers over WebSocket; REST preflight returned `access-control-allow-origin: *` | [verified] https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment , https://prices.azure.com/api/retail/prices |
| **Speechace API v9** (`score/speech`) | Yes | Pronunciation, fluency, grammar, vocabulary, coherence, optional relevance; mapped to **IELTS, PTE, TOEIC, CEFR** scales | Word and phoneme scores, lexical stress | Stress and intonation on scripted `score/text`; fluency metrics (rate, pauses, articulation rate, length of run) | 15 s Basic, 45 s Pro, **2 min Premium** | No. `en-us`, `en-gb` only | Premium plan **$125 / month** incl. 10,000 15-second units; $0.0125 per 15 s. A 90 s response = 6 units = $0.075. | **No CORS headers** on preflight. Needs a proxy or a native HTTP call (Capacitor). | [verified] https://www.speechace.com/api-plans/ , https://api-docs.speechace.com/llms-full.txt |
| **ELSA API** | Yes | Pronunciation, intonation, fluency, grammar, vocabulary; IELTS-style tier listed | Word, sentence, phoneme | Intonation score | Standard 20 s; **Premium 150 s unscripted** | not confirmed | Per 15 s of audio: Standard $0.008 scripted / $0.02 unscripted; **Premium $0.01 / $0.025**. 90 s unscripted Premium = $0.15. Access via "Request API key"; self-serve not confirmed. | not confirmed | [verified via page fetch] https://elsaspeak.com/en/elsa-api/ |
| **SpeechSuper** | Yes ("Unscripted EN Basic / Pro", "English IELTS Speaking") | Overall, fluency, grammar, vocabulary, pronunciation; IELTS speaking score | Yes for scripted; unscripted detail not confirmed | not confirmed | "within 2 minutes" | not confirmed | **Per request, not per duration**: pay-as-you-go $0.030 (Basic) / $0.035 (Pro) per unscripted request, $20 monthly minimum, invoiced quarterly | Preflight returns `Access-Control-Allow-Origin: *` | [verified via page fetch] https://www.speechsuper.com/pricing.html |
| **Language Confidence** | Yes | Pronunciation ("nativeness"), fluency (rate, long pauses, fillers, connectives), grammar, vocabulary, relevancy | Phoneme, word, whole transcript | not confirmed | not confirmed | No (US and UK accents mentioned) | **not confirmed** (contact sales) | Preflight returns `access-control-allow-origin: *` | [verified via page fetch] https://docs.languageconfidence.ai/ |

**Which give word/phoneme feedback and prosody on 60–90 s of free speech?**

- Azure: yes to both, provided you use the **`en-US` locale** and the SDK's continuous mode. This is the only option with a meaningful free tier and no monthly minimum.
- Speechace Premium: word/phoneme and fluency metrics on up to 2 minutes, with CEFR/IELTS mapping. Costly for one user ($125/month) and not callable from a plain browser.
- ELSA Premium and SpeechSuper: fit the length. Detail of unscripted output and access terms need a trial to confirm.
- None of them output CELPIP levels. Any CELPIP mapping is your own calibration.

Azure caveats worth knowing [verified on the Azure page]:

- The unscripted mode uses its own recognition model. Microsoft recommends, for accuracy, transcribing with regular STT first and then running a **scripted** assessment against that transcript.
- Audio over 30 seconds must use continuous mode, where miscue detection is unavailable.
- The REST endpoint accepts only WAV/PCM 16 kHz or OGG/Opus. WebM from MediaRecorder must be decoded to PCM first (Web Audio `decodeAudioData`, resample to 16 kHz mono).

### A.3 On-device and open-source

| Tool | What it gives | Browser feasibility | Android feasibility | Notes |
|---|---|---|---|---|
| **Voice activity detection** — Silero VAD via `@ricky0123/vad-web` 0.0.31 (ISC) | Speech / silence segments → pause count, pause lengths, phonation ratio; end-of-speech detection for hands-free mode | Good. Small ONNX model, runs in an AudioWorklet. | Good | [verified version on npm] |
| **Pitch tracking** (YIN / autocorrelation in an AudioWorklet) | F0 contour → pitch range and variability in semitones, monotone detection | Good, cheap | Good | Standard DSP, no model download [estimate] |
| **Whisper** via `@huggingface/transformers` 4.3.2 (Apache-2.0), WebGPU | Transcript with word timestamps → speech rate, articulation rate, pause placement | Works on desktop. On phones: model download of tens to hundreds of MB and slow without WebGPU. WebGPU is in Chrome for Android since 121 and mirrored in WebView per MDN data. | whisper.cpp or sherpa-onnx in a native plugin is more dependable than WebView | Whisper tends to **drop fillers and tidy disfluencies**, which hides exactly what you want to count [estimate, well-known behaviour] |
| **wav2vec2 phoneme CTC + Goodness of Pronunciation** | Phoneme-level scores without a cloud API | Possible but heavy (hundreds of MB), slow on mobile, and you must build and validate the scoring yourself | Same | Research-grade. Not recommended for a first version [estimate] |
| Android `SpeechRecognizer` (on-device) | Transcript | Not available to web code | Via native plugin | No word timestamps; not suited to analysis |

Recommendation: do **VAD + pitch + loudness locally** (free, instant, private, works offline). Leave transcription and phoneme scoring to cloud services unless offline scoring becomes a hard requirement.

### A.4 Recommended architecture

```
record (MediaRecorder, WebM/Opus or MP4/AAC)  ──►  keep original + decode to 16 kHz mono PCM
        │
        ├─ L0  local signal metrics (free, <1 s)
        │       VAD segments → pauses (count, mean, >1 s, >2 s), phonation ratio
        │       pitch track → F0 range / variability
        │
        ├─ L1  verbatim transcript with word timestamps (cloud STT)
        │       → words/min, articulation rate, fillers, repetitions, self-corrections,
        │         pauses inside clauses vs at boundaries
        │
        ├─ L2  pronunciation engine (Azure, en-US, prosody on)
        │       → accuracy / fluency / prosody scores, low-scoring words and phonemes
        │
        └─ L3  audio-native LLM as rubric rater (Gemini)
                inputs: the audio + transcript + L0/L1/L2 numbers + CELPIP rubric
                        + level-labelled anchors
                output: JSON — per-dimension level, evidence quotes, 3 priorities
```

Rules that follow from the evidence in A.1:

- Numbers come from L0–L2. The LLM explains and prioritises; it does not invent measurements.
- Require an evidence field per claim (a quoted word, a timestamp, or a metric). Drop claims without one.
- Report levels as a band (for example "7–8") rather than a single number.
- The minimum viable version is L0 + L1 + L3 with **one Gemini key**. Add L2 (an Azure key) when you want trustworthy phoneme-level feedback.

#### Cost and latency per 90-second response

Assumptions [estimate]: 90 s audio; prompt of about 3,000 text tokens (rubric, metrics, anchors as text); about 3,000 output tokens including thinking. Latency is an engineering estimate, not a measurement.

| Option | Cost per 90 s response | How derived | Latency [estimate] |
|---|---|---|---|
| L0 local metrics | $0 | — | < 1 s |
| L1 STT `gemini-3.5-transcribe` | ≈ $0.0075 (free on free tier) | ~$0.005/min blended [verified rate] | 2–6 s |
| L1 STT Groq `whisper-large-v3-turbo` | ≈ $0.001 | $0.04 / hour [verified] | 1–3 s |
| L1 STT Deepgram Nova-3 | ≈ $0.007 | $0.0048 / min [verified] | 1–4 s |
| L2 Azure assessment, no prosody | ≈ $0.025 (free within 5 h/month) | $1.00 / hour [verified] | Near zero extra if streamed during recording; otherwise roughly the clip length |
| L2 Azure assessment + prosody | ≈ $0.033 | $1.30 / hour [verified] | same |
| L2 Speechace Premium | $0.075 + $125 / month plan | 6 × $0.0125 [verified] | not confirmed |
| L2 ELSA Premium unscripted | $0.15 | 6 × $0.025 [verified] | not confirmed |
| L2 SpeechSuper unscripted Pro | $0.035 + $20 monthly minimum | per request [verified] | not confirmed |
| L3 `gemini-3.5-flash-lite` | ≈ $0.009 | 5,880 in × $0.30 + 3,000 out × $2.50 | 3–8 s |
| L3 `gemini-3.8-flash` | ≈ $0.016 now, **≈ $0.031 from 2027-01-01** | $0.75/$3.75 → $1.50/$7.50 | 4–10 s |
| **L3 `gemini-4-hydrogen`** | **≈ $0.03** (free on free tier) | 5,880 in × $1.50 + 3,000 out × $7.50 | 5–15 s |
| L3 `gemini-4-carbon` | ≈ $0.08 | $4 / $20 | 10–30 s |
| L3 OpenAI `gpt-audio-1.5` | ≈ $0.05 | 900 audio tokens × $32 + text | 4–10 s |
| L3 Mistral `voxtral-small` | ≈ $0.007 | $0.004/min + output | not confirmed |

Full recommended pipeline (L0 + Gemini STT + Azure with prosody + Hydrogen rater): **about $0.07 per response paid, about $0 on free tiers.** End-to-end wait of roughly 10–20 s after the speaker stops if Azure is streamed live and L1/L3 run in parallel [estimate].

---

## B. Speech-to-text

Requirement: accurate transcript of non-native speech **with word timestamps**, and ideally **verbatim** (fillers kept), from WebM/Opus or M4A recorded in the browser.

| Service / model | Word timestamps | Verbatim / fillers | Accepts WebM, M4A | Price | Browser-direct (CORS preflight today) | Notes | Source |
|---|---|---|---|---|---|---|---|
| **Google `gemini-3.5-transcribe`** | Yes (`timestamp_granularities: ["word"]`) | Yes, explicit `verbatim` mode (the default "smart" mode removes fillers) | Yes | ~$0.005 / min blended; **free tier available** | Yes | Docs warn word timestamps "may degrade" accuracy and cannot be combined with custom vocabulary. Up to 30 min with timestamps. | [verified] https://ai.google.dev/gemini-api/docs/transcribe |
| **Groq `whisper-large-v3-turbo`** | Yes (`word`, `segment`) | Whisper tends to omit fillers | Yes (flac, mp3, mp4, m4a, ogg, wav, webm) | **$0.04 / hour**; `whisper-large-v3` $0.111 / hour. Free tier exists (25 MB file cap). | Yes (`*`) | Fastest and cheapest. Groq's own table lists WER 12% (turbo) / 10.3% (v3). | [verified] https://console.groq.com/docs/speech-to-text |
| **Deepgram Nova-3** | Yes | Yes (`filler_words` option) | Yes | $0.0048 / min monolingual; **$200 free credit**, no card | Yes | Word confidence scores are useful as a rough intelligibility signal. | [verified] https://deepgram.com/pricing |
| **AssemblyAI** (AssemblyAI-STT-3.7 / Universal-2) | Yes | Yes (verbatim / filler-words option) | Yes | $0.21 / hour and $0.15 / hour; $50 free credit | Yes (`*`) | Upload-then-poll flow. | [verified] https://www.assemblyai.com/pricing |
| **ElevenLabs Scribe v3** | Yes (word-level stated for the realtime model; batch not re-checked) | "Dynamic audio tagging" | Yes | $0.20 / hour | Yes (`*`) | | [verified price] https://elevenlabs.io/pricing/api |
| **Azure Fast Transcription** | Yes | Partial | WAV/OGG and others via the newer API | $0.36 / hour; real-time $1.00 / hour | Yes | Worth it only if you already use Azure for assessment. | [verified] Azure retail prices API |
| **OpenAI `gpt-transcribe`** | **Not documented** | not confirmed | Yes (≤ 25 MB) | $0.0045 / min | Yes | Recommended OpenAI model, but OpenAI's guide sends word-timestamp users to `whisper-1`. | [verified] |
| OpenAI `whisper-1` | Yes | Drops fillers | Yes | $0.006 / min | Yes | **Shuts down 2027-02-26.** Do not build on it. | [verified] |
| Mistral Voxtral Mini Transcribe 3 | **No** — segment only; a word request returns an error | — | Yes | $0.0035 / min | Yes (`*`) | Ruled out by the timestamp requirement. | [verified] https://docs.mistral.ai/ |

**Primary: `gemini-3.5-transcribe` in verbatim mode with word timestamps.** Same key as the rater, has a free tier, keeps fillers.
**Fallback: Groq `whisper-large-v3-turbo`** for speed and price, or **Deepgram Nova-3** when filler-accurate verbatim output matters more.

Practical warning: every modern recogniser "repairs" learner speech to some degree (fixing grammar, skipping false starts). Grammar feedback built on the transcript can therefore miss real errors. Passing the audio as well as the transcript to the L3 rater partly offsets this.

---

## C. Text-to-speech for listening-test audio

Requirement: multi-speaker dialogues, natural North American voices, generated ahead of time and stored in the app.

| Engine | Quality (my judgement unless noted) | Multi-speaker | Voices | Price | ≈ per 1,000 characters | Canadian English | Licence to ship generated audio | Source |
|---|---|---|---|---|---|---|---|---|
| **Gemini `gemini-3.8-flash-tts`** | Vendor describes it as its flagship: expressive, stable over long multi-turn dialogue | **Native, 2 speakers per request** with prebuilt voices; style direction per turn | 30 prebuilt + "hundreds" in the Extended Voice Library (filter by `accent`, `region_code`) | $9 / 1M audio tokens until 2026-12-31, **$18 from 2027-01-01** (25 tokens per second of audio). Free tier available. | ≈ $0.014 now, ≈ $0.027 from January [estimate, ~1 min of audio per 1,000 chars] | Accent is steerable; a specific Canadian voice is not confirmed | Not confirmed in this survey — read the Gemini API Additional Terms before distributing | [verified] https://ai.google.dev/gemini-api/docs/speech-generation |
| Gemini `gemini-3.8-flash-lite-tts` | Lower fidelity, faster | Same API | Same | $6 / 1M now, $12 from January | ≈ $0.009 / $0.018 | same | same | [verified] |
| **Azure Neural TTS** | Good, slightly "announcer" | Yes via SSML with several voices in one request | Large catalogue; **`en-CA-ClaraNeural` (F), `en-CA-LiamNeural` (M)** | Neural **$15 / 1M chars**; Neural HD $22 / 1M. Free F0: **0.5M chars / month** | $0.015 / $0.022 | **Yes, two voices** | Not confirmed in this survey | [verified] Azure language-support page and retail prices API |
| **ElevenLabs** (v3, v4, Multilingual v2; Flash/Turbo) | Generally regarded as the most natural | v3 supports multi-speaker dialogue (Text to Dialogue API) | Very large library | $0.08 per 1K chars (v3 / v4 / Multilingual v2); $0.04 (Flash / Turbo, v4 Turbo) | $0.08 / $0.04 | Library voices; not confirmed | **Free plan: no commercial licence, attribution required. Paid plans include a commercial licence** that persists for content made while subscribed | [verified price] https://elevenlabs.io/pricing/api ; [search] licence help article |
| Google Cloud TTS — Chirp 3 HD | Very natural | One voice per request; stitch turns | ~30 voices per language | $30 / 1M chars, **first 1M chars / month free**; Neural2 $16 / 1M | $0.03 | `en-CA` for Chirp 3 HD: not confirmed | Not confirmed | [verified] https://cloud.google.com/text-to-speech/pricing |
| OpenAI `gpt-4o-mini-tts`, `tts-1` | Good | No | 11 voices | `tts-1` $15 / 1M chars | $0.015 | No | Usage policy requires disclosing the voice is AI-generated | [verified] — **shut down 2027-01-06, do not adopt** |
| Deepgram Aura-2 | Good, agent-oriented | No | — | $0.030 per 1K chars | $0.03 | not confirmed | not confirmed | [verified] |
| Mistral Voxtral Mini TTS 3 | not assessed | not confirmed | — | $13 / 1M chars | $0.013 | not confirmed | not confirmed | [verified price] |
| **Kokoro-82M** (open weights) | Surprisingly good for 82M parameters; less expressive than cloud | Stitch turns yourself | 54 voices, 8 languages; **about 20 American and 8 British English** | Free; runs on a laptop CPU; `kokoro-js` 1.2.1 runs in browser/Node | $0 | No Canadian voice | **Apache-2.0** weights; the model card welcomes commercial deployment | [verified] https://huggingface.co/hexgrad/Kokoro-82M |
| **Piper** | Clear but more synthetic | Stitch | 40 English voices (`en_US`, `en_GB`) in the voices index | Free | $0 | No | Engine moved to `OHF-Voice/piper1-gpl` (**GPL**). **Each voice has its own licence**; some are non-commercial. The project publishes a list of commercially usable voices and notes several were retrained in late 2026. | [verified] https://github.com/OHF-Voice/piper1-gpl |
| Browser / Android `speechSynthesis` | Robotic compared with the above; single engine voice; fine for instructions and feedback, not for exam-like passages | No | Device engine voices | $0 | $0 | Depends on device engine; not confirmed | n/a (generated on device) | See E — **not available in Android WebView** |

Sizing: a CELPIP-style listening set of about 6,000 characters of dialogue is roughly 6–7 minutes of audio and costs about **$0.09 on Gemini 3.8 Flash TTS today** (about $0.18 from January), $0.09 on Azure Neural, $0.48 on ElevenLabs v3, $0 on Kokoro [estimate].

**Primary: Gemini 3.8 Flash TTS** — native two-speaker dialogue with per-turn style, same key, cheap, free tier.
**Fallback / Canadian accent: Azure `en-CA-ClaraNeural` + `en-CA-LiamNeural`** — the only confirmed dedicated Canadian English voices, and 0.5M free characters a month covers a single user.
**Zero-cost offline: Kokoro** run at build time on a computer, shipping the resulting audio files.

Licensing: for a personal single-user app this is low risk. If the app is ever distributed with bundled audio, Kokoro (Apache-2.0) is the cleanest. For Gemini, Azure and Google Cloud I did not read the output-rights terms in this survey — **not confirmed**.

---

## D. LLMs for writing evaluation and content generation

### Models and prices (per 1M tokens, standard tier)

| Provider | Model | Input | Output | Notes | Source |
|---|---|---|---|---|---|
| Anthropic | `claude-opus-5-5` | $4 | $20 | Vendor's recommended default. Batch API −50%. | [verified] https://platform.claude.com/docs/en/about-claude/pricing |
| Anthropic | `claude-sonnet-5-5` | $2 | $10 | | [verified] |
| Anthropic | `claude-haiku-5-5` | $0.10 | $0.50 | For prompts ≤ 100k tokens | [verified] |
| Anthropic | `claude-fable-5-2` | $8 | $40 | Most capable; unnecessary here | [verified] |
| Google | `gemini-4-hydrogen` | $1.50 | $7.50 | Free tier | [verified] |
| Google | `gemini-4-neon` / `gemini-4-carbon` | $3 / $4 | $15 / $20 | No free tier | [verified] |
| Google | `gemini-3.5-flash-lite` | $0.30 | $2.50 | Free tier | [verified] |
| OpenAI | `gpt-6.2-sol` | $2 | $10 | | [verified] https://developers.openai.com/api/docs/pricing |
| OpenAI | `gpt-6.1-terra` | $1 | $5 | | [verified] |
| OpenAI | `gpt-6-luna` | $0.10 | $0.50 | | [verified] |
| OpenAI | `gpt-6.2-astra` | $8 | $40 | | [verified] |

At this app's volume the choice barely affects cost. One writing evaluation (about 4,000 tokens in, 2,500 out) costs about $0.07 on Opus 5.5, $0.03 on Sonnet 5.5, $0.002 on Haiku 5.5 [estimate]. Choose on quality and consistency, not price.

### Structured output and browser-direct calls

| Provider | Structured JSON | Direct call from browser / Capacitor WebView with a user key | Evidence |
|---|---|---|---|
| **Anthropic** | Yes — `output_config.format` with a JSON Schema; Opus 5.5, Sonnet 5.5, Haiku 5.5 are on the supported list | **Yes, with the header `anthropic-dangerous-direct-browser-access: true`** (SDK: `dangerouslyAllowBrowser: true`). Preflight *with* that header: HTTP 200 and `access-control-allow-origin: *`. Preflight *without* it: HTTP 400 and no allow-origin header. | [verified] live preflight today; https://platform.claude.com/docs/en/build-with-claude/structured-outputs |
| **Google Gemini** | Yes — `response_format` / response schema (a subset of JSON Schema) | **Yes.** Allow-origin returned for the `x-goog-api-key` header. | [verified] live preflight |
| **OpenAI** | Yes on `gpt-6.2-sol`, `gpt-6-luna` (listed feature `structured_outputs`) | **Yes.** `/v1/responses` returns `access-control-allow-origin: *`; SDK needs `dangerouslyAllowBrowser: true`. | [verified] live preflight |

Two API details that affect a scoring app:

- Current Claude models (Opus 5.5, Sonnet 5.5) **reject non-default `temperature`** (per Anthropic's SDK reference dated 2026-11; not re-read on the live docs today). You cannot force determinism that way. Get consistency from a tight rubric, anchors, structured output, and where it matters the median of two or three runs.
- On Claude Opus 5.5 the default effort is `medium` and thinking cannot be switched off (same source). Thinking tokens are billed as output; the cost estimates above allow for that.

Key handling: any key stored in a browser can be extracted. All three vendors warn against client-side keys. For a single-user app with the user's own key this is an accepted trade-off if you (a) restrict the key (Gemini requires it), (b) set a low monthly spend cap in each console, (c) in Capacitor keep keys in Android Keystore-backed secure storage rather than `localStorage`, (d) never commit keys or ship them in the bundle.

### Recommendation

- **Writing evaluation — primary: `claude-opus-5-5`** with structured output, the CELPIP writing rubric, and level-labelled anchor essays. **Fallback: `gemini-4-hydrogen`** (free tier, same key as speech) or `claude-sonnet-5-5`.
- **Generating practice tests — primary: `claude-opus-5-5`**; use the Batch API (−50%) when pre-generating a bank. **Fallback: `gemini-4-hydrogen`.** Have a second model check each generated item (one defensible answer key, plausible distractors, right length and register) before it enters the bank. Whether Batch endpoints are callable from a browser was not checked — not confirmed.
- **One-key mode:** everything on `gemini-4-hydrogen`. Lower writing-feedback quality is possible but the app stays usable at zero cost.

---

## E. App packaging: PWA, Trusted Web Activity, Capacitor

### Capability comparison on Android

| Capability | PWA in Chrome (installed) | Trusted Web Activity | Capacitor 9 (Android WebView) | Evidence |
|---|---|---|---|---|
| Runtime | Chrome | Chrome (same engine and storage as the PWA) | System WebView | TWA docs |
| Mic recording (`getUserMedia` + `MediaRecorder`) | Yes | Yes | Yes; needs `RECORD_AUDIO` in the manifest and a runtime permission | MDN data: MediaRecorder mirrored in WebView |
| Recording formats | `audio/webm;codecs=opus`; `audio/mp4` (AAC) since Chrome 126 | same | same (WebView 126+) | [verified] Chrome Platform Status |
| **Media Session API** (lock-screen, headset, car buttons) | Yes (Chrome for Android 57+) | Yes | **No — MDN lists it as unsupported in Android WebView.** Needs a native plugin. | [verified] MDN browser-compat-data |
| **`speechSynthesis`** | Yes | Yes | **No — unsupported in Android WebView.** Needs a native TTS plugin. | [verified] MDN browser-compat-data |
| Screen Wake Lock | Yes | Yes | Listed as mirrored from Chrome; test on device | MDN data |
| Background audio playback | Generally continues with a media notification | same | WebView is throttled and may be killed in background; dependable playback needs a native player in a foreground service (`FOREGROUND_SERVICE_MEDIA_PLAYBACK`) | [search] Capacitor community guides |
| Mic capture while backgrounded | not confirmed | not confirmed | Reported to be cut off; needs a native foreground service | [search] |
| Offline storage | IndexedDB / OPFS / Cache. Chrome lets an origin use up to **60% of total disk**; call `navigator.storage.persist()` to avoid eviction | same | Same web storage inside the app's data directory, plus the native Filesystem plugin for durable files | [verified] https://web.dev/articles/storage-for-the-web |
| Calls to APIs without CORS (Speechace) | Blocked | Blocked | Possible through native HTTP | [verified] preflight results |
| Secure key storage | `localStorage` / IndexedDB only | same | Android Keystore via plugin | — |
| Distribution | Open a URL, "Install app". No store. | Needs an HTTPS origin with Digital Asset Links and an APK/AAB (Bubblewrap CLI 1.28.1) | APK/AAB; sideload for personal use | [verified] npm, TWA docs |
| Appears in Android Auto | No | No | Not by itself (see below) | Android for Cars docs |

Storage sizing [estimate]: a 90 s Opus recording at 32 kbps is about 360 KB. 180 recordings a month is about 65 MB. A pre-generated listening set is 3–6 MB. This is far inside quota; store audio as Blobs in IndexedDB or files in OPFS and request persistence.

### What each route is good for

- **PWA first.** For one user it delivers everything a TWA does (a TWA *is* Chrome showing your PWA) with no build step and no store. All AI calls work from it today, as the preflight checks show.
- **TWA** adds only a Play Store listing. It is not worth the Digital Asset Links setup for a personal app.
- **Capacitor 9** is the route when you need native behaviour: dependable background audio, media-button control, native TTS fallback, secure key storage, CORS-free HTTP. The price is losing Media Session and `speechSynthesis` from the web layer, so those two must be re-supplied by plugins.

**Recommendation: build as a PWA, structured so the same code runs inside Capacitor. Add the Capacitor shell when driving mode is implemented**, because driving mode is where the native needs concentrate.

### Hands-free "driving mode"

What it needs:

| Need | Web approach | Limitation | Native (Capacitor) answer |
|---|---|---|---|
| No screen interaction | Fully audio-driven flow: spoken prompt → tone → record → tone → next | — | same |
| Detect end of answer | Silero VAD in an AudioWorklet, plus a hard timer matching the task's response time | Road noise causes false "still speaking"; keep the timer as backstop | same |
| Keep running | Screen Wake Lock, app in foreground on a mount | If the screen locks or the app is backgrounded, recording is not dependable | Foreground service with media-playback (and microphone) type |
| Steering-wheel / headset buttons | Media Session action handlers (play, pause, next) | Works in Chrome/TWA only, **not in WebView** | Media3 `MediaSession` plugin |
| Spoken feedback | Pre-generated audio, or `speechSynthesis` | `speechSynthesis` missing in WebView | Native TextToSpeech plugin |
| Bluetooth / car audio | Plays over A2DP like any media | **Opening the mic over a Bluetooth car link usually switches the link to the hands-free call profile**: narrowband mono audio, and many cars show a "call" screen. This degrades both the prompts you hear and the recording quality that pronunciation scoring depends on. [estimate — well-known Android behaviour; must be tested on the actual car] | Offer "record with phone mic, play through car" and test; behaviour varies by car and Android version |
| Evaluation | Queue recordings; evaluate after the drive | Do not present detailed feedback while driving | same |

**Android Auto** [verified, https://developer.android.com/training/cars]:

- Android Auto only shows apps in supported categories: media (audio), messaging, navigation, point of interest, IoT, weather while driving; video, games and browsers only while parked (browsers are listed for Android Automotive OS only).
- A WebView or PWA cannot project its UI into Android Auto. There is no "education" or general category.
- Media apps are built with `MediaBrowserService` / `MediaSession` (or Car App Library media templates). A native Media3 service inside the Capacitor app could expose **listening practice as playable audio** in the car's media UI. That covers playback only.
- Whether a media-category app may record the driver's speech inside Android Auto: **not confirmed**, and such an app would also need Play review for the car category.

**Practical alternative:** treat the car as a Bluetooth speaker. Phone on a mount, app in the foreground with wake lock, audio-only loop, media buttons for pause/skip, recordings evaluated later. Speaking practice at exam quality is the weakest fit for driving (attention, noise, the Bluetooth mic issue); **listening practice and shadowing/vocabulary drills are the strongest fit**. Scores from in-car recordings should be marked as lower-confidence.

---

## F. Research evidence and calibration

### What to expect from automated scoring

**Spontaneous speech**

| Evidence | Agreement with humans | Source |
|---|---|---|
| ETS automated scoring for TOEFL Junior speaking (SpeechRater features): form-level human–machine r = .81, against human–human r = .89. | High at whole-test level, lower per item | [search] ETS RR-15-09, https://www.ets.org/research/policy_research_reports/publications/report/2015/jufc.html |
| SpeechRater is used on TOEFL iBT Speaking only in combination with human raters. | Operational practice is hybrid | [search] https://www.ets.org/speechrater.html |
| Speech LLMs fine-tuned as oral-proficiency graders outperform earlier baselines and generalise across tasks. | Good **when trained on rated data** | Ma et al., 2025, https://arxiv.org/abs/2505.21148 [verified abstract] |
| Multimodal LLM systems raise holistic correlation from 0.783 to 0.846 on a benchmark; delivery remains the difficult aspect. | Good with training | Fang et al., 2025, https://arxiv.org/abs/2508.12591 [verified abstract] |
| Zero-shot audio LLMs: over-score weak speech, imprecise error detection; confident wrong reasoning is common. | Weak for delivery | A.1 table |
| Timing features + one LLM fluency judgement: ρ = 0.818 vs consensus, above the median trained rater (ρ = 0.73). | Strong for fluency specifically | Uehara, 2026 |
| Gemini with 10-shot audio calibration approached the agreement of moderately agreeing human pairs (human–human ICC .69–.79) [verified abstract]. Gemini–human ICC reported as roughly .60–.73 [search]. | Moderate | Cooper & Gayed, 2026 |

**Essays**

| Evidence | Agreement with humans (QWK unless stated) | Source |
|---|---|---|
| GPT-4 on short L2 essays on the CEFR scale: with calibration examples it performs "almost as well as" dedicated writing-evaluation systems; agreement varies by the writer's first language. | Near purpose-built systems with anchors | Yancey et al., BEA 2023, https://aclanthology.org/2023.bea-1.49 [search; QWK values not retrieved] |
| IELTS writing: GPT-4 zero-shot 0.22, few-shot 0.67, fine-tuned open model 0.76. | Few-shot helps a lot; fine-tuning helps more | [search] Scientific Reports 2026, https://www.nature.com/articles/s41598-026-43318-w |
| TOEFL11, 12,100 essays: zero-shot GPT-3 0.388; 0.605 when combined with linguistic features. | Zero-shot is poor; features help | [search] cited in the study above (Mizumoto & Eguchi) |
| TOEFL11 with a LoRA-tuned open model: QWK 0.702, 77.8% exact band agreement, 99.98% adjacent; **systematic score offset by first language** (European-language writers scored higher than East-Asian-language writers within the same band). | Good, with a fairness problem | Gayed, 2026, https://arxiv.org/abs/2607.14605 [verified abstract] |
| Letting the model iteratively refine the rubric against human-scored samples improved QWK by up to 0.19 (TOEFL11) and 0.47 (ASAP). | Rubric wording matters a great deal | Harada et al., 2025, https://arxiv.org/abs/2510.09030 [verified abstract] |
| LLMs do not beat fine-tuned scorers but are consistent and explainable, and help human graders most on low-confidence essays. | Useful as feedback, not as final arbiter | Xiao et al., 2024, https://arxiv.org/abs/2401.06431 [verified abstract] |

**Realistic expectations for this app**

- A well-anchored LLM can place writing and the content side of speaking **within about one CELPIP level most of the time**. It will not reliably distinguish adjacent levels (for example 8 versus 9), which is exactly the distinction test-takers care about. [estimate from the QWK ranges above; no CELPIP-specific study was found]
- Without anchors, expect inflated scores.
- Delivery scores are trustworthy as *measurements* (pause time, rate, pitch range, low-scoring words) and much less so as a *level*.
- The app's honest value is **diagnosis and trend**: what to fix next, and whether measured features are improving week over week. Present levels as a range and say so in the UI.

### Calibration design

1. **Anchor set.** Collect official level-labelled samples (CELPIP publishes scored sample responses in its study materials [search]; research docs 01–05 should list them). Aim for at least two per level per task type for writing, and as many audio samples as can be legitimately obtained for speaking. Respect copyright: use them privately as prompts, do not redistribute.
2. **Few-shot anchoring.** Put anchors in the prompt, balanced across levels, with the official level and a short rationale tied to rubric wording. For speaking, include anchor *audio* where possible — the Gemini study above found 10-shot audio calibration was what brought agreement up.
3. **Analytic before holistic.** Score each CELPIP dimension separately with quoted evidence, then derive the overall level. Do not ask for one number.
4. **Measured evidence in the prompt.** Supply pause statistics, speech rate, pitch range and Azure scores as numbers, and instruct the model to base Listenability on them.
5. **Hold-out check.** Keep some anchors out of the prompt. Run them through the pipeline and record exact and adjacent agreement and the direction of bias. If the model runs high by a consistent amount, correct for it.
6. **Stability.** Score each anchor three times. If the spread exceeds one level, tighten the rubric wording (rubric refinement is the single largest lever in the essay literature).
7. **Pin and re-test.** Record the exact model ID with every stored score. Re-run the hold-out set whenever a model changes — and model IDs are being retired on a roughly yearly cycle (section 0).
8. **Human reference.** One or two sessions with a qualified CELPIP tutor, scored blind by the app as well, is the most valuable calibration data available to a single user.

---

## G. Recommended stack

| Function | Primary | Fallback | Why |
|---|---|---|---|
| **Speaking — signal metrics** | Local: Silero VAD (`@ricky0123/vad-web`) + pitch tracker in an AudioWorklet | — | Free, instant, offline; carries most of the fluency signal |
| **Speaking — transcript** | `gemini-3.5-transcribe`, verbatim, word timestamps | Groq `whisper-large-v3-turbo`; Deepgram Nova-3 for filler-accurate output | Same key as rater; free tier; keeps disfluencies |
| **Speaking — pronunciation** | Azure Pronunciation Assessment, unscripted, `en-US`, prosody on, SDK continuous mode | SpeechSuper unscripted (per request) or skip this layer | Only option with phoneme + prosody on 90 s speech and a free tier |
| **Speaking — rubric rater** | `gemini-4-hydrogen` with audio + transcript + metrics + anchors, JSON output | `gemini-3.5-flash-lite` (cheaper), OpenAI `gpt-audio-1.5` (second opinion) | Best-supported audio input, browser-callable, cheap |
| **Text-to-speech** | `gemini-3.8-flash-tts` two-speaker dialogue, pre-generated and cached | Azure `en-CA-ClaraNeural` / `en-CA-LiamNeural`; Kokoro offline; device TTS for instructions only | Native dialogue, low cost; Azure for a confirmed Canadian accent |
| **Writing evaluation** | `claude-opus-5-5`, structured output, anchored rubric | `gemini-4-hydrogen` or `claude-sonnet-5-5` | Quality matters more than the few cents saved |
| **Content generation** | `claude-opus-5-5` (Batch for bulk) + second-model item check | `gemini-4-hydrogen` | Same |
| **Packaging** | Installable PWA | Capacitor 9 shell when driving mode or native audio is built | Zero friction now; native where the web layer falls short |

Keys the user would enter: **Gemini (required)**, Azure Speech (recommended), Anthropic (recommended). With only the Gemini key the app still does everything except phoneme-level pronunciation scoring.

### Monthly cost for about 30 minutes a day

Assumed monthly workload [estimate]: 180 speaking responses of 90 s (4.5 audio hours), 15 writing evaluations, 8 generated practice sets, 8 listening sets of about 6,000 characters.

| Item | Paid list price | Using free tiers |
|---|---|---|
| Speaking rater, `gemini-4-hydrogen` (180 × $0.03) | $5.40 | $0 |
| Transcription, `gemini-3.5-transcribe` (270 min) | $1.35 | $0 |
| Azure assessment + prosody (4.5 h × $1.30) | $5.85 | $0 if within the 5 free hours (prosody on F0 not confirmed) |
| Writing evaluation, `claude-opus-5-5` (15 × ~$0.07) | $1.05 | $1.05 |
| Content generation, `claude-opus-5-5` (8 × ~$0.27) | $2.15 | $2.15 |
| TTS, `gemini-3.8-flash-tts` (~56 min) | $0.76 now, $1.51 from 2027-01-01 | $0 |
| **Total** | **≈ $17 / month** (≈ $18 after the January price change) | **≈ $3 / month** |

A practical range is **$3–20 a month**. Swapping the rater to `gemini-3.5-flash-lite` and Claude to Sonnet 5.5 brings the fully paid figure to about $11. Adding Speechace would add $125 a month and is not recommended for a single user.

Trade-off of the free tiers: on Gemini's free tier, submitted content (including voice recordings) is used to improve Google's products; on the paid tier it is not [verified, pricing page].

---

## H. Open risks and items not confirmed

1. **No real-audio testing was done.** Whether Gemini 4 Hydrogen gives useful, non-generic delivery feedback on this user's accent is unproven. Run the hold-out check in section F before trusting levels.
2. **Published evidence says zero-shot audio LLMs over-score and produce confident wrong reasoning.** The architecture mitigates this; it does not remove it.
3. **Azure prosody and phoneme names are `en-US` only.** A Canadian-accent target is being scored against a US model. Differences are small for most learners but real.
4. **Bluetooth microphone behaviour in cars** may make in-car speaking practice poor. Must be tested on the actual vehicle.
5. **Vendor churn.** Gemini Flash and TTS prices double on 2027-01-01; OpenAI TTS and Whisper endpoints close in January and February 2027. Keep provider calls behind one adapter layer.
6. **Client-side keys** can be extracted from a browser. Mitigate with restricted keys and spend caps.
7. **Not confirmed:** Gemini free-tier request limits; whether Azure F0 includes the prosody add-on; output-rights terms for Gemini / Azure / Google Cloud TTS audio; `en-CA` in Chirp 3 HD; Language Confidence pricing and limits; Qwen3.5-Omni audio pricing; ELSA self-serve access; structured output on Mistral audio requests; browser use of Batch APIs; mic capture while a PWA is backgrounded; whether an Android Auto media app may record speech; latency of every service (all latency figures are estimates).
8. **CELPIP rubric details** here come from search summaries because celpip.ca refused automated access (HTTP 403). Cross-check with the exam-format research documents.
9. **No CELPIP-specific validation study** of automated scoring was found. All agreement figures come from IELTS, TOEFL, CEFR or research corpora.

---

## I. Sources

Official documentation and pricing (read 2026-12-03):

- Google Gemini API: [pricing](https://ai.google.dev/gemini-api/docs/pricing), [models](https://ai.google.dev/gemini-api/docs/models), [audio understanding](https://ai.google.dev/gemini-api/docs/audio), [transcription](https://ai.google.dev/gemini-api/docs/transcribe), [Gemini 3.5 Transcribe](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-transcribe), [speech generation](https://ai.google.dev/gemini-api/docs/speech-generation), [Gemini 3.8 Flash TTS](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash-tts), [structured output](https://ai.google.dev/gemini-api/docs/structured-output), [rate limits](https://ai.google.dev/gemini-api/docs/rate-limits), [API keys](https://ai.google.dev/gemini-api/docs/api-key), [deprecations](https://ai.google.dev/gemini-api/docs/deprecations), [JS SDK README](https://github.com/googleapis/js-genai)
- OpenAI: [pricing](https://developers.openai.com/api/docs/pricing), [models](https://developers.openai.com/api/docs/models), [audio overview](https://developers.openai.com/api/docs/guides/audio), [audio in Chat Completions](https://developers.openai.com/api/docs/guides/audio-chat-completions), [gpt-audio-1.5](https://developers.openai.com/api/docs/models/gpt-audio-1.5), [file transcription](https://developers.openai.com/api/docs/guides/speech-to-text), [transcription workflows](https://developers.openai.com/api/docs/guides/transcription), [gpt-transcribe](https://developers.openai.com/api/docs/models/gpt-transcribe), [text to speech](https://developers.openai.com/api/docs/guides/text-to-speech), [deprecations](https://developers.openai.com/api/docs/deprecations), [voice cost guide](https://developers.openai.com/api/docs/guides/voice-latency-cost)
- Anthropic: [pricing](https://platform.claude.com/docs/en/about-claude/pricing), [models overview](https://platform.claude.com/docs/en/about-claude/models/overview), [structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs), [docs index](https://platform.claude.com/llms.txt), [TypeScript SDK README](https://github.com/anthropics/anthropic-sdk-typescript)
- Microsoft Azure: [pronunciation assessment](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment), [REST short audio](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-speech-to-text-short), [language support](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=pronunciation-assessment), [Speech pricing](https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/), [retail prices API](https://prices.azure.com/api/retail/prices)
- Pronunciation vendors: [Speechace plans](https://www.speechace.com/api-plans/), [Speechace API docs](https://api-docs.speechace.com/llms-full.txt), [ELSA API](https://elsaspeak.com/en/elsa-api/), [SpeechSuper pricing](https://www.speechsuper.com/pricing.html), [Language Confidence docs](https://docs.languageconfidence.ai/)
- Speech-to-text and TTS vendors: [Mistral pricing](https://mistral.ai/pricing/api/), [Mistral docs](https://docs.mistral.ai/), [Deepgram pricing](https://deepgram.com/pricing), [AssemblyAI pricing](https://www.assemblyai.com/pricing), [ElevenLabs API pricing](https://elevenlabs.io/pricing/api), [ElevenLabs publishing/licence help](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform), [Groq speech-to-text](https://console.groq.com/docs/speech-to-text), [Google Cloud TTS pricing](https://cloud.google.com/text-to-speech/pricing), [Chirp 3 HD](https://cloud.google.com/text-to-speech/docs/chirp3-hd), [Alibaba Qwen-Omni](https://www.alibabacloud.com/help/en/model-studio/qwen-omni)
- Open source: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), [Piper](https://github.com/OHF-Voice/piper1-gpl), [Piper voices](https://huggingface.co/rhasspy/piper-voices), npm: `@huggingface/transformers`, `@ricky0123/vad-web`, `kokoro-js`
- Platform: [Capacitor 9 upgrade guide](https://capacitorjs.com/docs/updating/9-0), [Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity), [Android for Cars](https://developer.android.com/training/cars), [Storage for the web](https://web.dev/articles/storage-for-the-web), [MediaRecorder MP4 — Chrome Status](https://chromestatus.com/feature/5163469011943424), [MDN browser-compat-data](https://github.com/mdn/browser-compat-data)
- CELPIP (via search only): [Performance Standards PDF](https://www.celpip.ca/wp-content/uploads/2023/05/CELPIP-Performance-Standards.pdf), [Paragon explanation page](https://instructionalproducts.paragontesting.ca/InstructionalProducts/FreeOnlineSampleTest/FOST2/View/102a2d14-b796-4da7-8fd7-ac9424bb8cc1)

Research:

- Parikh et al. (2026), Zero-Shot Speech LLMs for Multi-Aspect Evaluation of L2 Speech — https://arxiv.org/abs/2601.16230
- Wang & Sun (2026), Prior over Evidence: Stereotype-Driven Diagnosis in LLM-Based L2 Pronunciation Feedback — https://arxiv.org/abs/2606.15325
- Uehara (2026), Interpretable, Fairly Evaluated Automated L2 Speaking Assessment… — https://arxiv.org/abs/2608.26137
- Cooper & Gayed (2026), Calibrating Gemini to Human Raters in Spoken Language Assessment for EFL Learners in Asia — https://doi.org/10.21203/rs.3.rs-10575517/v1
- Wang et al. (2025), Fine-Tuning Large Multimodal Models for Automatic Pronunciation Assessment — https://arxiv.org/abs/2509.15701
- Wang et al. (2025), Exploring the Potential of Large Multimodal Models as Effective Alternatives for Pronunciation Assessment — https://arxiv.org/abs/2503.11229
- Fang et al. (2025), Beyond Modality Limitations: A Unified MLLM Approach to Automated Speaking Assessment — https://arxiv.org/abs/2508.12591
- Ma et al. (2025), Assessment of L2 Oral Proficiency using Speech Large Language Models — https://arxiv.org/abs/2505.21148
- Chen, Ma & Hirschberg (2025), Read to Hear: A Zero-Shot Pronunciation Assessment Using Textual Descriptions and LLMs — https://arxiv.org/abs/2509.14187
- Yancey et al. (2023), Rating Short L2 Essays on the CEFR Scale with GPT-4 — https://aclanthology.org/2023.bea-1.49
- Xiao et al. (2024), Human-AI Collaborative Essay Scoring — https://arxiv.org/abs/2401.06431
- Harada et al. (2025), Automated Refinement of Essay Scoring Rubrics for Language Models via Reflect-and-Revise — https://arxiv.org/abs/2510.09030
- Gayed (2026), Investigating first-language bias in LLM-based automated essay scoring — https://arxiv.org/abs/2607.14605
- Scientific Reports (2026), Enhancing IELTS writing automated scoring… — https://www.nature.com/articles/s41598-026-43318-w
- ETS (2015), Automated Scoring for the TOEFL Junior Comprehensive Writing and Speaking Test — https://www.ets.org/research/policy_research_reports/publications/report/2015/jufc.html

CORS preflight method: `OPTIONS` requests sent on 2026-12-03 with `Origin: https://localhost` and the provider's auth header named in `Access-Control-Request-Headers`. A returned `access-control-allow-origin` matching the origin or `*` is recorded as browser-callable. This proves the preflight passes; it does not prove every endpoint or upload path works from a browser.
