// Runs the account service on this machine with a folder as storage. Used by the tests and for local development.
//   LOCAL_STORE_DIR=/tmp/cc-users SESSION_SECRET=dev node test/local-server.mjs [port]
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

process.env.LOCAL_STORE_DIR ||= path.join(os.tmpdir(), 'celpip-coach-users');
process.env.SESSION_SECRET ||= 'local-development-only';
const { default: handler } = await import('../api/rpc.js');

export function start(port = 8787) {
  const server = http.createServer((req, raw) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      const text = Buffer.concat(chunks).toString();
      try { req.body = text ? JSON.parse(text) : {}; } catch { req.body = text; }
      const res = {
        setHeader: (k, v) => raw.setHeader(k, v),
        status(code) { raw.statusCode = code; return res; },
        json(obj) { raw.setHeader('Content-Type', 'application/json'); raw.end(JSON.stringify(obj)); },
        end: (x) => raw.end(x),
      };
      if (!req.url.startsWith('/api/rpc')) { raw.statusCode = 404; raw.end('not found'); return; }
      await handler(req, res);
    });
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.argv[2] || 8787);
  await start(port);
  console.log(`account service on http://127.0.0.1:${port}/api/rpc, storage in ${process.env.LOCAL_STORE_DIR}`);
}
