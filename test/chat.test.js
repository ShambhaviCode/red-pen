import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fakeSarvam } from './fake-sarvam.js';
import { agrees, CONSENT } from '../routes/voicenote.js';

const seen = [], server = fakeSarvam(seen);
const run = async (name, body) => { const { POST } = await import(`../routes/${name}.js`); const r = await POST(new Request('http://app', body instanceof FormData ? { method: 'POST', body } : { method: 'POST', body: JSON.stringify(body) })); return [r.status, await r.json()]; };
const last = (path) => seen.findLast((s) => s.path === path);
before(async () => { await new Promise((r) => server.listen(0, r)); Object.assign(process.env, { SARVAM_BASE_URL: `http://localhost:${server.address().port}`, SARVAM_API_KEY: 'test-key' }); });
after(() => server.close());

test('practice: the agent answers, can refund, and coaches', async () => {
  const [status, d] = await run('chat', { mode: 'practice', level: 'stubborn', language: 'en', notes: 'x', turns: [{ who: 'them', text: 'Hello' }, { who: 'you', text: 'Refund 134.90, I was charged twice' }] });
  assert.equal(status, 200);
  assert.equal(d.refund, true);
  assert.equal(d.tip, 'Clear and calm.');
  assert.match(last('/v2/chat/completions').body.messages[0].content, /stubborn/);
});
test('the pen answers from notes, with directions kept off the screen', async () => {
  const [, d] = await run('chat', { mode: 'pen', language: 'hi', notes: '{}', turns: [{ who: 'you', text: 'How much did I get back?' }] });
  assert.equal(d.reply, 'You got back ₹134.90 this month.');
  assert.equal((await run('chat', { mode: 'pen', turns: [] }))[0], 400);
});
test('the interface translates to any language, and amounts survive', async () => {
  assert.deepEqual((await run('ui', { language: 'sw', lines: ['Copy', 'Plus {0} of tax'] }))[1].lines, ['«Copy»', '«Plus {0} of tax»']);
  assert.equal(last('/v2/chat/completions').body.model, 'gemma4');
});
test('a voice is only cloned after its owner reads the consent sentence', async () => {
  assert.ok(agrees(CONSENT) && !agrees('Hello, this is a nice voice') && !agrees(''));
  const form = (size) => { const f = new FormData(); f.set('language', 'ta'); f.set('text', 'வணக்கம்'); f.set('voice', new Blob([new Uint8Array(size)], { type: 'audio/wav' }), 'v.wav'); return f; };
  const clones = () => seen.filter((s) => s.path === '/voices/clone').length, start = clones();
  assert.equal((await run('voicenote', form(50_000)))[0], 422);
  assert.equal(clones(), start);
  const [status, d] = await run('voicenote', form(120_000));
  assert.equal(status, 200);
  assert.ok(d.audio);
  assert.equal(clones(), start + 1);
});
