// On-demand content generation. Every listening or reading part is written to the authoring specs in
// docs/research/04 (section 10), checked structurally, then answered by a second "blind solver" call that
// sees only the text and the questions. A part is kept only if the solver reproduces the whole answer key.
import type { ListeningPart, ReadingPart, MCQ, SpeakingPrompt, WritingPrompt, Speaker, Turn, Diagram } from '../content/types';
import { textJson, AiError } from './ai';
import { addGenerated, getState, newId } from './store';
import { allListening, allReading, allSpeaking, allWriting } from './content';

type Json = Record<string, unknown>;
const obj = (properties: Json, required = Object.keys(properties)): Json => ({ type: 'object', additionalProperties: false, properties, required });
const str = { type: 'string' }, int = { type: 'integer' };
const arr = (items: unknown): Json => ({ type: 'array', items });

const QTYPES = ['gist', 'detail', 'reason', 'inference', 'attitude', 'attribution', 'purpose', 'prediction', 'true-statement',
  'paraphrase', 'tone', 'function', 'extrapolation', 'lookup', 'connector', 'not-given', 'computed'];
const TRAPS = ['echo', 'wrong-speaker', 'rejected', 'too-strong', 'partly-true', 'attribute-swap', 'merged', 'added-cause', 'opposite'];

const mcq = obj({ stem: str, options: arr(str), answer: int, explain: str, qtype: { type: 'string', enum: QTYPES }, trap: { type: 'string', enum: TRAPS } });

const LSPEC: Record<number, { sections: number; q: number; words: [number, number]; speakers: number; brief: string }> = {
  1: { sections: 3, q: 8, words: [380, 520], speakers: 2, brief: 'Problem solving: two people (a customer or resident and a service person) in three short encounters about one problem that develops. Questions per section: 3, 3, 2. Stems are full spoken questions under 22 words.' },
  2: { sections: 1, q: 5, words: [310, 420], speakers: 2, brief: 'Daily life conversation between two people who know each other, with a decision that changes during the talk. Stems are full spoken questions under 22 words.' },
  3: { sections: 1, q: 6, words: [330, 440], speakers: 2, brief: 'Listening for information: one person asks, an expert or staff member explains options with properties (which is which matters). Stems are full spoken questions under 22 words.' },
  4: { sections: 1, q: 5, words: [165, 250], speakers: 1, brief: 'A local news item read by one newsreader, with an event, people quoted indirectly, and an ending that says what happens next. Stems are sentence beginnings; each option completes the sentence.' },
  5: { sections: 1, q: 8, words: [400, 500], speakers: 3, brief: 'A three-person discussion with overlapping, partly conflicting positions; someone proposes, someone objects, something is agreed and something is left open. Each speaker needs a "tag" (appearance and seat, e.g. "the man in the grey hoodie (right)") and an "emoji" (one person emoji). At least three stems refer to speakers by tag. Stems are sentence beginnings; each option completes the sentence.' },
  6: { sections: 1, q: 6, words: [420, 540], speakers: 1, brief: 'A report on a public issue read by one presenter, giving the positions of three or four named people (role, stance, reason). Include one item asking which further policy a named person would support. Stems are sentence beginnings; each option completes the sentence.' },
};

const RSPEC: Record<number, { q: number; cloze: number; words: [number, number]; brief: string }> = {
  1: { q: 6, cloze: 5, words: [300, 400], brief: 'Reading Correspondence. "passage": a personal or semi-formal email or letter (300-400 words). "questions": 6 items about it. "cloze": a reply of 85-150 words with blanks {{1}}..{{5}}, each blank an item whose options are candidate fillers and whose stem is "". Include one computed fact (a day, a place, a sum).' },
  2: { q: 3, cloze: 5, words: [0, 0], brief: 'Reading to Apply a Diagram. "diagram": a chart comparing 3-5 offers (columns as strings; first column is the row label) with a "footer" containing at least one condition an item depends on. "passage": "". "cloze": an email of 130-200 words about choosing among the offers, with blanks {{1}}..{{5}} answerable only from the diagram. "questions": 3 items about the email and diagram. Include one cross-cell comparison item and one footer-condition item.' },
  3: { q: 9, cloze: 0, words: [360, 430], brief: 'Reading for Information. "passage": four paragraphs beginning "A. ", "B. ", "C. ", "D. ", separated by blank lines (360-430 words in total), popular-science or general-interest. "questions": 9 statements; options are exactly ["A","B","C","D","E"]; the answer is the paragraph that supports the whole statement, or E (index 4) if no paragraph does. Two or three keys are E: a contradiction, a plausible extension, or facts merged from two paragraphs. No "cloze".' },
  4: { q: 5, cloze: 5, words: [330, 400], brief: 'Reading for Viewpoints. "passage": a news-style article (330-400 words) on a debatable local issue with three named people of different roles and stances. "questions": 5 items (stance, inference, vocabulary in context, purpose). "cloze": a reader comment of 85-160 words with a clear, possibly mixed position and blanks {{1}}..{{5}}; at least one blank is a connector decided by the following clause.' },
};

const RULES = `Item-writing rules (all mandatory):
- Everything is original. Canadian setting and Canadian spelling (colour, centre, neighbour, kilometre).
- Exactly one option is defensibly correct. The key never repeats the source wording; it paraphrases.
- Every distractor is anchored in something actually said or written: mentioned but rejected, said by someone else, true of another item, or an overstatement. One distractor per item echoes the source's words but is wrong.
- Options are parallel in grammar and similar in length. Four options per item (except Reading Part 3).
- Inference items are answerable from two separate clues. No outside knowledge is needed.
- Spread the correct answers evenly over the option positions.
- "explain" cites the words that prove the key and says why the most tempting distractor is wrong.
- "answer" is the zero-based index of the correct option.`;

const TIER = {
  1: 'Difficulty: the level of the official sample tests.',
  2: 'Difficulty: one step above the official samples: more attribute swaps and inference items.',
  3: 'Difficulty: hardest. Options differ only in strength or scope (has reservations vs opposes), two-step inferences, C1-C2 vocabulary in the options, idioms that carry meaning.',
} as const;

const DOMAINS = ['housing and landlords', 'workplace scheduling', 'public transit', 'a community centre', 'a medical clinic or pharmacy',
  'a school or college', 'banking and bills', 'a retail return or repair', 'travel and bookings', 'a volunteer group', 'municipal services',
  'sports and recreation', 'technology at home', 'the environment and wildlife', 'food and restaurants', 'pets and veterinary care',
  'a small business', 'arts and local events', 'cars and driving', 'family logistics'];
const pickDomain = () => DOMAINS[Math.floor(Math.random() * DOMAINS.length)];

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const within = (n: number, [a, b]: [number, number], slack = 0.15) => n >= a * (1 - slack) && n <= b * (1 + slack);

function checkMcq(q: MCQ, nOpts: number, where: string) {
  if (!q.stem && nOpts !== 4) throw new AiError(`${where}: empty stem`);
  if (!Array.isArray(q.options) || q.options.length !== nOpts) throw new AiError(`${where}: expected ${nOpts} options`);
  if (!(q.answer >= 0 && q.answer < nOpts)) throw new AiError(`${where}: answer index out of range`);
  if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== nOpts) throw new AiError(`${where}: duplicate options`);
}

interface Solved { answers: number[] }
async function blindSolve(material: string, items: MCQ[]): Promise<number[]> {
  const system = 'You are taking a listening or reading test. Answer every question using only the material given. For each question return the zero-based index of the best option. If two options seem equally right, still choose one.';
  const user = `${material}\n\nQuestions:\n${items.map((q, i) => `${i + 1}. ${q.stem || '(fill the blank)'}\n${q.options.map((o, j) => `   ${j}) ${o}`).join('\n')}`).join('\n')}\n\nReturn "answers": one index per question, in order.`;
  const { data } = await textJson<Solved>(system, user, obj({ answers: arr(int) }));
  return data.answers;
}

function disagreements(items: MCQ[], solved: number[]): number[] {
  const bad: number[] = [];
  items.forEach((q, i) => { if (solved[i] !== q.answer) bad.push(i + 1); });
  return bad;
}

export type Progress = (msg: string) => void;

// ---------- listening ----------

interface GenListening { title: string; context: string; speakers: Speaker[]; sections: { turns: Turn[]; questions: MCQ[] }[] }

export async function generateListening(part: 1 | 2 | 3 | 4 | 5 | 6, tier: 1 | 2 | 3, progress: Progress): Promise<ListeningPart> {
  const spec = LSPEC[part];
  const schema = obj({
    title: str, context: str,
    speakers: arr(obj({ id: str, name: str, gender: { type: 'string', enum: ['m', 'f'] }, tag: str, emoji: str })),
    sections: arr(obj({ turns: arr(obj({ s: str, text: str })), questions: arr(mcq) })),
  });
  const avoid = allListening().filter((p) => p.part === part).map((p) => p.title).slice(-25);
  const system = `You write original practice material for the CELPIP-General Listening test.\n\n${RULES}\n- Dialogue must sound spoken: contractions, short turns, mild hesitation, softeners. News and reports use broadcast register.\n- "turns[].s" is a speaker id from "speakers". "tag" and "emoji" are empty strings except in Part 5.`;
  for (let attempt = 1; attempt <= 2; attempt++) {
    progress(attempt === 1 ? 'Writing the script and questions…' : 'First draft failed the check. Writing a new one…');
    const user = `Write Listening Part ${part}. ${spec.brief}\n\n${spec.sections} section(s); ${spec.q} questions in total; ${spec.speakers} speaker(s); total script length ${spec.words[0]}-${spec.words[1]} words.\n${TIER[tier]}\nDomain: ${pickDomain()}.\nDo not reuse these existing scenarios: ${avoid.join('; ') || 'none'}.\n"context" is one sentence telling the listener who is speaking and where (as the test announces before the audio).`;
    const { data } = await textJson<GenListening>(system, user, schema);
    try {
      if (data.sections.length !== spec.sections) throw new AiError('wrong number of sections');
      if (data.speakers.length !== spec.speakers) throw new AiError('wrong number of speakers');
      const ids = new Set(data.speakers.map((s) => s.id));
      const all = data.sections.flatMap((s) => s.questions);
      if (all.length !== spec.q) throw new AiError('wrong number of questions');
      const script = data.sections.flatMap((s) => s.turns);
      if (script.some((t) => !ids.has(t.s))) throw new AiError('unknown speaker id in a turn');
      if (!within(words(script.map((t) => t.text).join(' ')), spec.words)) throw new AiError('script length out of range');
      all.forEach((q, i) => checkMcq(q, 4, `question ${i + 1}`));
      progress('Blind solver is answering the questions…');
      const name = (id: string) => data.speakers.find((s) => s.id === id)!;
      const transcript = data.sections.map((s, i) => `[Section ${i + 1}]\n${s.turns.map((t) => `${name(t.s).name}${name(t.s).tag ? ` (${name(t.s).tag})` : ''}: ${t.text}`).join('\n')}`).join('\n\n');
      const bad = disagreements(all, await blindSolve(`Transcript of the audio:\n${transcript}`, all));
      if (bad.length) throw new AiError(`the solver disagreed with the key on question ${bad.join(', ')}`);
      const id = `G-L-${newId()}`;
      let n = 0;
      const item: ListeningPart = {
        id, set: 'gen', part, tier, title: data.title, context: data.context,
        speakers: data.speakers.map((s) => (part === 5 ? s : { id: s.id, name: s.name, gender: s.gender })),
        sections: data.sections.map((s) => ({ turns: s.turns, questions: s.questions.map((q) => ({ ...q, id: `${id}-q${++n}` })) })),
      };
      await addGenerated('listening', item);
      return item;
    } catch (e) {
      if (attempt === 2) throw new AiError(`Generation was discarded: ${(e as Error).message}. Nothing unverified was saved. Try again.`);
    }
  }
  throw new AiError('Generation failed.');
}

// ---------- reading ----------

interface GenReading { title: string; passage: string; diagram: Diagram; questions: MCQ[]; clozeIntro: string; clozeText: string; blanks: MCQ[] }

export async function generateReading(part: 1 | 2 | 3 | 4, tier: 1 | 2 | 3, progress: Progress): Promise<ReadingPart> {
  const spec = RSPEC[part];
  const schema = obj({
    title: str, passage: str,
    diagram: obj({ title: str, header: str, columns: arr(str), rows: arr(arr(str)), footer: str }),
    questions: arr(mcq), clozeIntro: str, clozeText: str, blanks: arr(mcq),
  });
  const avoid = allReading().filter((p) => p.part === part).map((p) => p.title).slice(-25);
  const system = `You write original practice material for the CELPIP-General Reading test.\n\n${RULES}\n- Fields that do not apply to the part are empty: "diagram" with empty strings and arrays, "clozeText" "", "blanks" [].`;
  for (let attempt = 1; attempt <= 2; attempt++) {
    progress(attempt === 1 ? 'Writing the text and questions…' : 'First draft failed the check. Writing a new one…');
    const user = `Write Reading Part ${part}. ${spec.brief}\n\n${TIER[tier]}\nDomain: ${pickDomain()}.\nDo not reuse these existing topics: ${avoid.join('; ') || 'none'}.\n"clozeIntro" is one line such as "Here is a response to the message. Complete the response by filling in the blanks."`;
    const { data } = await textJson<GenReading>(system, user, schema);
    try {
      if (data.questions.length !== spec.q) throw new AiError('wrong number of questions');
      if (data.blanks.length !== spec.cloze) throw new AiError('wrong number of blanks');
      data.questions.forEach((q, i) => checkMcq(q, part === 3 ? 5 : 4, `question ${i + 1}`));
      data.blanks.forEach((q, i) => checkMcq(q, 4, `blank ${i + 1}`));
      if (part !== 2 && !within(words(data.passage), spec.words)) throw new AiError('passage length out of range');
      if (part === 3) {
        if (!['A. ', 'B. ', 'C. ', 'D. '].every((l) => data.passage.includes(l))) throw new AiError('paragraph labels missing');
        const e = data.questions.filter((q) => q.answer === 4).length;
        if (e < 1 || e > 3) throw new AiError('wrong number of E keys');
        data.questions.forEach((q) => { q.options = ['A', 'B', 'C', 'D', 'E']; });
      }
      if (part === 2 && (data.diagram.rows.length < 3 || data.diagram.rows.some((r) => r.length !== data.diagram.columns.length))) throw new AiError('diagram is malformed');
      if (spec.cloze) for (let i = 1; i <= spec.cloze; i++) if (!data.clozeText.includes(`{{${i}}}`)) throw new AiError(`blank {{${i}}} missing in the text`);
      progress('Blind solver is answering the questions…');
      const diagramText = part === 2 ? `${data.diagram.title}\n${data.diagram.header || ''}\n${data.diagram.columns.join(' | ')}\n${data.diagram.rows.map((r) => r.join(' | ')).join('\n')}\n${data.diagram.footer || ''}` : '';
      const material = `${diagramText}\n${data.passage}${spec.cloze ? `\n\nSecond text with blanks:\n${data.clozeText}` : ''}`;
      const items = [...data.questions, ...data.blanks.map((b, i) => ({ ...b, stem: `Blank {{${i + 1}}}` }))];
      const bad = disagreements(items, await blindSolve(part === 3 ? `${material}\n\nFor each statement choose the paragraph (0=A, 1=B, 2=C, 3=D) that supports it, or 4 (=E) if none does.` : material, items));
      if (bad.length) throw new AiError(`the solver disagreed with the key on item ${bad.join(', ')}`);
      const id = `G-R-${newId()}`;
      const item: ReadingPart = {
        id, set: 'gen', part, tier, title: data.title, passage: data.passage,
        ...(part === 2 ? { diagram: data.diagram } : {}),
        questions: data.questions.map((q, i) => ({ ...q, id: `${id}-q${i + 1}` })),
        ...(spec.cloze ? { cloze: { intro: data.clozeIntro, text: data.clozeText, blanks: data.blanks.map((q, i) => ({ ...q, id: `${id}-b${i + 1}` })) } } : {}),
      };
      await addGenerated('reading', item);
      return item;
    } catch (e) {
      if (attempt === 2) throw new AiError(`Generation was discarded: ${(e as Error).message}. Nothing unverified was saved. Try again.`);
    }
  }
  throw new AiError('Generation failed.');
}

// ---------- speaking and writing prompts ----------

const SP_BRIEF: Record<number, string> = {
  1: 'Giving Advice: a named person (friend, relative, co-worker, neighbour) has a situation; end with "Advise him/her about ...". Set "listener".',
  2: 'Personal Experience: "Talk about a time when ..." followed by two or three guiding questions inside the prompt.',
  3: 'Describing a Scene: prompt is "Describe some things that are happening in the picture below as well as you can. The person with whom you are speaking cannot see the picture." Provide "scene" with 11-16 items: a busy place with several people each doing something different.',
  4: 'Making Predictions: prompt is "In this picture, what do you think will most probably happen next?" Provide "scene" with 7-12 items containing two or three situations about to go wrong or change; the description must state them.',
  5: 'Comparing and Persuading: fill "compare" (intro; options a and b with title, one emoji and 3-4 numeric facts; twist naming who suggests another option and the instruction to persuade them; c, the competitive newly suggested option). "prompt" is a one-line summary. Set "listener".',
  6: 'Dealing with a Difficult Situation: a scenario with a real conflict of interests; "choices" has exactly two alternatives of the form "Talk to [person]. Explain ...". "listener" is "the person you choose".',
  7: 'Expressing Opinions: one yes/no question on an everyday social issue reasonable people disagree about, ending "Explain your reasons." No partisan politics or religion.',
  8: 'Describing an Unusual Situation: a phone-call scenario in which you describe something strange to a named listener and make a request or ask a question. Provide "scene" with 3-7 items showing the odd object or situation. Set "listener".',
};

const SCENE_HELP = 'A "scene" is a picture composed of emoji on a 16:10 canvas: "bg" is one of park, street, office, kitchen, beach, market, classroom, station, livingroom, restaurant, yard, store, plain; each item has "e" (exactly one widely supported emoji), "x" and "y" (0-100, the centre; ground objects have y 50-88, sky objects y 5-30), "s" (size 0.6-3) and "flip". "description" is 50-90 words stating precisely what is where and who is doing what.';

export async function generateSpeaking(task: number, progress: Progress): Promise<SpeakingPrompt> {
  progress('Writing a new prompt…');
  const card = obj({ title: str, emoji: str, facts: arr(str) });
  const schema = obj({
    prompt: str, listener: str, topic: str, checks: arr(str), choices: arr(str),
    scene: obj({ bg: str, description: str, items: arr(obj({ e: str, x: { type: 'number' }, y: { type: 'number' }, s: { type: 'number' }, flip: { type: 'boolean' } })) }),
    compare: obj({ intro: str, a: card, b: card, twist: str, c: card }),
  });
  const avoid = allSpeaking().filter((p) => p.task === task).map((p) => p.prompt.slice(0, 70)).slice(-40);
  const system = `You write original practice prompts for the CELPIP-General Speaking test: short, plain, everyday Canadian situations, Canadian spelling. ${SCENE_HELP} Fields that do not apply are empty ("" or [] or an object with empty values). "checks" has 2-4 concrete things a rater would check for this prompt. "topic" is one lowercase tag.`;
  type G = Omit<SpeakingPrompt, 'id' | 'task' | 'choices'> & { choices: string[] };
  const { data } = await textJson<G>(system, `Write one prompt for Task ${task}. ${SP_BRIEF[task]}\nDomain: ${pickDomain()}.\nAvoid these existing situations: ${avoid.join(' | ') || 'none'}.`, schema);
  const needScene = [3, 4, 8].includes(task);
  if (needScene && !((data.scene?.items?.length ?? 0) >= 3 && data.scene?.description)) throw new AiError('The generated prompt had no usable picture. Try again.');
  if (task === 5 && !(data.compare?.a?.facts?.length && data.compare?.c?.facts?.length)) throw new AiError('The generated prompt had no option cards. Try again.');
  if (task === 6 && data.choices?.length !== 2) throw new AiError('The generated prompt did not have two choices. Try again.');
  const BGS = ['park', 'street', 'office', 'kitchen', 'beach', 'market', 'classroom', 'station', 'livingroom', 'restaurant', 'yard', 'store', 'plain'];
  const item: SpeakingPrompt = {
    id: `G-S-${newId()}`, task: task as SpeakingPrompt['task'], prompt: data.prompt, topic: data.topic || 'general',
    checks: (data.checks || []).slice(0, 4),
    ...(data.listener ? { listener: data.listener } : {}),
    ...(needScene ? { scene: { ...data.scene!, bg: (BGS.includes(data.scene!.bg) ? data.scene!.bg : 'plain') as NonNullable<SpeakingPrompt['scene']>['bg'],
      items: data.scene!.items.map((i) => ({ ...i, x: Math.max(4, Math.min(96, i.x)), y: Math.max(4, Math.min(96, i.y)), s: Math.max(0.6, Math.min(3, i.s || 1)) })) } } : {}),
    ...(task === 5 ? { compare: data.compare } : {}),
    ...(task === 6 ? { choices: [data.choices[0], data.choices[1]] as [string, string] } : {}),
  };
  await addGenerated('speaking', item);
  return item;
}

export async function generateWriting(task: 1 | 2, progress: Progress): Promise<WritingPrompt> {
  progress('Writing a new prompt…');
  const schema = obj({ scenario: str, recipient: str, register: { type: 'string', enum: ['formal', 'semi-formal', 'informal'] }, bullets: arr(str), surveyTitle: str, optionA: str, optionB: str, topic: str });
  const avoid = allWriting().filter((p) => p.task === task).map((p) => p.scenario.slice(0, 70)).slice(-40);
  const brief = task === 1
    ? 'Task 1 (email): "scenario" of 2-4 sentences, "recipient", "register", and 3 or 4 "bullets" each starting with a verb (Describe, Explain, Suggest, Ask, Apologize, Thank). Survey fields are "".'
    : 'Task 2 (survey): "scenario" saying who runs the survey and why (1-3 sentences), "surveyTitle", and two genuinely defensible options "optionA" and "optionB" with a concrete trade-off. "recipient" is "", "bullets" is [], "register" is "semi-formal".';
  const { data } = await textJson<Omit<WritingPrompt, 'id' | 'task'>>(
    'You write original practice prompts for the CELPIP-General Writing test: short, plain, everyday Canadian situations, Canadian spelling. "topic" is one lowercase tag.',
    `Write one prompt. ${brief}\nDomain: ${pickDomain()}.\nAvoid these existing situations: ${avoid.join(' | ') || 'none'}.`, schema);
  if (task === 1 && !((data.bullets || []).length >= 3 && data.recipient)) throw new AiError('The generated prompt was incomplete. Try again.');
  if (task === 2 && !(data.optionA && data.optionB)) throw new AiError('The generated prompt was incomplete. Try again.');
  const item: WritingPrompt = task === 1
    ? { id: `G-W-${newId()}`, task, scenario: data.scenario, recipient: data.recipient, register: data.register, bullets: data.bullets!.slice(0, 4), topic: data.topic || 'general' }
    : { id: `G-W-${newId()}`, task, scenario: data.scenario, surveyTitle: data.surveyTitle, optionA: data.optionA, optionB: data.optionB, topic: data.topic || 'general' };
  await addGenerated('writing', item);
  return item;
}

export const canGenerate = () => !!(getState().settings.geminiKey.trim() || getState().settings.anthropicKey.trim());
