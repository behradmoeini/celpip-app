// Validates every JSON file in src/content/seed against the content model.
// Usage: node scripts/validate-content.mjs [file ...]
import fs from 'node:fs';
import path from 'node:path';

const dir = 'src/content/seed';
const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => path.join(dir, f));

const QTYPES = new Set(['gist', 'detail', 'reason', 'inference', 'attitude', 'attribution', 'purpose', 'prediction',
  'true-statement', 'paraphrase', 'tone', 'function', 'extrapolation', 'lookup', 'connector', 'not-given', 'computed']);
const TRAPS = new Set(['echo', 'wrong-speaker', 'rejected', 'too-strong', 'partly-true', 'attribute-swap', 'merged', 'added-cause', 'opposite']);
const BGS = new Set(['park', 'street', 'office', 'kitchen', 'beach', 'market', 'classroom', 'station', 'livingroom', 'restaurant', 'yard', 'store', 'plain']);
const DECKS = new Set(['paraphrase', 'idiom', 'phrasal', 'stance', 'collocation', 'feeling', 'precision']);

let errors = 0;
const ids = new Set();
const err = (file, id, msg) => { errors++; console.log(`ERROR ${path.basename(file)} ${id}: ${msg}`); };
const warn = (file, id, msg) => console.log(`warn  ${path.basename(file)} ${id}: ${msg}`);
const words = (s) => (s.trim().match(/\S+/g) || []).length;
const str = (v) => typeof v === 'string' && v.trim().length > 0;

function uid(file, id) {
  if (!str(id)) return err(file, '?', 'missing id');
  if (ids.has(id)) err(file, id, 'duplicate id');
  ids.add(id);
}

function mcq(file, q, nOpts = 4, stemOptional = false) {
  uid(file, q.id);
  if (!stemOptional && !str(q.stem)) err(file, q.id, 'missing stem');
  if (!Array.isArray(q.options) || q.options.length !== nOpts) err(file, q.id, `needs ${nOpts} options`);
  else {
    if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== nOpts) err(file, q.id, 'duplicate options');
    if (!q.options.every(str)) err(file, q.id, 'empty option');
  }
  if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= nOpts) err(file, q.id, 'bad answer index');
  if (!str(q.explain)) err(file, q.id, 'missing explain');
  if (!QTYPES.has(q.qtype)) err(file, q.id, `bad qtype ${q.qtype}`);
  if (q.trap && !TRAPS.has(q.trap)) err(file, q.id, `bad trap ${q.trap}`);
}

const L_SPEC = {
  1: { sections: 3, q: 8, words: [380, 520], speakers: 2 },
  2: { sections: 1, q: 5, words: [310, 420], speakers: 2 },
  3: { sections: 1, q: 6, words: [330, 440], speakers: 2 },
  4: { sections: 1, q: 5, words: [165, 250], speakers: 1 },
  5: { sections: 1, q: 8, words: [400, 500], speakers: 3 },
  6: { sections: 1, q: 6, words: [420, 540], speakers: 1 },
};

function listening(file, p) {
  uid(file, p.id);
  const spec = L_SPEC[p.part];
  if (!spec) return err(file, p.id, 'bad part');
  for (const k of ['set', 'title', 'context']) if (!str(p[k])) err(file, p.id, `missing ${k}`);
  if (![1, 2, 3].includes(p.tier)) err(file, p.id, 'bad tier');
  if (!Array.isArray(p.speakers) || p.speakers.length !== spec.speakers) err(file, p.id, `needs ${spec.speakers} speakers`);
  const sp = new Set((p.speakers || []).map((s) => s.id));
  for (const s of p.speakers || []) {
    if (!str(s.name) || !['m', 'f'].includes(s.gender)) err(file, p.id, `bad speaker ${s.id}`);
    if (p.part === 5 && (!str(s.tag) || !str(s.emoji))) err(file, p.id, `part 5 speaker ${s.id} needs tag and emoji`);
  }
  if (!Array.isArray(p.sections) || p.sections.length !== spec.sections) return err(file, p.id, `needs ${spec.sections} sections`);
  let w = 0, q = 0;
  const answers = [];
  for (const sec of p.sections) {
    for (const t of sec.turns || []) {
      if (!sp.has(t.s)) err(file, p.id, `turn speaker ${t.s} not declared`);
      if (!str(t.text)) err(file, p.id, 'empty turn');
      w += words(t.text || '');
    }
    for (const x of sec.questions || []) { mcq(file, x); q++; answers.push(x.answer); }
    if (p.part === 1 && ![2, 3].includes((sec.questions || []).length)) err(file, p.id, 'part 1 sections need 2 or 3 questions');
  }
  if (q !== spec.q) err(file, p.id, `needs ${spec.q} questions, has ${q}`);
  if (w < spec.words[0] || w > spec.words[1]) err(file, p.id, `script is ${w} words, expected ${spec.words[0]}-${spec.words[1]}`);
  keySpread(file, p.id, answers);
}

function keySpread(file, id, answers, n = 4) {
  const counts = Array(n).fill(0);
  answers.forEach((a) => counts[a]++);
  if (answers.length >= 5 && Math.max(...counts) > Math.ceil(answers.length * 0.5)) warn(file, id, `answer positions unbalanced ${counts.join('/')}`);
}

const R_SPEC = {
  1: { q: 6, cloze: 5, words: [300, 400], clozeWords: [85, 150] },
  2: { q: 3, cloze: 5, words: [0, 0], clozeWords: [130, 200] },
  3: { q: 9, cloze: 0, words: [360, 430] },
  4: { q: 5, cloze: 5, words: [330, 400], clozeWords: [85, 160] },
};

function reading(file, p) {
  uid(file, p.id);
  const spec = R_SPEC[p.part];
  if (!spec) return err(file, p.id, 'bad part');
  for (const k of ['set', 'title']) if (!str(p[k])) err(file, p.id, `missing ${k}`);
  if (![1, 2, 3].includes(p.tier)) err(file, p.id, 'bad tier');
  if (p.part !== 2) {
    const w = words(p.passage || '');
    if (w < spec.words[0] || w > spec.words[1]) err(file, p.id, `passage is ${w} words, expected ${spec.words[0]}-${spec.words[1]}`);
  }
  if (p.part === 2) {
    const d = p.diagram;
    if (!d || !Array.isArray(d.columns) || !Array.isArray(d.rows)) err(file, p.id, 'part 2 needs a diagram');
    else {
      if (d.rows.length < 3 || d.rows.length > 5) err(file, p.id, 'diagram needs 3-5 rows');
      for (const r of d.rows) if (r.length !== d.columns.length) err(file, p.id, 'diagram row width differs from columns');
      if (!str(d.footer)) warn(file, p.id, 'diagram has no footer condition');
    }
  }
  if (p.part === 3) {
    const labels = (p.passage || '').split(/\n\s*\n/).map((x) => x.trim().slice(0, 3));
    if (labels.join('|') !== 'A. |B. |C. |D. ') err(file, p.id, 'part 3 passage needs four paragraphs starting "A. " .. "D. "');
  }
  if ((p.questions || []).length !== spec.q) err(file, p.id, `needs ${spec.q} questions`);
  const answers = [];
  for (const x of p.questions || []) {
    mcq(file, x, p.part === 3 ? 5 : 4);
    answers.push(x.answer);
    if (p.part === 3 && x.options.join('') !== 'ABCDE') err(file, x.id, 'part 3 options must be A,B,C,D,E');
  }
  if (p.part === 3) {
    const e = answers.filter((a) => a === 4).length;
    if (e < 1 || e > 3) err(file, p.id, `part 3 needs 1-3 "E" keys, has ${e}`);
  } else keySpread(file, p.id, answers);
  if (spec.cloze) {
    const c = p.cloze;
    if (!c || !str(c.text) || !Array.isArray(c.blanks) || c.blanks.length !== spec.cloze) return err(file, p.id, `needs cloze with ${spec.cloze} blanks`);
    for (let i = 1; i <= spec.cloze; i++) if (!c.text.includes(`{{${i}}}`)) err(file, p.id, `cloze text lacks {{${i}}}`);
    const cw = words(c.text.replace(/\{\{\d\}\}/g, 'x'));
    if (cw < spec.clozeWords[0] || cw > spec.clozeWords[1]) err(file, p.id, `cloze is ${cw} words, expected ${spec.clozeWords[0]}-${spec.clozeWords[1]}`);
    for (const b of c.blanks) mcq(file, b, 4, true);
    keySpread(file, p.id + '-cloze', c.blanks.map((b) => b.answer));
  } else if (p.cloze) err(file, p.id, 'unexpected cloze');
}

const isEmoji = (s) => str(s) && [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].length === 1 && /\p{Extended_Pictographic}/u.test(s);

function scene(file, id, sc) {
  if (!sc || !BGS.has(sc.bg)) return err(file, id, 'scene needs a valid bg');
  if (!Array.isArray(sc.items) || sc.items.length < 3) return err(file, id, 'scene needs at least 3 items');
  for (const it of sc.items) {
    if (!isEmoji(it.e)) err(file, id, `scene item is not a single emoji: ${JSON.stringify(it.e)}`);
    if (!(it.x >= 0 && it.x <= 100 && it.y >= 0 && it.y <= 100)) err(file, id, 'scene item out of range');
    if (it.s !== undefined && !(it.s >= 0.5 && it.s <= 3.5)) err(file, id, 'scene item size out of range');
  }
  if (words(sc.description || '') < 40) err(file, id, 'scene description too short (min 40 words)');
}

function card(file, id, c, name) {
  if (!c || !str(c.title) || !isEmoji(c.emoji) || !Array.isArray(c.facts) || c.facts.length < 3 || c.facts.length > 5) err(file, id, `bad option card ${name}`);
}

function speaking(file, p) {
  uid(file, p.id);
  if (![1, 2, 3, 4, 5, 6, 7, 8].includes(p.task)) return err(file, p.id, 'bad task');
  if (!str(p.prompt)) err(file, p.id, 'missing prompt');
  if (!str(p.topic)) err(file, p.id, 'missing topic');
  if (!Array.isArray(p.checks) || p.checks.length < 2 || p.checks.length > 4) err(file, p.id, 'needs 2-4 checks');
  if ([3, 4, 8].includes(p.task)) {
    scene(file, p.id, p.scene);
    if (p.scene && p.task === 3 && p.scene.items.length < 10) err(file, p.id, 'task 3 scene needs at least 10 items');
    if (p.scene && p.task === 4 && p.scene.items.length < 6) err(file, p.id, 'task 4 scene needs at least 6 items');
  } else if (p.scene) err(file, p.id, 'unexpected scene');
  if (p.task === 5) {
    const c = p.compare;
    if (!c || !str(c.intro) || !str(c.twist)) err(file, p.id, 'task 5 needs compare.intro and compare.twist');
    else { card(file, p.id, c.a, 'a'); card(file, p.id, c.b, 'b'); card(file, p.id, c.c, 'c'); }
  }
  if (p.task === 6 && !(Array.isArray(p.choices) && p.choices.length === 2 && p.choices.every(str))) err(file, p.id, 'task 6 needs two choices');
  if ([1, 5, 6, 8].includes(p.task) && !str(p.listener)) err(file, p.id, 'needs listener');
}

function writing(file, p) {
  uid(file, p.id);
  if (!str(p.scenario) || !str(p.topic)) err(file, p.id, 'missing scenario/topic');
  if (p.task === 1) {
    if (!str(p.recipient)) err(file, p.id, 'missing recipient');
    if (!['formal', 'semi-formal', 'informal'].includes(p.register)) err(file, p.id, 'bad register');
    if (!Array.isArray(p.bullets) || p.bullets.length < 3 || p.bullets.length > 4) err(file, p.id, 'needs 3-4 bullets');
  } else if (p.task === 2) {
    for (const k of ['surveyTitle', 'optionA', 'optionB']) if (!str(p[k])) err(file, p.id, `missing ${k}`);
  } else err(file, p.id, 'bad task');
}

function vocab(file, v) {
  uid(file, v.id);
  if (!DECKS.has(v.deck)) err(file, v.id, 'bad deck');
  for (const k of ['front', 'back', 'example']) if (!str(v[k])) err(file, v.id, `missing ${k}`);
  if (!Array.isArray(v.distractors) || v.distractors.length !== 3 || !v.distractors.every(str)) err(file, v.id, 'needs 3 distractors');
  else if (new Set([v.back, ...v.distractors].map((x) => x.toLowerCase())).size !== 4) err(file, v.id, 'distractor duplicates the answer');
}

function shadow(file, s) {
  uid(file, s.id);
  if (!str(s.text) || !str(s.focus)) err(file, s.id, 'missing text/focus');
  const w = words(s.text || '');
  if (w < 8 || w > 28) err(file, s.id, `shadow line is ${w} words, expected 8-28`);
}

const counts = {};
for (const file of files) {
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { err(file, '-', 'invalid JSON: ' + e.message); continue; }
  const run = (key, fn) => {
    if (data[key] === undefined) return;
    if (!Array.isArray(data[key])) return err(file, key, 'must be an array');
    data[key].forEach((x) => fn(file, x));
    counts[key] = (counts[key] || 0) + data[key].length;
  };
  run('listening', listening);
  run('reading', reading);
  run('speaking', speaking);
  run('writing', writing);
  run('vocab', vocab);
  run('shadow', shadow);
  const known = ['listening', 'reading', 'speaking', 'writing', 'vocab', 'shadow'];
  for (const k of Object.keys(data)) if (!known.includes(k)) err(file, k, 'unknown top-level key');
}
console.log(JSON.stringify(counts));
console.log(errors ? `FAILED with ${errors} error(s)` : 'OK');
process.exit(errors ? 1 : 0);
