// CELPIP Coach account service: one endpoint, JSON in and out.
//   GET  /api/rpc                -> { ok, googleClientId }
//   POST /api/rpc { op, ... }    -> see the switch below
// The caller's session token goes in the Authorization header. No cookies are used, so any origin may call it.
import { readUser, writeUser, deleteUser, Conflict } from '../lib/storage.js';
import {
  hashPassword, checkPassword, newRecovery, checkRecovery, normEmail, validEmail, uidOf, signToken, readToken,
} from '../lib/auth.js';
import { allow } from '../lib/limit.js';

const MAX_DOC = 3_500_000; // characters of JSON per user

class Fail extends Error {
  constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; }
}

const ipOf = (req) => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
const publicUser = (doc) => ({ email: doc.email, created: doc.created, hasPassword: !!doc.pw, google: !!doc.google });

function needPassword(pw) {
  if (typeof pw !== 'string' || pw.length < 8) throw new Fail(400, 'The password needs at least 8 characters.');
  if (pw.length > 200) throw new Fail(400, 'The password is too long.');
}

async function session(req) {
  const m = /^Bearer (.+)$/.exec(String(req.headers.authorization || ''));
  const t = m && readToken(m[1]);
  if (!t) throw new Fail(401, 'Please sign in again.');
  const got = await readUser(t.u);
  if (!got || got.doc.pv !== t.p) throw new Fail(401, 'Please sign in again.');
  return { uid: t.u, ...got };
}

async function googleEmail(credential) {
  const aud = process.env.GOOGLE_CLIENT_ID;
  if (!aud) throw new Fail(400, 'Google sign-in is not set up on this server.');
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(String(credential || ''))}`);
  const info = r.ok ? await r.json() : null;
  if (!info || info.aud !== aud || !['accounts.google.com', 'https://accounts.google.com'].includes(info.iss)
    || String(info.email_verified) !== 'true' || !(Number(info.exp) > Date.now() / 1000)) {
    throw new Fail(401, 'Google did not confirm this sign-in.');
  }
  return normEmail(info.email);
}

const ops = {
  async signup(req, b) {
    if (!allow(`signup:${ipOf(req)}`, 6, 3600)) throw new Fail(429, 'Too many new accounts from this network. Try again later.');
    const email = normEmail(b.email);
    if (!validEmail(email)) throw new Fail(400, 'Enter a valid email address.');
    needPassword(b.password);
    const uid = uidOf(email);
    if (await readUser(uid)) throw new Fail(409, 'An account with this email already exists. Sign in instead.');
    const rc = newRecovery();
    const doc = { v: 1, email, pw: await hashPassword(b.password), rc: rc.rec, pv: 1, created: Date.now(), rev: 0, updated: 0, data: null };
    try { await writeUser(uid, doc, null); } catch (e) {
      if (e instanceof Conflict) throw new Fail(409, 'An account with this email already exists. Sign in instead.');
      throw e;
    }
    return { token: signToken(uid, doc.pv), user: publicUser(doc), recovery: rc.code };
  },

  async login(req, b) {
    const email = normEmail(b.email);
    if (!allow(`login:${ipOf(req)}`, 20, 600) || !allow(`login:${email}`, 10, 900)) throw new Fail(429, 'Too many attempts. Wait a few minutes.');
    const got = validEmail(email) && typeof b.password === 'string' ? await readUser(uidOf(email)) : null;
    if (!got || !(await checkPassword(b.password, got.doc.pw))) throw new Fail(401, 'Wrong email or password.');
    return { token: signToken(uidOf(email), got.doc.pv), user: publicUser(got.doc) };
  },

  async google(req, b) {
    if (!allow(`google:${ipOf(req)}`, 30, 600)) throw new Fail(429, 'Too many attempts. Wait a few minutes.');
    const email = await googleEmail(b.credential);
    const uid = uidOf(email);
    let got = await readUser(uid);
    if (!got) {
      const doc = { v: 1, email, pw: null, rc: null, google: true, pv: 1, created: Date.now(), rev: 0, updated: 0, data: null };
      try { await writeUser(uid, doc, null); } catch (e) { if (!(e instanceof Conflict)) throw e; }
      got = await readUser(uid);
    } else if (!got.doc.google) {
      // Google has verified the address, which an unverified password sign-up never did: the Google owner takes the account.
      await writeUser(uid, { ...got.doc, google: true }, got.etag).catch(() => undefined);
      got = await readUser(uid);
    }
    return { token: signToken(uid, got.doc.pv), user: publicUser(got.doc) };
  },

  async reset(req, b) {
    const email = normEmail(b.email);
    if (!allow(`reset:${ipOf(req)}`, 10, 900) || !allow(`reset:${email}`, 6, 900)) throw new Fail(429, 'Too many attempts. Wait a few minutes.');
    needPassword(b.password);
    const uid = uidOf(email);
    const got = validEmail(email) ? await readUser(uid) : null;
    if (!got || !checkRecovery(b.recovery, got.doc.rc)) throw new Fail(401, 'The email or the recovery code is wrong.');
    const rc = newRecovery();
    const doc = { ...got.doc, pw: await hashPassword(b.password), rc: rc.rec, pv: got.doc.pv + 1 };
    await writeUser(uid, doc, got.etag);
    return { token: signToken(uid, doc.pv), user: publicUser(doc), recovery: rc.code };
  },

  async password(req, b) {
    const s = await session(req);
    if (!allow(`pw:${s.uid}`, 10, 900)) throw new Fail(429, 'Too many attempts. Wait a few minutes.');
    if (s.doc.pw && !(await checkPassword(String(b.current || ''), s.doc.pw))) throw new Fail(401, 'The current password is wrong.');
    needPassword(b.password);
    const rc = newRecovery();
    const doc = { ...s.doc, pw: await hashPassword(b.password), rc: rc.rec, pv: s.doc.pv + 1 };
    await writeUser(s.uid, doc, s.etag);
    return { token: signToken(s.uid, doc.pv), user: publicUser(doc), recovery: rc.code };
  },

  async me(req) {
    const s = await session(req);
    return { user: publicUser(s.doc), rev: s.doc.rev };
  },

  async pull(req, b) {
    const s = await session(req);
    if (b.rev === s.doc.rev) return { rev: s.doc.rev, same: true };
    return { rev: s.doc.rev, data: s.doc.data };
  },

  async push(req, b) {
    const s = await session(req);
    if (!b.data || typeof b.data !== 'object' || Array.isArray(b.data)) throw new Fail(400, 'Nothing to save.');
    if (JSON.stringify(b.data).length > MAX_DOC) throw new Fail(413, 'Too much data for the cloud copy.');
    if (b.base !== s.doc.rev) throw new Fail(409, 'The cloud copy changed.', { rev: s.doc.rev, data: s.doc.data });
    const doc = { ...s.doc, data: b.data, rev: s.doc.rev + 1, updated: Date.now() };
    try { await writeUser(s.uid, doc, s.etag); } catch (e) {
      if (!(e instanceof Conflict)) throw e;
      const now = await readUser(s.uid);
      throw new Fail(409, 'The cloud copy changed.', now ? { rev: now.doc.rev, data: now.doc.data } : undefined);
    }
    return { rev: doc.rev };
  },

  async delete(req, b) {
    const s = await session(req);
    if (s.doc.pw && !(await checkPassword(String(b.password || ''), s.doc.pw))) throw new Fail(401, 'The password is wrong.');
    await deleteUser(s.uid);
    return { deleted: true };
  },
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method === 'GET') { res.status(200).json({ ok: true, service: 'celpip-coach', googleClientId: process.env.GOOGLE_CLIENT_ID || null }); return; }
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const op = Object.hasOwn(ops, body.op) ? ops[body.op] : null;
    if (!op) throw new Fail(400, 'Unknown request.');
    if (!allow(`all:${ipOf(req)}`, 240, 60)) throw new Fail(429, 'Too many requests. Slow down.');
    res.status(200).json(await op(req, body));
  } catch (e) {
    if (e instanceof Fail) { res.status(e.status).json({ error: e.message, ...(e.extra || {}) }); return; }
    if (e instanceof Conflict) { res.status(409).json({ error: 'The account changed at the same moment. Try again.' }); return; }
    if (e instanceof SyntaxError) { res.status(400).json({ error: 'Bad request.' }); return; }
    console.error('rpc failed', e);
    res.status(500).json({ error: 'The server had a problem. Try again.' });
  }
}
