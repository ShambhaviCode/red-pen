import test from 'node:test';
import assert from 'node:assert/strict';
import { fakeSarvam, fakeAgents, fakeTurn } from './fake-sarvam.js';
import { SAMPLES } from '../public/js/samples.js';

const seen = [], sarvam = fakeSarvam(seen);
await new Promise((r) => sarvam.listen(0, r));
Object.assign(process.env, { SARVAM_API_KEY: 'test-key', SARVAM_MANAGED_URL: `http://localhost:${sarvam.address().port}` });
const { POST, factsFrom, honest } = await import('../routes/plan.js');
test.after(() => sarvam.close());
const ask = async (data) => { const res = await POST(new Request('http://localhost/api/plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })); return { status: res.status, work: res.headers.get('x-work'), ...(await res.json()) }; };
const bills = [{ bill: SAMPLES.phone.bill, at: Date.parse('2026-12-18') }], subs = [{ name: 'FitKlub', amount: 399, currency: 'INR', every: 'month', cut: true }, { name: 'CloudBox', amount: 1300, currency: 'INR', every: 'year' }];

test('the facts are worked out in code, biggest first', () => {
  const facts = factsFrom(bills, subs);
  assert.match(facts[0].text, /FitKlub.*₹4,788\.00 a year.*cancel/);
  assert.ok(facts.some((f) => /Koel Mobile bill: it has ₹80\.24/.test(f.text)));
  assert.deepEqual(factsFrom([{ ...bills[0], saved: 80.24 }], []), []); // that one is already sorted out
});
test('the agent is made once, put live, then reused', async () => {
  const one = await ask({ bills, subs }), two = await ask({ bills, subs });
  assert.deepEqual([one.status, one.by, one.steps.length, two.by], [200, 'agent', 3, 'agent']);
  assert.match(one.work, /^managed;\d+$/);
  assert.equal(fakeAgents.length, 1);
  const made = seen.filter((s) => s.path === '/v2/agents');
  assert.equal(made.length, 1);
  assert.equal(made[0].body.settings.model, 'sarvam-105b');
  assert.ok(Object.values(made[0].body.settings.builtin_tools).every((on) => on === false));
  assert.match(fakeTurn.text, /^Facts:\n1\. FitKlub/);
});
test('a number the agent made up never reaches the page', async () => {
  const facts = factsFrom(bills, subs);
  const { steps, written } = honest([{ fact: 1, do: 'Cancel FitKlub.', why: 'You save ₹4,788.00 a year.' }, { fact: 2, do: 'Cancel it.', why: 'You save ₹9,999 a year.' }, { fact: 1, do: 'Again.', why: 'Twice.' }, { fact: 3, do: '', why: 'x' }], facts);
  assert.deepEqual([written, steps.length, steps[0].do, steps[1].do], [1, 3, 'Cancel FitKlub.', 'Check if you still use CloudBox.']); // the rest is plain code
  const was = fakeTurn.answer;
  fakeTurn.answer = () => '{"steps":[{"fact":1,"do":"Buy gold.","why":"It makes ₹50,000."}]}';
  const plan = await ask({ bills, subs });
  fakeTurn.answer = was;
  assert.deepEqual([plan.by, plan.steps[0].do], ['code', 'Cancel FitKlub.']);
});
test('when the agent can’t be reached, plain code still makes a plan', async () => {
  const was = fakeTurn.answer;
  fakeTurn.answer = () => 'Sorry, no.';
  const plan = await ask({ bills, subs });
  fakeTurn.answer = was;
  assert.deepEqual([plan.status, plan.by, plan.steps.length], [200, 'code', 3]);
});
test('nothing to plan with is said plainly', async () => {
  assert.equal((await ask({ bills: [], subs: [] })).status, 422);
});
