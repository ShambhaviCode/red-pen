import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fakeSarvam } from './fake-sarvam.js';
import { SAMPLES } from '../public/js/samples.js';

const seen = [], server = fakeSarvam(seen);
before(async () => { await new Promise((r) => server.listen(0, r)); process.env.SARVAM_BASE_URL = `http://localhost:${server.address().port}`; process.env.SARVAM_API_KEY = 'test-key'; });
after(() => server.close());

test('a voice note is dubbed without the key leaving the API or the voice being copied', async () => {
  const { POST, GET } = await import('../routes/dub.js');
  const form = new FormData(); form.set('clip', new File([new Uint8Array(5000)], 'note.ogg', { type: 'audio/ogg' })); form.set('language', 'od');
  const { id } = await (await POST(new Request('http://app/api/dub', { method: 'POST', body: form }))).json();
  assert.equal(id, 'dub-1');
  const made = seen.find((s) => s.path === '/dubbing/jobs').body;
  assert.deepEqual([made.target_langs, made.voice_cloning, made.voice_id], [['or-IN'], false, 'ishita']);
  assert.equal(seen.find((s) => s.path === '/store/dub-1').key, undefined);
  const ask = async () => (await GET(new Request(`http://app/api/dub?id=${id}`))).json();
  assert.deepEqual(await ask(), { done: false, progress: 40 });
  const done = await ask();
  assert.match(done.audio, /dub\.mp3$/);
  assert.equal(done.words, 'We will send back 99 rupees within five days.');
});
test('dubbing turns away the wrong files', async () => {
  const { POST, GET } = await import('../routes/dub.js');
  const form = new FormData(); form.set('clip', new File(['hello'], 'a.txt', { type: 'text/plain' }));
  assert.equal((await POST(new Request('http://app/api/dub', { method: 'POST', body: form }))).status, 400);
  assert.equal((await GET(new Request('http://app/api/dub?id=../x'))).status, 400);
});

const rpc = async (method, params, id = 1) => { const { POST } = await import('../routes/mcp.js'); const r = await POST(new Request('http://app/api/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', ...(id === null ? {} : { id }), method, params }) })); return r.status === 202 ? null : (await r.json()); };
test('an agent can connect and see the tools', async () => {
  assert.equal((await rpc('initialize', { protocolVersion: '2025-06-18' })).result.protocolVersion, '2025-06-18');
  assert.equal(await rpc('notifications/initialized', {}, null), null);
  const { tools } = (await rpc('tools/list')).result;
  assert.deepEqual(tools.map((t) => t.name), ['check_bill', 'compare_carts', 'find_repeat_charges']);
  assert.ok(tools.every((t) => t.annotations.readOnlyHint && t.inputSchema.type === 'object' && !t.run));
});
test('an agent gets the same answer as the page', async () => {
  const { structuredContent: r } = (await rpc('tools/call', { name: 'check_bill', arguments: { bill: SAMPLES.mumbai.bill, paid: false } })).result;
  assert.equal(r.worth_asking_about, '₹134.90');
  assert.ok(r.problems.every((p) => p.to_do)); assert.match(r.message, /₹178\.00/);
  const c = (await rpc('tools/call', { name: 'compare_carts', arguments: { first: SAMPLES.mumbai.bill, second: SAMPLES.mumbai2.bill } })).result.structuredContent;
  assert.deepEqual([c.cheaper, c.saves, c.same_items], ['Dabba Dash', '₹176.90', true]);
  const l = (await rpc('tools/call', { name: 'find_repeat_charges', arguments: { bills: ['2026-12-01', '2026-12-11', '2026-12-21'].map((date) => ({ ...SAMPLES.mumbai.bill, date })) } })).result.structuredContent;
  assert.deepEqual([l.charges[0].name, l.charges[0].times, l.charges[0].total], ['Saver membership', 3, '₹297.00']);
});
test('bad calls get a clear answer, not a crash', async () => {
  assert.equal((await rpc('tools/call', { name: 'check_bill', arguments: {} })).result.isError, true);
  assert.equal((await rpc('tools/call', { name: 'constructor', arguments: {} })).error.code, -32602);
  assert.equal((await rpc('nope')).error.code, -32601);
});
