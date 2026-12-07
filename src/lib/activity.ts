// Counts audio that is playing and recordings that are running, so that nothing (ads in the Play build)
// interrupts them. <audio controls> elements on a page are checked directly.

let audio = 0;
let rec = 0;

export const audioStarted = () => { audio++; };
export const audioEnded = () => { audio = Math.max(0, audio - 1); };
export const recStarted = () => { rec++; };
export const recEnded = () => { rec = Math.max(0, rec - 1); };

/** True when no audio is playing, no device voice is speaking and no recording is running. */
export function mediaIdle(): boolean {
  if (audio > 0 || rec > 0) return false;
  if (typeof document === 'undefined') return true;
  for (const el of Array.from(document.querySelectorAll('audio, video')) as HTMLMediaElement[]) if (!el.paused && !el.ended) return false;
  if (typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking) return false;
  return true;
}
