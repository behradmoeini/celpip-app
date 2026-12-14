// AI calls, made directly from the device with the user's own keys.
// Gemini: transcript, audio-based speaking rater, text-to-speech, images, and the text fallback.
// Claude: writing evaluation and content generation when an Anthropic key is present (Claude takes no audio).
import type { SpeakingPrompt, WritingPrompt } from '../content/types';
import { getState } from './store';
import { track } from './sync';
import { blobToBase64, base64ToBlob, type Metrics } from './audio';
import { DIMENSIONS_S, DIMENSIONS_W, SPEAKING_TASKS, WRITING_TASKS } from './exam';

export interface Band { low: number; high: number }
export interface DimScore { name: string; low: number; high: number; evidence: string[]; whyNotHigher: string }
export interface Check { check: string; met: boolean; note: string }
export interface Priority { title: string; detail: string; before: string; after: string }

export interface SpeakingFeedback {
  overall: Band;
  summary: string;
  dimensions: DimScore[];
  checks: Check[];
  delivery: string[];
  priorities: Priority[];
  upgraded: string;
  redoTarget: string;
  memorised: string[];
  model?: string;
}

export type EditCategory = 'grammar' | 'sentence boundary' | 'word choice' | 'spelling' | 'punctuation' | 'register' | 'coherence';
export interface Edit { original: string; revised: string; reason: string; category: EditCategory }

export interface WritingFeedback {
  overall: Band;
  summary: string;
  dimensions: DimScore[];
  checks: Check[];
  edits: Edit[];
  priorities: Priority[];
  upgraded: string;
  redoTarget: string;
  model?: string;
}

export class AiError extends Error {}

export const hasGemini = () => !!getState().settings.geminiKey.trim();
export const hasClaude = () => !!getState().settings.anthropicKey.trim();
export const hasTextModel = () => hasGemini() || hasClaude();

// ---------- low-level clients ----------

type Json = Record<string, unknown>;

async function gemini() {
  const key = getState().settings.geminiKey.trim();
  if (!key) throw new AiError('Add a Gemini API key in Settings to use this.');
  const { GoogleGenAI } = await import('@google/genai');
  return new GoogleGenAI({ apiKey: key, httpOptions: { apiVersion: 'v1beta' } });
}

/** Gemini's schema support is a subset of JSON Schema: drop the keys only Claude needs. */
function forGemini(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(forGemini);
  if (schema && typeof schema === 'object') {
    const out: Json = {};
    for (const [k, v] of Object.entries(schema as Json)) if (k !== 'additionalProperties') out[k] = forGemini(v);
    return out;
  }
  return schema;
}

function parseJson<T>(text: string | undefined, who: string): T {
  if (!text) throw new AiError(`${who} returned no text.`);
  const t = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '');
  try { return JSON.parse(t) as T; } catch { throw new AiError(`${who} returned text that is not valid JSON.`); }
}

function explain(e: unknown, who: string): AiError {
  if (e instanceof AiError) return e;
  const err = e as { status?: number; message?: string };
  const m = err?.message || String(e);
  const why = err?.status === 401 || err?.status === 403 || /api key|permission|unauth/i.test(m) ? 'key'
    : err?.status === 429 || /quota|rate/i.test(m) ? 'quota' : /fetch|network|Failed to/i.test(m) ? 'network' : 'other';
  track('ai_failed', '', { who, why, status: err?.status });
  if (err?.status === 401 || err?.status === 403 || /api key|permission|unauth/i.test(m)) return new AiError(`${who} rejected the API key (${m.slice(0, 160)}).`);
  if (err?.status === 429 || /quota|rate/i.test(m)) return new AiError(`${who} rate limit or quota reached. Try again later.`);
  if (/fetch|network|Failed to/i.test(m)) return new AiError(`${who} could not be reached. Check the connection.`);
  return new AiError(`${who} error: ${m.slice(0, 240)}`);
}

interface Part { type: 'text' | 'audio' | 'image'; text?: string; data?: string; mime_type?: string }

async function geminiJson<T>(model: string, system: string, parts: Part[], schema: Json): Promise<T> {
  try {
    const ai = await gemini();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r: any = await (ai as any).interactions.create({
      model,
      system_instruction: system,
      input: parts,
      response_format: { type: 'text', mime_type: 'application/json', schema: forGemini(schema) },
      store: false,
    });
    return parseJson<T>(r.output_text, 'Gemini');
  } catch (e) { throw explain(e, 'Gemini'); }
}

async function claudeJson<T>(system: string, user: string, schema: Json, maxTokens = 16000): Promise<T> {
  const key = getState().settings.anthropicKey.trim();
  if (!key) throw new AiError('Add an Anthropic API key in Settings to use this.');
  try {
    const { default: Anthropic } = await import('@anthropic-ai/sdk');
    const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
    const stream = client.messages.stream({
      model: getState().settings.models.writer,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
      output_config: { format: { type: 'json_schema', schema } },
    });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') throw new AiError('Claude declined this request.');
    if (msg.stop_reason === 'max_tokens') throw new AiError('Claude ran out of output space before finishing. Try again.');
    const text = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    return parseJson<T>(text, 'Claude');
  } catch (e) { throw explain(e, 'Claude'); }
}

/** Text-only structured call: Claude when a key is present, otherwise Gemini. */
async function textJson<T>(system: string, user: string, schema: Json): Promise<{ data: T; model: string }> {
  const s = getState().settings;
  if (hasClaude()) return { data: await claudeJson<T>(system, user, schema), model: s.models.writer };
  return { data: await geminiJson<T>(s.models.rater, system, [{ type: 'text', text: user }], schema), model: s.models.rater };
}

const audioMime = (m: string) => {
  const base = m.split(';')[0].trim();
  return base === 'audio/mp4' || base === 'audio/x-m4a' ? 'audio/m4a' : base || 'audio/webm';
};

// ---------- rubric (written in our own words from the public performance standards) ----------

const LEVELS = `Level anchors (CELPIP levels; 12 is the top):
7  Adequate. Simple, relevant ideas with a little support. Common words. Mostly simple sentences; errors are noticeable but meaning is clear.
8  Good. Clear ideas with relevant support. Some less common words. Some complex sentences, with errors. Tone generally suitable.
9  Effective. Fluent and organized, a range of supporting detail, accurate vocabulary with occasional precision, some control of complex structures. Fluent but generic, list-like or template-shaped responses belong here, including those of native speakers.
10 Highly effective. Ideas are developed, not just stated. Broad vocabulary, concrete and abstract, some natural idiom. Good control of a broad range of complex structures. Tone adjusted to the situation.
11 Advanced. Complex, well-developed ideas with precise detail. Precise word choice. Diverse structures under control. Language itself (directness, word choice) adapted to the audience and purpose.
12 Expert. Complex, clear and precise detail throughout; very broad range of vocabulary and structures under very good control; tone fully appropriate with no slips. Small slips of the kind any proficient speaker makes are allowed.`;

const CALIBRATION = `Calibration rules:
- Report each score as a band of one or two adjacent levels (low and high), never a single number. You are an estimate, not a CELPIP rater.
- Automated raters over-score. When torn between two levels, the lower one is the low end of the band.
- Fluency alone does not go above 9. Levels 10-12 need developed ideas, precision, range and audience-appropriate language.
- A level 12 has no weak dimension; do not give 12 in one dimension out of generosity.
- Stock sentences that would fit any prompt ("There are several reasons for this", "In today's world") earn no credit. List them.
- Every claim needs evidence: quote the test taker's exact words.
- "whyNotHigher" must name the specific thing missing for the next level up, in one or two sentences.`;

const SPEAKING_DIMS = `Speaking dimensions:
- Content/Coherence: number and quality of ideas, how they are organized and connected, examples and supporting details.
- Vocabulary: range, precision and suitability of words and phrases, including natural idiom.
- Listenability: rhythm, pronunciation and intonation; pauses, fillers and self-corrections; grammar and sentence structure. Pauses inside a clause cost far more than pauses at clause boundaries.
- Task Fulfillment: relevance, completeness (every part of the prompt), tone for the listener, and use of the response time.`;

const WRITING_DIMS = `Writing dimensions:
- Content/Coherence: number and quality of ideas, organization, examples and supporting details.
- Vocabulary: range and precision of word choice; repetition of the same content word is a weakness.
- Readability: format and paragraphing, connectors and transitions, grammar and sentence structure (sentence boundaries first), spelling and punctuation.
- Task Fulfillment: relevance, completeness (every bullet, or a clear choice with reasons), tone and register for the reader, length (150-200 words expected).`;

export const TASK_MOVES: Record<number, string> = {
  1: 'Speak to the person directly; acknowledge their situation; about three suggestions, each with a reason and a specific detail; close warmly.',
  2: 'Set the scene (when, where, who); tell what happened in order; one vivid detail; say why it mattered. Answer every sub-question in the prompt.',
  3: 'One-line overview; then move through the picture in a fixed order with spatial language; say what people are doing and how. The listener cannot see the picture.',
  4: 'Two or three predictions tied to what is visible, each with a reason; varied future forms and degrees of certainty.',
  5: 'Address the person; name your choice; compare it with the NEWLY suggested option on two or three attributes using the given facts; concede one point; ask for agreement.',
  6: 'Open in a way that suits the relationship; state the decision or request; give reasons; acknowledge the other person\'s feelings; offer what you can. Speak to the person, not about them.',
  7: 'Clear position; about three reasons, each developed with an example and a consequence; a brief concession; conclude.',
  8: 'Say why you are calling; overall impression; shape, size, material, colour and parts, compared with familiar things; make the request or ask the question the prompt requires.',
};

const dimSchema = {
  type: 'object', additionalProperties: false,
  properties: {
    name: { type: 'string' }, low: { type: 'integer' }, high: { type: 'integer' },
    evidence: { type: 'array', items: { type: 'string' } },
    whyNotHigher: { type: 'string' },
  },
  required: ['name', 'low', 'high', 'evidence', 'whyNotHigher'],
};
const bandSchema = { type: 'object', additionalProperties: false, properties: { low: { type: 'integer' }, high: { type: 'integer' } }, required: ['low', 'high'] };
const checkSchema = {
  type: 'object', additionalProperties: false,
  properties: { check: { type: 'string' }, met: { type: 'boolean' }, note: { type: 'string' } },
  required: ['check', 'met', 'note'],
};
const prioritySchema = {
  type: 'object', additionalProperties: false,
  properties: { title: { type: 'string' }, detail: { type: 'string' }, before: { type: 'string' }, after: { type: 'string' } },
  required: ['title', 'detail', 'before', 'after'],
};

const SPEAKING_SCHEMA: Json = {
  type: 'object', additionalProperties: false,
  properties: {
    overall: bandSchema,
    summary: { type: 'string' },
    dimensions: { type: 'array', items: dimSchema },
    checks: { type: 'array', items: checkSchema },
    delivery: { type: 'array', items: { type: 'string' } },
    priorities: { type: 'array', items: prioritySchema },
    upgraded: { type: 'string' },
    redoTarget: { type: 'string' },
    memorised: { type: 'array', items: { type: 'string' } },
  },
  required: ['overall', 'summary', 'dimensions', 'checks', 'delivery', 'priorities', 'upgraded', 'redoTarget', 'memorised'],
};

const WRITING_SCHEMA: Json = {
  type: 'object', additionalProperties: false,
  properties: {
    overall: bandSchema,
    summary: { type: 'string' },
    dimensions: { type: 'array', items: dimSchema },
    checks: { type: 'array', items: checkSchema },
    edits: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          original: { type: 'string' }, revised: { type: 'string' }, reason: { type: 'string' },
          category: { type: 'string', enum: ['grammar', 'sentence boundary', 'word choice', 'spelling', 'punctuation', 'register', 'coherence'] },
        },
        required: ['original', 'revised', 'reason', 'category'],
      },
    },
    priorities: { type: 'array', items: prioritySchema },
    upgraded: { type: 'string' },
    redoTarget: { type: 'string' },
  },
  required: ['overall', 'summary', 'dimensions', 'checks', 'edits', 'priorities', 'upgraded', 'redoTarget'],
};

function clampBands<T extends { overall: Band; dimensions: DimScore[] }>(f: T): T {
  const fix = (b: Band) => {
    const low = Math.max(3, Math.min(12, Math.round(b.low)));
    const high = Math.max(low, Math.min(12, Math.round(b.high)));
    b.low = low; b.high = Math.min(high, low + 2);
  };
  fix(f.overall);
  f.dimensions.forEach(fix);
  return f;
}

// ---------- speaking ----------

export function speakingPromptText(p: SpeakingPrompt): string {
  const lines = [`Task ${p.task}: ${SPEAKING_TASKS[p.task].name}`, `Prompt shown to the test taker: ${p.prompt}`];
  if (p.listener) lines.push(`Listener: ${p.listener}`);
  if (p.choices) lines.push(`The test taker chooses ONE of:\n  A) ${p.choices[0]}\n  B) ${p.choices[1]}`);
  if (p.compare) {
    const card = (c: { title: string; facts: string[] }) => `${c.title}: ${c.facts.join('; ')}`;
    lines.push(`Situation: ${p.compare.intro}`, `Option A - ${card(p.compare.a)}`, `Option B - ${card(p.compare.b)}`,
      `Then: ${p.compare.twist}`, `Newly suggested option - ${card(p.compare.c)}`,
      'The response must argue for the test taker\'s own choice (A or B) against the newly suggested option.');
  }
  if (p.scene) lines.push(`The picture shows: ${p.scene.description}`);
  return lines.join('\n');
}

export async function transcribe(audio: Blob): Promise<string> {
  try {
    const ai = await gemini();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r: any = await (ai as any).interactions.create({
      model: getState().settings.models.transcribe,
      input: [{ type: 'audio', data: await blobToBase64(audio), mime_type: audioMime(audio.type) }],
      generation_config: { transcription_config: { mode: { type: 'verbatim' }, language_codes: ['en'] } },
      store: false,
    });
    const text = (r.output_text || '').trim();
    if (!text) throw new AiError('The transcript came back empty. Check that the recording has speech in it.');
    return text;
  } catch (e) { throw explain(e, 'Gemini'); }
}

function metricsText(m: Metrics, speak: number): string {
  const lines = [
    `response window ${speak} s; recorded ${m.duration} s; trailing silence ${m.tail} s; delay before first word ${m.latency} s`,
    `detected speech ${m.speechTime} s (${Math.round(m.phonation * 100)}% of the spoken span)`,
    `pauses of 0.3 s or more: ${m.pauses} (${m.pausesPerMin} per minute); pauses of 1 s or more: ${m.longPauses}; longest ${m.longestPause} s`,
    m.pitchRangeSt ? `pitch: median ${m.pitchMedian} Hz, range ${m.pitchRangeSt} semitones (below 4 is monotone, 6+ is varied)` : 'pitch: not measurable',
  ];
  if (m.wpm) lines.push(`${m.words} words, ${m.wpm} words per minute of speaking time (rated high-level samples run about 160-170)`);
  if (m.fillers !== undefined) lines.push(`fillers: ${m.fillers}${m.fillerList?.length ? ` (${m.fillerList.join(', ')})` : ''}; immediate word repetitions: ${m.repeats}`);
  if (m.quiet) lines.push('warning: the recording is quiet or noisy, so these numbers are less reliable');
  return lines.join('\n');
}

export async function rateSpeaking(a: {
  prompt: SpeakingPrompt; audio: Blob; metrics: Metrics; transcript: string; redoTarget?: string; lowConfidence?: boolean;
}): Promise<SpeakingFeedback> {
  const t = SPEAKING_TASKS[a.prompt.task];
  const system = `You are an experienced rater-trainer for the CELPIP-General Speaking test, coaching a candidate who has already taken the test and is aiming at level 12. You receive the recording itself, a verbatim transcript, and delivery measurements computed from the waveform on the candidate's device.

Listen to the recording. Judge pronunciation, word stress, sentence stress, intonation and rhythm from the audio, not from the transcript. Use the measurements as facts about pausing and rate; do not contradict them.

${SPEAKING_DIMS}

${LEVELS}

${CALIBRATION}
- A response that leaves more than a quarter of the time unused cannot be above 9 in Task Fulfillment.
- If the audio is unclear or mostly silent, say so in the summary and widen the bands downward.

Output rules:
- "dimensions": exactly four entries named ${DIMENSIONS_S.map((d) => `"${d}"`).join(', ')}, in that order. Two or three evidence items each, quoting the candidate.
- "checks": one entry per completeness check given, in the same order, with a short note.
- "delivery": three to five observations that can only be made by listening: specific words that were mispronounced or stressed wrongly (say how), where intonation was flat or rose wrongly, where a pause fell inside a clause (quote the words around it), linking and rhythm. If delivery was strong, say what made it so.
- "priorities": exactly three, ordered by how much they would raise the level. Each has "before" (the candidate's own words) and "after" (how a level 12 speaker would say that same idea). Be concrete; no generic advice.
- "upgraded": the candidate's own answer rebuilt at level 11-12. Keep their ideas, position and personality; fix development, precision, structure variety and tone. Spoken register, natural, sized for the response time. No stock template sentences.
- "redoTarget": the single change to make on the next attempt at this same prompt, as one imperative sentence.
- "memorised": sentences from the response that sound like memorised all-purpose template lines. Empty if none.
- "summary": two or three sentences; start with what is holding the level down.
Write in plain, direct English. No praise padding.`;

  const user = `${speakingPromptText(a.prompt)}

Preparation time ${t.prep} s, response time ${t.speak} s.
What a strong response does on this task: ${TASK_MOVES[a.prompt.task]}

Completeness checks for this prompt:
${a.prompt.checks.map((c, i) => `${i + 1}. ${c}`).join('\n')}
${a.redoTarget ? `\nThis is a repeat attempt at the same prompt. The target set after the previous attempt was: "${a.redoTarget}". Say in the summary whether it was met.\n` : ''}${a.lowConfidence ? '\nRecorded hands-free in a car. Expect road noise; be cautious about pronunciation judgments.\n' : ''}
Measurements from the waveform:
${metricsText(a.metrics, t.speak)}

Verbatim transcript:
"""
${a.transcript}
"""

The recording follows.`;

  const model = getState().settings.models.rater;
  const f = await geminiJson<SpeakingFeedback>(model, system, [
    { type: 'text', text: user },
    { type: 'audio', data: await blobToBase64(a.audio), mime_type: audioMime(a.audio.type) },
  ], SPEAKING_SCHEMA);
  return { ...clampBands(f), model };
}

// ---------- writing ----------

export function writingPromptText(p: WritingPrompt): string {
  if (p.task === 1) {
    return `Task 1: Writing an Email (27 minutes, 150-200 words)\n${p.scenario}\nWrite an email to ${p.recipient} in about 150-200 words. Your email should do the following things:\n${(p.bullets || []).map((b) => `- ${b}`).join('\n')}\nExpected register: ${p.register}`;
  }
  return `Task 2: Responding to Survey Questions (26 minutes, 150-200 words)\n${p.scenario}\n${p.surveyTitle}\nChoose the option that you prefer. Explain the reasons for your choice in about 150-200 words.\nOption A: ${p.optionA}\nOption B: ${p.optionB}`;
}

export async function rateWriting(a: { prompt: WritingPrompt; text: string; secs: number; micro?: boolean; redoTarget?: string }): Promise<WritingFeedback> {
  const words = a.text.trim().split(/\s+/).filter(Boolean).length;
  const system = `You are an experienced rater-trainer for the CELPIP-General Writing test, coaching a candidate who has already taken the test and is aiming at level 12.

${WRITING_DIMS}

${LEVELS}

${CALIBRATION}
- A response with a concession opener, "Firstly / Secondly / Finally" and a stock closing is the typical level 9. Do not rate it higher on structure alone.
- The level 12 standard is not error-free: one or two minor slips do not remove a 12 if content, precision and tone are there.
- Under 150 words limits Task Fulfillment; well over 200 does not earn credit.

Output rules:
- "dimensions": exactly four entries named ${DIMENSIONS_W.map((d) => `"${d}"`).join(', ')}, in that order. Two or three evidence items each, quoting the text.
- "checks": one entry per required element of the task (each bullet; or: states a choice, gives reasons, addresses the survey's reader), saying whether it was developed or only mentioned.
- "edits": every error and every imprecise wording worth fixing, as exact "original" text copied from the response and its "revised" form, with a one-line reason and a category. Up to 14, most serious first. Sentence-boundary errors (comma splices, run-ons, fragments) come first.
- "priorities": exactly three, ordered by effect on the level, each with "before" (their words) and "after".
- "upgraded": their own text rebuilt at level 11-12 within 150-200 words. Keep their ideas and choices; add concrete invented specifics (a name, a number, a date, a consequence) where theirs are vague; fresh opening and closing written for this reader; no stock template sentences.
- "redoTarget": the single change to make when rewriting this same task, as one imperative sentence.
- "summary": two or three sentences; start with what is holding the level down.
Write in plain, direct English. No praise padding.`;

  const user = `${writingPromptText(a.prompt)}

${a.micro ? 'This was a 5-minute micro-drill: only the opening (greeting, purpose and first point) was written. Rate the quality of what is there and ignore length and missing bullets; the bands describe the level this writing is on track for.\n\n' : ''}Time used: ${Math.round(a.secs / 60)} min. Word count: ${words}.
${a.redoTarget ? `This is a rewrite. The target set after the previous version was: "${a.redoTarget}". Say in the summary whether it was met.\n` : ''}
The candidate's response:
"""
${a.text}
"""`;
  const { data, model } = await textJson<WritingFeedback>(system, user, WRITING_SCHEMA);
  return { ...clampBands(data), model };
}

// ---------- key test, speech and images ----------

export async function testGemini(): Promise<string> {
  const r = await geminiJson<{ ok: boolean }>(getState().settings.models.rater, 'Reply with JSON.', [{ type: 'text', text: 'Return {"ok": true}.' }],
    { type: 'object', additionalProperties: false, properties: { ok: { type: 'boolean' } }, required: ['ok'] });
  return r.ok ? 'Gemini key works.' : 'Gemini replied, but not as expected.';
}

export async function testClaude(): Promise<string> {
  const r = await claudeJson<{ ok: boolean }>('Reply with JSON.', 'Return {"ok": true}.',
    { type: 'object', additionalProperties: false, properties: { ok: { type: 'boolean' } }, required: ['ok'] }, 2000);
  return r.ok ? 'Anthropic key works.' : 'Claude replied, but not as expected.';
}

const VOICES_F = ['Kore', 'Aoede', 'Leda', 'Zephyr'];
const VOICES_M = ['Puck', 'Charon', 'Fenrir', 'Orus'];

/** Gemini text-to-speech for a dialogue of at most two speakers (the model's native limit). Returns WAV. */
export async function geminiSpeech(turns: { speaker: string; gender: 'm' | 'f'; text: string }[]): Promise<Blob> {
  const names = [...new Set(turns.map((t) => t.speaker))];
  if (names.length > 2) throw new AiError('More than two speakers.');
  const voiceOf: Record<string, string> = {};
  let f = 0, m = 0;
  for (const n of names) {
    const g = turns.find((t) => t.speaker === n)!.gender;
    voiceOf[n] = g === 'f' ? VOICES_F[f++ % VOICES_F.length] : VOICES_M[m++ % VOICES_M.length];
  }
  try {
    const ai = await gemini();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r: any = await (ai as any).interactions.create({
      model: getState().settings.models.tts,
      input: [{
        type: 'user_input',
        content: turns.map((t) => ({ type: 'text', text: t.text, annotations: [{ type: 'speech_metadata', speaker: t.speaker, style: 'natural, conversational Canadian English' }] })),
      }],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: names.length === 1 ? [{ voice: voiceOf[names[0]] }] : { speakers: names.map((n) => ({ speaker: n, voice: voiceOf[n] })) },
      },
      store: false,
    });
    const data = r.output_audio?.data;
    if (!data) throw new AiError('Gemini returned no audio.');
    return base64ToBlob(data, r.output_audio?.mime_type || 'audio/wav');
  } catch (e) { throw explain(e, 'Gemini'); }
}

export async function generateImage(description: string, task: number): Promise<Blob> {
  const style = 'Flat, clean, colourful illustration in the style of a language-test picture prompt. Clear outlines, no text or labels, everything described must be clearly visible, 16:10 landscape.';
  const extra = task === 8 ? ' The unusual object or situation is the focus of the picture.' : '';
  try {
    const ai = await gemini();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r: any = await (ai as any).interactions.create({ model: getState().settings.models.image, input: `${style}${extra}\n\nScene: ${description}`, store: false });
    const data = r.output_image?.data;
    if (!data) throw new AiError('Gemini returned no image.');
    return base64ToBlob(data, r.output_image?.mime_type || 'image/png');
  } catch (e) { throw explain(e, 'Gemini'); }
}

export { textJson };

// ---------- model lists for Settings ----------

export type ModelRole = 'rater' | 'transcribe' | 'writer' | 'tts' | 'image';

/** Models picked without a key: the defaults, plus the Claude family. The provider's own list is added when a key is present. */
export const KNOWN_MODELS: Record<ModelRole, string[]> = {
  rater: ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-latest'],
  transcribe: ['gemini-3.5-transcribe', 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'],
  tts: ['gemini-3.8-flash-tts'],
  image: ['gemini-nano-banana-2.1'],
  writer: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'],
};

/** Which Gemini ids fit a role, by name and method (pure, for tests). */
export function geminiFits(role: ModelRole, name: string, methods: string[] = ['generateContent']): boolean {
  const id = name.replace(/^models\//, '');
  if (!id.startsWith('gemini')) return false;
  if (role === 'tts') return id.includes('tts');
  if (role === 'image') return id.includes('image') || id.includes('banana');
  if (role === 'writer') return false;
  return methods.includes('generateContent') && !/tts|image|banana|embedding|live/.test(id);
}

// Cached per key, so the five pickers share one request and a new key fetches again.
let geminiCache: { key: string; list: Promise<{ name: string; methods: string[] }[]> } | null = null;
let claudeCache: { key: string; list: Promise<string[]> } | null = null;

/** The ids the saved key can use for a role. Empty without a key. */
export async function listModels(role: ModelRole): Promise<string[]> {
  if (role === 'writer') {
    if (!hasClaude()) return [];
    const key = getState().settings.anthropicKey.trim();
    if (claudeCache?.key !== key) {
      const list = (async () => {
        const { default: Anthropic } = await import('@anthropic-ai/sdk');
        const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
        const ids: string[] = [];
        for await (const m of client.models.list({ limit: 100 })) ids.push(m.id);
        return ids;
      })();
      claudeCache = { key, list };
      list.catch(() => { if (claudeCache?.list === list) claudeCache = null; });
    }
    return claudeCache.list;
  }
  if (!hasGemini()) return [];
  const key = getState().settings.geminiKey.trim();
  if (geminiCache?.key !== key) {
    const list = (async () => {
      const ai = await gemini();
      const all: { name: string; methods: string[] }[] = [];
      const pager = await ai.models.list({ config: { pageSize: 1000 } });
      for await (const m of pager) all.push({ name: (m.name || '').replace(/^models\//, ''), methods: m.supportedActions || ['generateContent'] });
      return all;
    })();
    geminiCache = { key, list };
    list.catch(() => { if (geminiCache?.list === list) geminiCache = null; });
  }
  return (await geminiCache.list).filter((m) => geminiFits(role, m.name, m.methods)).map((m) => m.name).sort();
}
