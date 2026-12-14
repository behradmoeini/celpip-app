// What a new person has already been asked at the start, so that no question comes twice.
// The order is: sign in or create an account, then the Gemini key (only if none is set), then the last test scores.
export type Asked = 'account' | 'key';
const name = (what: Asked) => (what === 'account' ? 'cc.accountAsked' : 'cc.keyAsked');

export function wasAsked(what: Asked): boolean {
  try { return localStorage.getItem(name(what)) === '1'; } catch { return false; }
}

export function markAsked(what: Asked): void {
  try { localStorage.setItem(name(what), '1'); } catch { /* private mode: asked again next time */ }
}
