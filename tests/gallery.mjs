import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { base, call, decode } from './local.mjs';

const page = await decode(await call('/'));
assert.equal(page.owner, false);
assert.equal(page.photos.length, 12);
assert.equal(page.movies.length, 1);
assert.equal((await call('/studio')).status, 403);
assert.equal((await call('/studio/api/settings', false, {})).status, 403);
for (const entry of [...page.photos, ...page.movies]) {
  const res = await call(entry.src);
  assert.equal(res.status, 200);
  const bytes = await res.arrayBuffer();
  assert(bytes.byteLength > 0);
  const match = [...base.photos, ...base.movies].find(item => item.id === entry.id);
  assert.equal(createHash('sha256').update(Buffer.from(bytes)).digest('hex'), match.sha);
}
assert.equal((await call('/api/banner')).status, 200);
const range = await call(page.movies[0].src, false, null, { Range: 'bytes=0-99' });
assert.equal(range.status, 206);
assert.equal((await range.arrayBuffer()).byteLength, 100);
console.log('PASS  Gallery, media, banner, video streaming and guest permissions.');
