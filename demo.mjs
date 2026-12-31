// The college demo runs only on this computer and never uses owner credentials.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { Readable } from 'node:stream';
import { env, base, home, call } from './tests/local.mjs';
import { serve } from './portfolio/service.js';

const address = '127.0.0.1';
const port = 4179;
const origin = 'http://' + address + ':' + port;
const types = { '.css': 'text/css', '.js': 'text/javascript', '.woff': 'font/woff', '.webp': 'image/webp' };

// Only the in-memory settings are changed. All HTTP visitors are guests.
const init = await call('/studio/api/settings', true, {
  phoneBatch: 8, deskBatch: 8, stills: ['P102', 'P010', 'P165', 'P078'],
  contact: { heading: 'Try the contact form', message: 'Local demo only. Use made-up details. No email is sent.',
    thanks: 'Saved for this local session. No email was sent.', form: true }
});
const ratings = await call('/studio/api/ratings', true, {action:'toggle', enabled:true},
  {'Content-Type':'application/json'});
if (!init.ok || !ratings.ok) throw new Error('Demo initialization failed.');

// The demo hides the sign-in controls. The real Worker verifies identity on the server.
const page = home.replace('<script src="/adank/owner.js"></script>',
  '<script>document.getElementById("manage").hidden=true;</script>')
  .replace('<title>ADANK', '<title>Local demo · ADANK')
  .replace('Approved reviews are public. Leave out phone numbers and email addresses.',
           'Local practice only. Use fictional details.');

const server = createServer(async (incoming, out) => {
  function stop(status) { out.writeHead(status); out.end(); }
  try {
    if (incoming.headers.host !== address + ':' + port) return stop(403);
    const url = new URL(incoming.url, origin);
    const method = incoming.method;
    if (url.origin !== origin || !['GET','HEAD','POST'].includes(method)) return stop(403);
    if (method === 'POST' && incoming.headers.origin !== origin) return stop(403);
    if (/^\/adank\/(font\/)?[A-Za-z0-9_-]+\.(css|js|webp|woff)$/.test(url.pathname)) {
      const bytes = await readFile('public' + url.pathname);
      out.writeHead(200, {'Content-Type': types[extname(url.pathname)]});
      return out.end(method === 'HEAD' ? undefined : bytes);
    }
    const parts = [];
    let size = 0;
    for await (const chunk of incoming) {
      size += chunk.length;
      if (size > 16384) return stop(413);
      parts.push(chunk);
    }
    const req = new Request(url, { method, headers: incoming.headers,
      body: method === 'POST' ? Buffer.concat(parts) : undefined });
    const res = await serve(req, env, base, page, '', false);
    out.writeHead(res.status, Object.fromEntries(res.headers));
    if (!res.body) return out.end();
    Readable.fromWeb(res.body).on('error', () => out.destroy()).pipe(out);
  } catch (error) {
    if (!out.headersSent) stop(error.code === 'ENOENT' ? 404 : 500);
    else out.destroy();
  }
});
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Close the other local demo on port 4179 first.' : error.message);
  process.exitCode = 1;
});
server.listen(port, address, () => {
  console.log('ADANK college demo · Open ' + origin + '/ in Chrome.');
  console.log('Guest mode. Ratings and messages stay in memory. Press Ctrl+C to stop.');
});
