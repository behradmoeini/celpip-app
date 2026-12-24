// What this device has already been asked, so that no question comes twice.
// 'account': the Android app's "Continue without an account" was chosen (see ui/gate.tsx).
// 'key': the Gemini key page was answered; it comes after signing in, then the last test scores.
export type Asked = 'account' | 'key';
const name = (what: Asked) => (what === 'account' ? 'cc.accountAsked' : 'cc.keyAsked');

export function wasAsked(what: Asked): boolean {
  try { return localStorage.getItem(name(what)) === '1'; } catch { return false; }
}

export function markAsked(what: Asked): void {
  try { localStorage.setItem(name(what), '1'); } catch { /* private mode: asked again next time */ }
}
