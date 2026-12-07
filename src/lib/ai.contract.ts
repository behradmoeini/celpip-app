// Compile-time contract for the Gemini calls in ai.ts. That file casts the client to `any` so it can build inputs
// generically; this file repeats each request shape without the cast, so `tsc` fails if the SDK stops accepting it.
// It is never imported, so it is not part of the app bundle.
import { GoogleGenAI } from '@google/genai';
const ai = new GoogleGenAI({ apiKey: 'x' });
export async function t1() {
  const r = await ai.interactions.create({
    model: 'gemini-4-hydrogen', system_instruction: 's',
    input: [{ type: 'text', text: 'a' }, { type: 'audio', data: 'b', mime_type: 'audio/webm' }],
    response_format: { type: 'text', mime_type: 'application/json', schema: { type: 'object' } },
    store: false,
  });
  return r.output_text;
}
export async function t2() {
  const r = await ai.interactions.create({
    model: 'gemini-3.5-transcribe',
    input: [{ type: 'audio', data: 'b', mime_type: 'audio/m4a' }],
    generation_config: { transcription_config: { mode: { type: 'verbatim' }, language_codes: ['en'] } },
    store: false,
  });
  return r.output_text;
}
export async function t3() {
  const r = await ai.interactions.create({
    model: 'gemini-3.8-flash-tts',
    input: [{ type: 'user_input', content: [{ type: 'text', text: 'hi', annotations: [{ type: 'speech_metadata', speaker: 'A', style: 'x' }] }] }],
    response_format: { type: 'audio' },
    generation_config: { speech_config: { speakers: [{ speaker: 'A', voice: 'Kore' }] } },
    store: false,
  });
  return [r.output_audio?.data, r.output_audio?.mime_type];
}
export async function t3b() {
  const r = await ai.interactions.create({
    model: 'gemini-3.8-flash-tts', input: 'hi', response_format: { type: 'audio' },
    generation_config: { speech_config: [{ voice: 'Kore' }] }, store: false,
  });
  return r.output_audio?.data;
}
export async function t4() {
  const r = await ai.interactions.create({ model: 'gemini-nano-banana-2.1', input: 'x', store: false });
  return [r.output_image?.data, r.output_image?.mime_type];
}
