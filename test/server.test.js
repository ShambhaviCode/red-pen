import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { GET, POST } from '../api/[route].js';

const status = async (handler, path, method) => (await handler(new Request(`http://app/api/${path}`, { method }))).status;

test('every route file is reachable, through a single server function', async () => {
  assert.deepEqual(await readdir(new URL('../api', import.meta.url)), ['[route].js']);
  for (const file of await readdir(new URL('../routes', import.meta.url))) {
    const name = file.replace('.js', ''), route = await import(`../routes/${file}`);
    assert.notEqual(await status(route.GET ? POST : GET, name, route.GET ? 'POST' : 'GET'), 404, name);
  }
});

test('an unknown address or method is refused', async () => {
  assert.equal(await status(GET, 'nothing', 'GET'), 404);
  assert.equal(await status(GET, 'constructor', 'GET'), 404);
  assert.equal(await status(GET, 'read', 'GET'), 405);
});
