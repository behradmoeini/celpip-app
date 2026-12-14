// Merging the device copy with the account copy. The result does not depend on which side is which,
// so two devices that merge the same two copies end up with exactly the same data and stop exchanging it.
import { DEFAULT_SETTINGS, emptyGen, type Attempt, type CloudDoc, type Generated, type SrsCard } from './store';

/** JSON with object keys in a fixed order: equal data gives equal text. */
export function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map((x) => stable(x === undefined ? null : x)).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stable(o[k])}`).join(',')}}`;
  }
  return JSON.stringify(v ?? null);
}

/** Later timestamp wins; on a tie the choice is still the same on every device. */
function later<T>(a: T, at: number, b: T, bt: number): [T, number] {
  if (at !== bt) return at > bt ? [a, at] : [b, bt];
  const sa = stable(a), sb = stable(b);
  return sa.length !== sb.length ? (sa.length > sb.length ? [a, at] : [b, bt]) : (sa >= sb ? [a, at] : [b, bt]);
}

const obj = (x: unknown): Record<string, never> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, never>) : {});
const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);

/** Fills in whatever an older or damaged copy is missing, so the merge never meets an undefined field. */
export function normalize(raw: unknown): CloudDoc {
  const d = obj(raw) as Partial<CloudDoc>;
  const s = obj(d.settings) as Partial<CloudDoc['settings']>;
  const { geminiKey: _g, anthropicKey: _a, ...defaults } = DEFAULT_SETTINGS;
  const g = obj(d.generated) as Partial<Generated>;
  const list = <T,>(x: unknown) => (Array.isArray(x) ? (x as T[]).filter((i) => i && typeof (i as { id?: unknown }).id === 'string') : []);
  return {
    v: 1,
    settings: { ...defaults, ...s, models: { ...defaults.models, ...obj(s.models) } },
    settingsAt: num(d.settingsAt),
    profile: { onboarded: false, target: 12, ...obj(d.profile) },
    profileAt: num(d.profileAt),
    attempts: list<Attempt>(d.attempts),
    generated: { ...emptyGen(), listening: list(g.listening), reading: list(g.reading), speaking: list(g.speaking), writing: list(g.writing) },
    srs: obj(d.srs), days: obj(d.days), del: obj(d.del),
  };
}

export function mergeDocs(x: CloudDoc, y: CloudDoc): CloudDoc {
  const del: Record<string, number> = { ...x.del };
  for (const [k, t] of Object.entries(y.del)) del[k] = Math.max(num(del[k]), num(t));

  const byId = new Map<string, Attempt>();
  for (const a of [...x.attempts, ...y.attempts]) {
    if (del[a.id]) continue;
    const cur = byId.get(a.id);
    byId.set(a.id, cur ? later(cur, cur.u ?? cur.ts, a, a.u ?? a.ts)[0] : a);
  }
  const attempts = [...byId.values()].sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));

  const gen = emptyGen();
  for (const kind of Object.keys(gen) as (keyof Generated)[]) {
    const seen = new Map<string, { id: string }>();
    for (const it of [...x.generated[kind], ...y.generated[kind]] as { id: string }[]) {
      if (del[`g:${it.id}`]) continue;
      const cur = seen.get(it.id);
      seen.set(it.id, cur ? later(cur, 0, it, 0)[0] : it);
    }
    // Generated ids start with the creation time, so sorting by id keeps the order they were made in.
    (gen[kind] as { id: string }[]) = [...seen.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }

  const srs: Record<string, SrsCard> = { ...x.srs };
  for (const [k, c] of Object.entries(y.srs)) {
    const cur = srs[k];
    srs[k] = cur ? later(cur, cur.t ?? 0, c, c.t ?? 0)[0] : c;
  }

  const days: Record<string, number> = { ...x.days };
  for (const [k, secs] of Object.entries(y.days)) days[k] = Math.max(num(days[k]), num(secs));

  const [settings, settingsAt] = later(x.settings, x.settingsAt, y.settings, y.settingsAt);
  const [profile, profileAt] = later(x.profile, x.profileAt, y.profile, y.profileAt);
  return { v: 1, settings, settingsAt, profile, profileAt, attempts, generated: gen, srs, days, del };
}
