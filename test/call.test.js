import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

const seen = [];
let reply = { status: 200, body: { url: 'wss://apps.example/call?token=once', reference_id: 'r1' } };
const sarvam = createServer((req, res) => { seen.push({ url: req.url, key: req.headers['x-api-key'] }); res.writeHead(reply.status, { 'Content-Type': 'application/json' }).end(JSON.stringify(reply.body)); });
await new Promise((r) => sarvam.listen(0, r));
Object.assign(process.env, { SARVAM_API_KEY: 'other-key', SARVAM_AGENTS_KEY: 'secret-key', SARVAM_AGENTS_URL: `http://localhost:${sarvam.address().port}`, SARVAM_ORG_ID: 'org-1', SARVAM_WORKSPACE_ID: 'space-1', SARVAM_AGENT_ID: 'Asha-1a2b', MAX_VOICE_CALLS_PER_DAY: '5' });
const { GET } = await import('../routes/call.js');
const health = (await import('../routes/health.js')).GET;
const ask = (query = '') => GET(new Request(`http://localhost/api/call?for=${query}`));
test.after(() => sarvam.close());

test('a call gets a one-time address, and the key stays on the server', async () => {
  const res = await ask('orgs/other/workspaces/x/apps/someone-elses/url'), raw = await res.text();
  assert.equal(res.status, 200);
  assert.deepEqual(JSON.parse(raw), { url: 'wss://apps.example/call?token=once', reference_id: 'r1' });
  assert.ok(!raw.includes('secret-key'));
  assert.deepEqual(seen.at(-1), { url: '/orgs/org-1/workspaces/space-1/apps/Asha-1a2b/url?interaction_type=call', key: 'secret-key' }); // the page can't choose another agent
});
test('a refusal from Sarvam is explained without its details', async () => {
  reply = { status: 403, body: { detail: 'key secret-key is not allowed' } };
  const res = await ask(), { error } = await res.json();
  assert.equal(res.status, 502);
  assert.match(error, /SARVAM_AGENTS_KEY/);
  assert.ok(!error.includes('secret-key'));
});
test('an address that is not a call is refused', async () => {
  reply = { status: 200, body: { url: 'https://elsewhere.example', reference_id: 'r2' } };
  assert.equal((await ask()).status, 502);
});
test('the page offers calls only when an agent and its own key are set', async () => {
  assert.equal((await health().json()).calls, true);
  for (const name of ['SARVAM_AGENT_ID', 'SARVAM_AGENTS_KEY']) {
    const kept = process.env[name];
    process.env[name] = '';
    assert.equal((await health().json()).calls, false);
    assert.equal((await ask()).status, 503);
    process.env[name] = kept;
  }
});
test('calls stop at the daily limit', async () => {
  assert.equal((await ask()).status, 429);
});
test('a sentence that grows while it is heard is shown once', async () => {
  globalThis.matchMedia = () => ({ matches: false }); // the page asks about reduced motion
  const { hear } = await import('../public/js/call.js');
  const say = (...parts) => parts.reduce(hear, []);
  assert.deepEqual(say('Hello Asha, I want', 'Hello Asha, I want 80 rupees and 24 paise back.', 'Hello Asha, I want 80 rupees and 24 paise back. You charged me twice.'), ['Hello Asha, I want 80 rupees and 24 paise back. You charged me twice.']);
  assert.deepEqual(say('I want my money back.', 'I never agreed to this.'), ['I want my money back.', 'I never agreed to this.']);
  assert.deepEqual(say('मुझे पैसे', 'मुझे पैसे वापस चाहिए।'), ['मुझे पैसे वापस चाहिए।']);
  assert.deepEqual(say('Hmm, I see.', 'Could you tell me why?'), ['Hmm, I see.', 'Could you tell me why?']);
  assert.deepEqual(say('Hello.', 'I want a refund.', 'Hello. I want a refund. Eighty rupees.'), ['Hello. I want a refund. Eighty rupees.']);
});
