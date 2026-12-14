// Property check of the merge (src/lib/merge.ts): order-independent, idempotent, deletions win, nothing else is lost.
// Run with `npm run test:merge`, which bundles the module first.
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { mergeDocs, normalize, stable } = await import(process.argv[2]);
import assert from 'node:assert/strict';
let seed = 42; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const pick = (n) => Math.floor(rnd() * n);
function doc() {
  const attempts = []; const del = {}; const srs = {}; const days = {};
  for (let i = 0; i < 12; i++) if (rnd() < 0.6) {
    const a = { id: `a${i}`, kind: 'reading', ref: 'r', ts: 1000 + i, secs: 5, mode: 'quick' };
    if (rnd() < 0.5) { a.u = 2000 + pick(5); if (rnd() < 0.5) a.text = `t${pick(3)}`; }
    if (rnd() < 0.15) del[a.id] = 3000 + pick(3); else attempts.push(a);
  }
  for (let i = 0; i < 6; i++) if (rnd() < 0.5) srs[`v${i}`] = { due: pick(9), interval: pick(4), ease: 2.3, reps: pick(4), lapses: pick(2), ...(rnd() < 0.7 ? { t: pick(4) } : {}) };
  for (let i = 1; i < 6; i++) if (rnd() < 0.5) days[`2026-12-0${i}`] = pick(900);
  const gen = { listening: [], reading: [], speaking: [], writing: [] };
  for (let i = 0; i < 5; i++) if (rnd() < 0.5) { const id = `G-S-${i}`; if (rnd() < 0.2) del[`g:${id}`] = 1; else gen.speaking.push({ id, task: 1, prompt: 'p' }); }
  return normalize({ v: 1, settings: { hideStems: rnd() < 0.5, ttsRate: 1 + pick(3) / 10 }, settingsAt: pick(3), profile: { onboarded: rnd() < 0.5, target: 12, ...(rnd() < 0.5 ? { scores: { L: 9, R: 9, W: 8, S: 8 } } : {}) }, profileAt: pick(3), attempts, generated: gen, srs, days, del });
}
for (let n = 0; n < 3000; n++) {
  const a = doc(), b = doc(), c = doc();
  const ab = mergeDocs(a, b), ba = mergeDocs(b, a);
  assert.equal(stable(ab), stable(ba), 'order must not matter');
  assert.equal(stable(mergeDocs(ab, ab)), stable(ab), 'merging with itself changes nothing');
  assert.equal(stable(mergeDocs(ab, a)), stable(ab), 'merging again with an input changes nothing');
  assert.equal(stable(mergeDocs(mergeDocs(a, b), c)), stable(mergeDocs(a, mergeDocs(b, c))), 'grouping must not matter');
  assert.equal(stable(normalize(JSON.parse(JSON.stringify(ab)))), stable(ab), 'survives a round trip through JSON');
  const ids = new Set(ab.attempts.map((x) => x.id));
  for (const x of [...a.attempts, ...b.attempts]) assert.equal(ids.has(x.id), !ab.del[x.id], 'kept unless deleted');
  for (const k of Object.keys({ ...a.days, ...b.days })) assert.equal(ab.days[k], Math.max(a.days[k] || 0, b.days[k] || 0));
  for (const x of ab.attempts) for (const src of [a, b]) { const o = src.attempts.find((y) => y.id === x.id); if (o) assert.ok((x.u ?? x.ts) >= (o.u ?? o.ts), 'newest version kept'); }
}
// an empty device joining an account keeps the account's profile and settings
const full = normalize({ settings: { hideStems: false }, settingsAt: 5, profile: { onboarded: true, target: 12, scores: { L: 9, R: 9, W: 8, S: 8 } }, profileAt: 0 });
const fresh = normalize({});
assert.equal(mergeDocs(fresh, full).profile.onboarded, true);
assert.equal(mergeDocs(fresh, full).settings.hideStems, false);
console.log('merge: 3000 random cases passed');
