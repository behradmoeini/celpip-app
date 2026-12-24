// "CELPIP Coach was updated, here is what changed": shown once after an update, whoever delivered it (the website, the
// app's own updater or Google Play). The lines are release-notes.md, built into every version, so this works offline.
// The running version is the lines themselves: a build with unchanged lines shows nothing again.
import raw from '../../release-notes.md?raw';

export const MAX_LINES = 5;

/** The lines of release-notes.md; never empty. */
export function noteLines(text: string): string[] {
  const l = text.split('\n').map((s) => s.trim().replace(/^[-*]\s+/, '')).filter((s) => s && !s.startsWith('#')).slice(0, MAX_LINES);
  return l.length ? l : ['Small bug fixes.'];
}

export function notesId(lines: string[]): string {
  let h = 5381;
  for (const c of lines.join('\n')) h = ((h * 33) ^ c.codePointAt(0)!) >>> 0;
  return h.toString(36);
}

/** On opening: show the list, only remember it (first visit), or nothing (already seen). */
export function decide(seen: string | null, running: string, usedBefore: boolean): 'show' | 'record' | 'nothing' {
  if (seen === running) return 'nothing';
  return seen !== null || usedBefore ? 'show' : 'record';
}

const KEY = 'cc.notesSeen';
// Written only when a person has done something here, so on a first visit none of them exists. They tell a copy
// that was updated from a version without this feature from a new one.
const USED = ['cc.profile', 'cc.settings', 'cc.days', 'cc.srs', 'cc.account', 'cc.accountAsked', 'cc.keyAsked'];

export const NOTES = noteLines(raw);
const running = notesId(NOTES);
let pending = false;

/** Called once at start-up, before anything on the page can write one of the keys above. */
export function checkWhatsNew(): void {
  try {
    const what = decide(localStorage.getItem(KEY), running, USED.some((k) => localStorage.getItem(k) !== null));
    if (what === 'show') pending = true;
    if (what === 'record') localStorage.setItem(KEY, running);
  } catch { /* storage blocked: nothing is remembered, so nothing is shown */ }
}

export const whatsNewPending = () => pending;
export function whatsNewSeen(): void {
  pending = false;
  try { localStorage.setItem(KEY, running); } catch { /* the list may appear once more */ }
}
