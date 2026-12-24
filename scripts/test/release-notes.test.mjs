// The "what changed" list (src/lib/whatsNew.ts) and the release check (scripts/release-notes.mjs). Run with `npm run test:notes`.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';
import { badFormat, compare, releaseInfo } from '../release-notes.mjs';

const vite = await createServer({ configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { store.set(k, v); }, removeItem: (k) => { store.delete(k); } };
/** A fresh start of the app with the storage as it is now. */
const open = async () => { vite.moduleGraph.invalidateAll(); const m = await vite.ssrLoadModule('/src/lib/whatsNew.ts'); m.checkWhatsNew(); return m; };

try {
  let m = await open();
  assert.equal(m.decide(null, 'b', false), 'record', 'first visit');
  assert.equal(m.decide(null, 'b', true), 'show', 'from a version without this feature');
  assert.equal(m.decide('a', 'b', true), 'show', 'after an update');
  assert.equal(m.decide('a', 'b', false), 'show', 'after an update, nothing practised yet');
  assert.equal(m.decide('b', 'b', true), 'nothing', 'opened again, or a deploy with the same lines');
  assert.deepEqual(m.noteLines('- One.\r\n\n* Two.\n'), ['One.', 'Two.']);
  assert.deepEqual(m.noteLines(''), ['Small bug fixes.']);
  assert.equal(m.noteLines('- a\n- b\n- c\n- d\n- e\n- f').length, 5);
  assert.notEqual(m.notesId(['a', 'b']), m.notesId(['a', 'c']));
  assert.deepEqual(m.NOTES, releaseInfo().notes, 'the app and version.json carry the same lines');

  assert.equal(m.whatsNewPending(), false, 'a new visitor sees nothing');
  store.set('cc.profile', '{"onboarded":true}');
  assert.equal((await open()).whatsNewPending(), false, 'nor at the second visit');
  store.set('cc.notesSeen', 'older');
  assert.equal((await open()).whatsNewPending(), true, 'an update shows the list');
  m = await open();
  assert.equal(m.whatsNewPending(), true, 'until it is closed');
  m.whatsNewSeen();
  assert.equal(m.whatsNewPending(), false);
  assert.equal((await open()).whatsNewPending(), false, 'and never again');
  store.delete('cc.notesSeen');
  assert.equal((await open()).whatsNewPending(), true, 'data from before this feature: an update');

  const v = (code, ...notes) => ({ code, notes });
  assert.equal(compare(v('2', 'new'), v('1', 'old'), 'x'), null);
  assert.equal(compare(v('1', 'old'), v('1', 'old'), 'x'), null, 'only documentation changed');
  assert.equal(compare(v('2', 'new'), { web: 'abc' }, 'x'), null, 'live version from before the check');
  assert.match(compare(v('2', 'old'), v('1', 'old'), 'x'), /did not/);
  assert.equal(badFormat(fs.readFileSync('release-notes.md', 'utf8')), null);
  assert.match(badFormat(''), /0 lines/);
  assert.match(badFormat('no dash'), /starts with/);
  assert.match(badFormat('- a\n'.repeat(6)), /6 lines/);
  console.log('what changed: all checks passed');
} finally { await vite.close(); }
