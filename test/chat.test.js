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
  const [, d] = await run('chat', { mode: 'pen', language: 'hi', notes: '{"got_back":134.9}', turns: [{ who: 'you', text: 'How much did I get back?' }] });
  assert.equal(d.reply, 'You got back ₹134.90 this month.');
  assert.equal((await run('chat', { mode: 'pen', turns: [] }))[0], 400);
});
test('the chat can run the site, but only with actions it knows', async () => {
  const ask = async (words) => (await run('chat', { mode: 'pen', language: 'en', notes: '{"got_back":134.9}', turns: [{ who: 'you', text: words }] }))[1];
  const tamil = await ask('Tamil, please');
  assert.deepEqual([tamil.reply, tamil.action, tamil.value], ['சரி, இனி தமிழ்.', 'language', 'ta']);
  assert.deepEqual(((d) => [d.action, d.value])(await ask('Show me a sample')), ['sample', 'mumbai']);
  assert.equal((await ask('Speak Klingon')).action, undefined);
  assert.equal((await ask('How much did I get back?')).action, undefined);
});
test('a blank reply is asked for again, and Hindi spoken to an English page gets Hindi back', async () => {
  const ask = async (words, language = 'en') => (await run('chat', { mode: 'pen', language, notes: '{"got_back":134.9}', turns: [{ who: 'you', text: words }] }))[1];
  assert.match((await ask('blank, please')).reply, /134\.90/);
  assert.equal((await ask('मैं platform fee कैसे बचाऊँ?')).lang, 'hi');
  assert.match(last('/v2/chat/completions').body.messages[0].content, /everyday Hindi/);
  assert.equal((await ask('என் கட்டணம் எவ்வளவு?')).lang, 'ta');
  assert.equal((await ask('मी पैसे कसे वाचवू?', 'mr')).lang, 'mr');
  assert.equal((await ask('What does सेवा mean on my bill?')).lang, 'en');
});
test('the greeting is cached for everyone, one per language', async () => {
  const { GET } = await import('../routes/hello.js');
  const r = await GET(new Request('http://app/api/hello?lang=ta')), d = await r.json();
  assert.match(r.headers.get('CDN-Cache-Control'), /s-maxage/);
  assert.match(d.text, /^வணக்கம், நான் Red Pen/);
  assert.ok(d.audio);
  const fr = await (await GET(new Request('http://app/api/hello?lang=fr'))).json();
  assert.match(fr.text, /^«Hi, I’m Red Pen/);
  assert.equal(fr.audio, null);
});
test('the story adds up, and every part can be heard in any voiced language', async () => {
  const { BEATS, SUMS, spoken } = await import('../public/js/tale.js');
  assert.deepEqual(SUMS.map((v) => Math.round(v * 100) / 100), [44830.8, 42330.8, 40530.8, 39130.8, 37934.8, 37590, 7240.8]);
  assert.equal(SUMS.length, BEATS.length);
  assert.deepEqual(spoken(6), ['₹7,240.', 'That stays in your pocket.', '16% of the trip, found before paying.']);
  const { GET } = await import('../routes/hello.js');
  const part = async (query) => { const r = await GET(new Request(`http://app/api/hello?${query}`)); return [r.status, await r.json(), r.headers.get('CDN-Cache-Control')]; };
  const [status, en, cache] = await part('lang=en&beat=1');
  assert.equal(status, 200);
  assert.match(cache, /s-maxage/);
  assert.equal(en.text, 'Two bags, charged as three. Two bags at ₹2,500 each come to ₹5,000. They wrote ₹7,500.');
  assert.ok(en.audio);
  const [, hi] = await part('lang=hi&beat=1');
  assert.match(hi.text, /₹2,500.*₹5,000.*₹7,500/);
  assert.doesNotMatch(hi.text, /\{\d\}/);
  assert.equal((await part('lang=en&beat=7'))[0], 404);
  assert.equal((await part('lang=en&beat=length'))[0], 404);
});
test('the interface translates to any language, and amounts survive', async () => {
  assert.deepEqual((await run('ui', { language: 'sw', lines: ['Copy', 'Plus {0} of tax', 'I’ll help'] }))[1].lines, ['«Copy»', '«Plus {0} of tax»', '«I’ll help»']);
  assert.equal(last('/v2/chat/completions').body.model, 'gemma4');
});
test('a line the model skips is asked for again, and never shifts the others', async () => {
  const count = () => seen.filter((x) => x.path === '/v2/chat/completions').length, from = count();
  const lines = ['Go back', 'Once more', 'Forget me', 'Lose {0} here', 'Pay'];
  assert.deepEqual((await run('ui', { language: 'sw', lines }))[1].lines, ['«Go back»', '«Once more»', null, null, '«Pay»']);
  assert.equal(count() - from, 2);
  // Sarvam Translate steps in for Indian languages.
  assert.deepEqual((await run('ui', { language: 'ta', lines: ['Forget me', 'Pay'] }))[1].lines, ['[ta-IN] Forget me', '«Pay»']);
});
test('brackets only stay in a line that came with them', async () => {
  assert.deepEqual((await run('ui', { language: 'es', lines: ['Bracket me', 'Show me the [bill].'] }))[1].lines, ['«Bracket me»', '«Show me the [bill].»']);
  await run('ui', { language: 'pt', lines: ['Pay'] });
  assert.doesNotMatch(last('/v2/chat/completions').body.messages[0].content, /square brackets/);
});
test('a long page is translated in groups of 25', async () => {
  const lines = Array.from({ length: 60 }, (_, i) => `Label ${'abcdefghij'[i % 10]}${'abcdef'[Math.floor(i / 10)]}`), from = seen.length;
  assert.deepEqual((await run('ui', { language: 'fr', lines }))[1].lines, lines.map((l) => `«${l}»`));
  assert.deepEqual(seen.slice(from).map((x) => JSON.parse(x.body.messages[1].content).length).sort(), [10, 25, 25]); // sent together, so they arrive in any order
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
test('an amount nobody gave the pen is never said', async () => {
  const { onlyKnown } = await import('../lib/honest.js');
  const known = '{"got_back":134.9,"fees":1240,"tip":"Compare 2 apps"}';
  for (const good of ['You got back ₹134.90.', 'Fees cost you ₹1,240 so far.', 'About ₹135 came back.', 'Rs 1240 went on fees. Compare two apps.', 'GST 5% is normal.', 'Wait for 24 hours before you buy.', 'आपके 1,240 रुपये फ़ीस में गए।']) assert.equal(onlyKnown(good, known), good);
  assert.equal(onlyKnown('Your biggest leak is food, at ₹450. Compare two apps.', known), 'Compare two apps.');
  assert.equal(onlyKnown('It cost $25.', known), '');
  assert.equal(onlyKnown('உங்க பெரிய செலவு 450 ரூபாய்.', known), '');
  // No bills kept: the model's sum is refused each time, and the page says so instead of showing it.
  const [status, d] = await run('chat', { mode: 'pen', language: 'en', notes: '{"all_bills_by_currency":{}}', turns: [{ who: 'you', text: 'How much did I get back?' }] });
  assert.equal(status, 502);
  assert.equal(d.reply, undefined);
  assert.match(last('/v2/chat/completions').body.messages[0].content, /kept no bills here yet/);
});
