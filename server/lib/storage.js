// One private JSON document per user. On Vercel this is a private Blob store; locally (tests) it is a folder.
// Writes are conditional on the version read, so two devices cannot silently overwrite each other.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const LOCAL = process.env.LOCAL_STORE_DIR;
const key = (uid) => `users/${uid}.json`;

export class Conflict extends Error {}
let localQueue = Promise.resolve();

async function localRead(uid) {
  try {
    const body = await fs.readFile(path.join(LOCAL, `${uid}.json`), 'utf8');
    return { doc: JSON.parse(body), etag: createHash('sha1').update(body).digest('hex') };
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}

export async function readUser(uid) {
  if (LOCAL) return localRead(uid);
  const { get } = await import('@vercel/blob');
  const r = await get(key(uid), { access: 'private', useCache: false });
  if (!r || r.statusCode !== 200) return null;
  const body = await new Response(r.stream).text();
  return { doc: JSON.parse(body), etag: r.blob.etag };
}

// etag === null: create, fails if the user already exists. Otherwise: replace only if unchanged since it was read.
export async function writeUser(uid, doc, etag) {
  const body = JSON.stringify(doc);
  if (LOCAL) {
    // One writer at a time, and replace the file in one step, so a reader never sees half a document.
    const run = localQueue.then(async () => {
      await fs.mkdir(LOCAL, { recursive: true });
      const cur = await localRead(uid);
      if (etag === null ? cur : !cur || cur.etag !== etag) throw new Conflict();
      const tmp = path.join(LOCAL, `${uid}.${process.pid}.tmp`);
      await fs.writeFile(tmp, body);
      await fs.rename(tmp, path.join(LOCAL, `${uid}.json`));
    });
    localQueue = run.catch(() => undefined);
    return run;
  }
  const { put, BlobPreconditionFailedError } = await import('@vercel/blob');
  try {
    await put(key(uid), body, {
      access: 'private', addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60,
      ...(etag === null ? { allowOverwrite: false } : { allowOverwrite: true, ifMatch: etag }),
    });
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError || /already exists/i.test(e?.message || '')) throw new Conflict();
    throw e;
  }
}

export async function deleteUser(uid) {
  if (LOCAL) { await fs.rm(path.join(LOCAL, `${uid}.json`), { force: true }); return; }
  const { del } = await import('@vercel/blob');
  await del(key(uid));
}
