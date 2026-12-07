// Bundled seed content plus anything generated on the device.
import type {
  ListeningPart, ReadingPart, SpeakingPrompt, WritingPrompt, VocabItem, ShadowLine, ListeningAudio,
} from '../content/types';
import manifest from '../content/audio-manifest.json';
import { getState } from './store';

interface SeedFile {
  listening?: ListeningPart[]; reading?: ReadingPart[]; speaking?: SpeakingPrompt[];
  writing?: WritingPrompt[]; vocab?: VocabItem[]; shadow?: ShadowLine[];
}

const files = import.meta.glob<SeedFile>('../content/seed/*.json', { eager: true, import: 'default' });
const audio = manifest as Record<string, ListeningAudio>;

const seed = { listening: [] as ListeningPart[], reading: [] as ReadingPart[], speaking: [] as SpeakingPrompt[],
  writing: [] as WritingPrompt[], vocab: [] as VocabItem[], shadow: [] as ShadowLine[] };

for (const f of Object.values(files)) {
  for (const k of Object.keys(seed) as (keyof typeof seed)[]) {
    const arr = f[k];
    if (Array.isArray(arr)) (seed[k] as unknown[]).push(...arr);
  }
}
seed.listening = seed.listening.map((p) => (audio[p.id] ? { ...p, audio: audio[p.id] } : p));
seed.listening.sort((a, b) => a.set.localeCompare(b.set) || a.part - b.part);
seed.reading.sort((a, b) => a.set.localeCompare(b.set) || a.part - b.part);
seed.speaking.sort((a, b) => a.task - b.task || a.id.localeCompare(b.id));
seed.writing.sort((a, b) => a.task - b.task || a.id.localeCompare(b.id));

export const vocab = seed.vocab;
export const shadow = seed.shadow;

export const allListening = () => [...seed.listening, ...getState().generated.listening];
export const allReading = () => [...seed.reading, ...getState().generated.reading];
export const allSpeaking = () => [...seed.speaking, ...getState().generated.speaking];
export const allWriting = () => [...seed.writing, ...getState().generated.writing];

export const isGenerated = (id: string) => id.startsWith('G-');

export const listeningById = (id: string) => allListening().find((p) => p.id === id);
export const readingById = (id: string) => allReading().find((p) => p.id === id);
export const speakingById = (id: string) => allSpeaking().find((p) => p.id === id);
export const writingById = (id: string) => allWriting().find((p) => p.id === id);

export function sets(kind: 'listening' | 'reading'): string[] {
  const all = kind === 'listening' ? allListening() : allReading();
  return [...new Set(all.map((p) => p.set))];
}

export const questionCount = (p: ListeningPart) => p.sections.reduce((n, s) => n + s.questions.length, 0);
export const readingQuestionCount = (p: ReadingPart) => p.questions.length + (p.cloze?.blanks.length || 0);

export const SET_LABEL: Record<string, string> = { s1: 'Test 1 (sample level)', s2: 'Test 2 (harder)', s3: 'Test 3 (hardest)', gen: 'Generated' };
export const setLabel = (s: string) => SET_LABEL[s] || s;

/** Least-practised item first, then random, so repeated use walks through the whole bank. */
export function pickFresh<T extends { id: string }>(items: T[], counts: Record<string, number>): T | undefined {
  if (!items.length) return undefined;
  const min = Math.min(...items.map((i) => counts[i.id] || 0));
  const pool = items.filter((i) => (counts[i.id] || 0) === min);
  return pool[Math.floor(Math.random() * pool.length)];
}
