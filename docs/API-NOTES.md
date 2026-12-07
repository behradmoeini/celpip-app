# API notes (read from vendor docs on 2026-12-07)

Not tested with a real key in the build environment.

## Gemini (`@google/genai`, browser use with an API key is supported)

```js
import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });

// text / audio understanding, JSON out
const r = await ai.interactions.create({
  model: "gemini-4-hydrogen",
  system_instruction: "...",
  input: [
    { type: "text", text: "..." },
    { type: "audio", data: base64, mime_type: "audio/webm" },
  ],
  response_format: { type: "text", mime_type: "application/json", schema: { /* JSON Schema subset */ } },
});
r.output_text;

// transcription
await ai.interactions.create({
  model: "gemini-3.5-transcribe",
  input: [{ type: "audio", data: base64, mime_type }],
  generation_config: { transcription_config: { mode: { type: "verbatim" }, language_codes: ["en"] } },
});

// text to speech (unary → WAV 24 kHz mono 16-bit, base64 in output_audio.data)
await ai.interactions.create({
  model: "gemini-3.8-flash-tts",
  input: [{ type: "user_input", content: [
    { type: "text", text: "...", annotations: [{ type: "speech_metadata", speaker: "Joe", style: "..." }] },
  ] }],
  response_format: { type: "audio" },
  generation_config: { speech_config: { speakers: [{ speaker: "Joe", voice: "Puck" }, { speaker: "Jane", voice: "Kore" }] } },
});
// single speaker: generation_config: { speech_config: [{ voice: "Kore" }] }
// native multi-speaker is two speakers per request

// image
const im = await ai.interactions.create({ model: "gemini-nano-banana-2.1", input: prompt });
im.output_image.data; // base64 PNG
```

REST equivalent: `POST https://generativelanguage.googleapis.com/v1beta/interactions` with headers
`x-goog-api-key` and `Api-Revision: 2026-05-20`.

API keys must be restricted (for example "Gemini API only"); unrestricted keys are rejected.

## Anthropic (`@anthropic-ai/sdk`)

Browser use needs `dangerouslyAllowBrowser: true`. Claude accepts text and images, not audio.
Structured output: `output_config: { format: { type: "json_schema", schema } }`.

## Kokoro (build time only)

`kokoro-js` with `onnx-community/Kokoro-82M-v1.0-ONNX`, `dtype: "q8"`, CPU. Install with
`ONNXRUNTIME_NODE_INSTALL_CUDA=skip`. American voices: 11 female (`af_*`), 9 male (`am_*`).
