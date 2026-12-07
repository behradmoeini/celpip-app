// Format constants of CELPIP-General (see docs/CELPIP-12-PLAYBOOK.md).

export const SPEAKING_TASKS: Record<number, { name: string; prep: number; speak: number; short: string }> = {
  1: { name: 'Giving Advice', prep: 30, speak: 90, short: 'Advice' },
  2: { name: 'Talking about a Personal Experience', prep: 30, speak: 60, short: 'Experience' },
  3: { name: 'Describing a Scene', prep: 30, speak: 60, short: 'Scene' },
  4: { name: 'Making Predictions', prep: 30, speak: 60, short: 'Predictions' },
  5: { name: 'Comparing and Persuading', prep: 60, speak: 60, short: 'Compare' },
  6: { name: 'Dealing with a Difficult Situation', prep: 60, speak: 60, short: 'Difficult' },
  7: { name: 'Expressing Opinions', prep: 30, speak: 90, short: 'Opinion' },
  8: { name: 'Describing an Unusual Situation', prep: 30, speak: 60, short: 'Unusual' },
};
export const TASK5_CHOOSE = 60; // seconds to choose between the first two options

export const WRITING_TASKS: Record<number, { name: string; minutes: number; short: string }> = {
  1: { name: 'Writing an Email', minutes: 27, short: 'Email' },
  2: { name: 'Responding to Survey Questions', minutes: 26, short: 'Survey' },
};
export const WRITING_WORDS: [number, number] = [150, 200];

export const LISTENING_PARTS: Record<number, { name: string; perQuestion?: number; shared?: number }> = {
  1: { name: 'Listening to Problem Solving', perQuestion: 30 },
  2: { name: 'Listening to a Daily Life Conversation', perQuestion: 30 },
  3: { name: 'Listening for Information', perQuestion: 30 },
  4: { name: 'Listening to a News Item', shared: 205 },
  5: { name: 'Listening to a Discussion', shared: 240 },
  6: { name: 'Listening to Viewpoints', shared: 260 },
};

export const READING_PARTS: Record<number, { name: string; seconds: number }> = {
  1: { name: 'Reading Correspondence', seconds: 660 },
  2: { name: 'Reading to Apply a Diagram', seconds: 540 },
  3: { name: 'Reading for Information', seconds: 600 },
  4: { name: 'Reading for Viewpoints', seconds: 780 },
};

// Raw score (out of 38) to CELPIP level, approximated from the published score comparison chart.
// The official chart gives overlapping ranges because forms differ in difficulty; this is the midpoint reading.
const L_TABLE: [number, string][] = [[35, '10-12'], [33, '9'], [30, '8'], [27, '7'], [22, '6'], [17, '5'], [11, '4'], [7, '3'], [0, 'M']];
const R_TABLE: [number, string][] = [[33, '10-12'], [31, '9'], [28, '8'], [24, '7'], [19, '6'], [15, '5'], [10, '4'], [8, '3'], [0, 'M']];

export function levelFromRaw(skill: 'L' | 'R', correct: number, total: number): string {
  const scaled = total === 38 ? correct : Math.round((correct / Math.max(1, total)) * 38);
  const table = skill === 'L' ? L_TABLE : R_TABLE;
  for (const [min, level] of table) if (scaled >= min) return level;
  return 'M';
}

export const DIMENSIONS_S = ['Content/Coherence', 'Vocabulary', 'Listenability', 'Task Fulfillment'] as const;
export const DIMENSIONS_W = ['Content/Coherence', 'Vocabulary', 'Readability', 'Task Fulfillment'] as const;

export const fmtTime = (s: number) => {
  const t = Math.max(0, Math.ceil(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
