// Stops a release whose app code changed while release-notes.md did not. Needs only Node, no installed packages.
//   node scripts/release-notes.mjs               website and sideload APK: compares with the live site's version.json
//   node scripts/release-notes.mjs play          Google Play bundle: also compares with the last bundle built on this computer
//   node scripts/release-notes.mjs play-built    after a Play bundle: remembers its commit in the local git ref
//                                                refs/play-builds/<versionCode> (never pushed)
// vite.config.ts uses releaseInfo() to put the lines and the code hash into version.json.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const LIVE = 'https://celpipcoach.vercel.app/version.json'; // SITE in src/lib/update.ts
const NOTES = 'release-notes.md';
const GRADLE = 'android/app/build.gradle';
const CODE = ['src', 'public', 'index.html', GRADLE, 'android/app/src/main/java', 'android/app/src/main/AndroidManifest.xml', 'android/app/src/sideload', 'android/app/src/play'];
const MAX_LINES = 5, MAX_CHARS = 120;

const linesOf = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);
const walk = (p) => !fs.existsSync(p) ? [] : fs.statSync(p).isDirectory()
  ? fs.readdirSync(p).filter((f) => !f.startsWith('.')).sort().flatMap((f) => walk(path.posix.join(p, f))) : [p];

/** The lines without their dashes, and a hash of the app's own source files (the same on every computer). */
export function releaseInfo() {
  const h = createHash('sha256');
  for (const f of CODE.flatMap(walk)) h.update(f).update('\0').update(createHash('sha256').update(fs.readFileSync(f)).digest());
  return { notes: linesOf(fs.readFileSync(NOTES, 'utf8')).map((l) => l.replace(/^-\s+/, '')), code: h.digest('hex').slice(0, 16) };
}

/** What is wrong with the notes compared with an earlier release, or null. */
export function compare(now, before, name) {
  if (!before || !Array.isArray(before.notes) || !before.code) return null; // released before this check existed
  if (before.code === now.code || before.notes.join('\n') !== now.notes.join('\n')) return null;
  return `the app changed since ${name} but ${NOTES} did not. Rewrite ${NOTES}: 1 to ${MAX_LINES} short plain lines saying what is new for the user. `
    + 'For something tiny say where, e.g. "- Small bug fixes in listening."';
}

export function badFormat(text) {
  const l = linesOf(text);
  if (l.length < 1 || l.length > MAX_LINES) return `${NOTES} has ${l.length} lines; write 1 to ${MAX_LINES}.`;
  const bad = l.find((x) => !x.startsWith('- ') || x.length > MAX_CHARS);
  return bad ? `${NOTES}: every line starts with "- " and has at most ${MAX_CHARS} characters: ${bad}` : null;
}

const git = (...a) => { try { return execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const playCode = () => Number(/play\s*\{[^}]*?versionCode\s+(\d+)/.exec(fs.readFileSync(GRADLE, 'utf8'))?.[1] || 0);

/** The last Play bundle with a lower versionCode that was built on this computer. */
function comparePlay(now) {
  const code = playCode();
  const last = git('for-each-ref', '--format=%(refname)', 'refs/play-builds').split('\n').map((r) => Number(r.split('/').pop())).filter((c) => c && c < code).sort((a, b) => b - a)[0];
  if (!last) return null;
  const ref = `refs/play-builds/${last}`;
  const changed = git('diff', '--name-only', ref, '--', ...CODE) || git('ls-files', '--others', '--exclude-standard', '--', ...CODE);
  const notes = linesOf(git('show', `${ref}:${NOTES}`)).map((l) => l.replace(/^-\s+/, ''));
  return compare(now, { notes, code: changed ? 'changed' : now.code }, `Play build ${last}`);
}

async function main(mode) {
  if (mode === 'play-built') { git('update-ref', `refs/play-builds/${playCode()}`, 'HEAD'); return; }
  let problem = badFormat(fs.readFileSync(NOTES, 'utf8'));
  const now = releaseInfo();
  if (!problem && mode === 'play') problem = comparePlay(now);
  if (!problem) {
    try {
      const r = await fetch(`${LIVE}?t=${Date.now()}`, { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      problem = compare(now, await r.json(), 'the version on the website');
    } catch (e) { console.warn(`What's new: could not read ${LIVE} (${e.message}), so ${NOTES} was not compared with the live version.`); }
  }
  if (!problem) { console.log(`${NOTES} is fine.`); return; }
  // Vercel also builds previews of other branches; those are not a release.
  const preview = !!process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production';
  console.error(`\nWhat's new: ${problem}\n`);
  if (!preview) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) await main(process.argv[2]);
