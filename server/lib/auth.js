// Passwords: scrypt with a per-user salt. Sessions: stateless tokens signed with a server-side key.
import { scrypt, randomBytes, timingSafeEqual, createHmac, createHash } from 'node:crypto';

const N = 32768, R = 8, P = 1, KEYLEN = 32;
const b64 = (b) => Buffer.from(b).toString('base64url');

function serverKey() {
  const base = process.env.SESSION_SECRET || process.env.BLOB_READ_WRITE_TOKEN;
  if (!base) throw new Error('Server is missing its signing key');
  return createHmac('sha256', base).update('celpip-coach-session-v1').digest();
}

const derive = (password, salt) => new Promise((ok, no) =>
  scrypt(password.normalize('NFKC'), salt, KEYLEN, { N, r: R, p: P, maxmem: 128 * N * R * 2 }, (e, k) => (e ? no(e) : ok(k))));

export async function hashPassword(password) {
  const salt = randomBytes(16);
  return { s: b64(salt), h: b64(await derive(password, salt)) };
}

export async function checkPassword(password, rec) {
  if (!rec?.s || !rec?.h) return false;
  const want = Buffer.from(rec.h, 'base64url');
  const got = await derive(password, Buffer.from(rec.s, 'base64url'));
  return want.length === got.length && timingSafeEqual(want, got);
}

// Recovery code: shown once at sign-up, the only way to reset a forgotten password (the service sends no email).
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function newRecovery() {
  const bytes = randomBytes(20);
  const chars = [...bytes].map((x) => ALPHABET[x % 32]);
  const code = [0, 5, 10, 15].map((i) => chars.slice(i, i + 5).join('')).join('-');
  return { code, rec: hashRecovery(code) };
}
const cleanCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export function hashRecovery(code, salt = b64(randomBytes(12))) {
  return { s: salt, h: b64(createHash('sha256').update(`${salt}:${cleanCode(code)}`).digest()) };
}
export function checkRecovery(code, rec) {
  if (!rec?.s || !rec?.h || cleanCode(code).length !== 20) return false;
  const a = Buffer.from(hashRecovery(code, rec.s).h), b = Buffer.from(rec.h);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const normEmail = (e) => String(e || '').trim().toLowerCase();
export const validEmail = (e) => e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
export const uidOf = (email) => createHash('sha256').update(`celpip-coach:${email}`).digest('hex').slice(0, 40);

const DAY = 86400;
export function signToken(uid, pv, days = 180) {
  const payload = b64(JSON.stringify({ u: uid, p: pv, e: Math.floor(Date.now() / 1000) + days * DAY }));
  return `${payload}.${b64(createHmac('sha256', serverKey()).update(payload).digest())}`;
}
export function readToken(token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return null;
  const want = createHmac('sha256', serverKey()).update(payload).digest();
  const got = Buffer.from(sig, 'base64url');
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const t = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return t.e > Date.now() / 1000 && typeof t.u === 'string' ? t : null;
  } catch { return null; }
}
