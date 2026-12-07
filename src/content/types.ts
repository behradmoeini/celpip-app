// Content model. Seed files in src/content/seed/*.json and generated content both follow these shapes.

export type QType =
  | 'gist' | 'detail' | 'reason' | 'inference' | 'attitude' | 'attribution' | 'purpose'
  | 'prediction' | 'true-statement' | 'paraphrase' | 'tone' | 'function' | 'extrapolation'
  | 'lookup' | 'connector' | 'not-given' | 'computed';

export type Trap =
  | 'echo'           // repeats source wording but is wrong
  | 'wrong-speaker'  // true of someone else
  | 'rejected'       // proposed then rejected
  | 'too-strong'     // overstates strength or scope
  | 'partly-true'
  | 'attribute-swap' // right property, wrong item
  | 'merged'         // merges facts from two places
  | 'added-cause'    // adds a cause/purpose never stated
  | 'opposite';

export interface MCQ {
  id: string;
  stem: string;          // question, or a sentence to complete (ends without a period, or contains ___)
  options: string[];     // 4 options (Reading Part 3: exactly ["A","B","C","D","E"])
  answer: number;        // index into options
  explain: string;       // why the key is right, citing the source line; one sentence on the best distractor
  qtype: QType;
  trap?: Trap;           // dominant trap among the distractors
}

export interface Speaker {
  id: string;            // short id used in turns, e.g. "M", "W", "A"
  name: string;
  gender: 'm' | 'f';
  tag?: string;          // Part 5 only: how questions refer to them, e.g. "the woman in the green jacket (left)"
  emoji?: string;        // Part 5 only: avatar
}

export interface Turn { s: string; text: string }

export interface ListeningPart {
  id: string;            // e.g. "L-s1-p1"
  set: string;           // e.g. "s1"
  part: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  context: string;       // shown/spoken before the audio: who, where, about what
  speakers: Speaker[];
  sections: { turns: Turn[]; questions: MCQ[] }[]; // Part 1 has 3 sections; other parts have 1
  tier: 1 | 2 | 3;       // 1 official-sample level, 2 harder, 3 hardest
  audio?: ListeningAudio; // filled from src/content/audio-manifest.json (scripts/build-audio.mjs)
}

export interface ListeningAudio {
  sections: string[];    // one file per section
  cues?: number[][];     // per section: start time (s) of each turn
  questions: string[][]; // per section: one file per spoken question (Parts 1-3 only)
}

export interface Diagram {
  title: string;
  header?: string;
  columns: string[];     // first column is the row label
  rows: string[][];
  footer?: string;       // conditions, small print
}

export interface Cloze {
  intro?: string;        // e.g. "Here is a response to the message."
  text: string;          // contains {{1}} .. {{5}} placeholders
  blanks: MCQ[];         // blanks[i] fills {{i+1}}; stem can be ""
}

export interface ReadingPart {
  id: string;            // e.g. "R-s1-p1"
  set: string;
  part: 1 | 2 | 3 | 4;
  title: string;
  passage: string;       // paragraphs separated by blank lines. Part 3: each paragraph starts with "A. ", "B. ", ...
  diagram?: Diagram;     // Part 2
  questions: MCQ[];      // P1: 6, P2: 3, P3: 9, P4: 5
  cloze?: Cloze;         // P1 reply (5), P2 email (5), P4 reader comment (5)
  tier: 1 | 2 | 3;
}

export type SceneBg =
  | 'park' | 'street' | 'office' | 'kitchen' | 'beach' | 'market' | 'classroom'
  | 'station' | 'livingroom' | 'restaurant' | 'yard' | 'store' | 'plain';

export interface SceneItem {
  e: string;             // one emoji
  x: number;             // 0..100, left to right (centre of item)
  y: number;             // 0..100, top to bottom (centre of item)
  s?: number;            // size multiplier, default 1 (range 0.6..3)
  flip?: boolean;        // mirror horizontally
}

export interface Scene {
  bg: SceneBg;
  items: SceneItem[];
  description: string;   // full prose description of the picture, used for image generation and for the rater
}

export interface OptionCard { title: string; emoji: string; facts: string[] }

export interface SpeakingPrompt {
  id: string;            // e.g. "S-t1-01"
  task: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  prompt: string;        // text exactly as shown to the test taker
  listener?: string;     // who the response is addressed to, e.g. "a close friend", "your manager"
  scene?: Scene;         // tasks 3, 4, 8
  compare?: {            // task 5
    intro: string;       // stage 1 instruction and situation
    a: OptionCard;
    b: OptionCard;
    twist: string;       // stage 2: who suggests the new option and what you must do
    c: OptionCard;       // the newly suggested option to argue against
  };
  choices?: [string, string]; // task 6: the two alternatives ("Talk to X. Explain ...")
  checks: string[];      // 2-4 completeness checks a rater would apply to this prompt
  topic: string;         // domain tag: work, family, housing, community, travel, consumer, health, education, ...
}

export interface WritingPrompt {
  id: string;            // e.g. "W-t1-01"
  task: 1 | 2;
  scenario: string;      // background the test taker reads
  // task 1
  recipient?: string;
  register?: 'formal' | 'semi-formal' | 'informal';
  bullets?: string[];    // 3 or 4
  // task 2
  surveyTitle?: string;
  optionA?: string;
  optionB?: string;
  topic: string;
}

export type Deck = 'paraphrase' | 'idiom' | 'phrasal' | 'stance' | 'collocation' | 'feeling' | 'precision';

export interface VocabItem {
  id: string;
  deck: Deck;
  front: string;         // the item as met in a text or audio
  back: string;          // meaning / paraphrase as it would appear in an option
  example: string;       // one natural sentence in a Canadian everyday or news context
  distractors: string[]; // exactly 3 plausible wrong meanings/paraphrases, same form as `back`
}

export interface ShadowLine { id: string; text: string; focus: string }
