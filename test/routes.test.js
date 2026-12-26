import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fakeSarvam, quiet } from './fake-sarvam.js';

const seen = [];
const server = fakeSarvam(seen);
const post = (body) => new Request('http://app/api', body instanceof FormData ? { method: 'POST', body } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const run = async (name, body) => { const { POST } = await import(`../routes/${name}.js`); const r = await POST(post(body)); return [r.status, await r.json()]; };
const last = (path) => seen.findLast((s) => s.path === path);

before(async () => {
  await new Promise((r) => server.listen(0, r));
  process.env.SARVAM_BASE_URL = `http://localhost:${server.address().port}`;
  process.env.SARVAM_API_KEY = 'test-key';
});
after(() => server.close());

test('a photo becomes a bill, and Prism names the odd charge', async () => {
  const [status, { bill }] = await run('read', { image: 'data:image/jpeg;base64,AAAA' });
  assert.equal(status, 200);
  assert.equal(bill.shop, 'Taquería Ficticia');
  assert.equal(bill.charges[0].type, 'service');
  assert.equal(bill.charges[0].sure, 0.94);
  assert.equal(last('/v2/chat/completions').body.model, 'gemma4');
  assert.equal(last('/v2/systemone').body.model, 'sarvam-prism');
});
test('pasted text is read by Sarvam 105B', async () => {
  const [status, { bill }] = await run('read', { text: 'Tacos 3 x 25 = 85' });
  assert.equal(status, 200);
  assert.equal(bill.items.length, 2);
  assert.equal(last('/v2/chat/completions').body.model, 'sarvam-105b');
});
test('when Sarvam 105B finds nothing in pasted text, gemma4 has a second look', async () => {
  const from = seen.length, [status, { bill }] = await run('read', { text: 'nothing for you\nTacos 3 x 25 = 85' });
  assert.equal(status, 200);
  assert.equal(bill.items.length, 2);
  const asked = seen.slice(from).filter((s) => s.path === '/v2/chat/completions').map((s) => s.body);
  assert.deepEqual(asked.map((b) => b.model), ['sarvam-105b', 'gemma4']);
  assert.equal(asked[0].response_format.type, 'json_schema');
});
test('a shop name or total the model skipped is found in the text', async () => {
  const [, { bill }] = await run('read', { text: 'Tiffin Rocket, order 24 Dec 2026\nMango sorbet 158\nSubtotal 158. Total INR 171.50\nskipped some' });
  assert.deepEqual([bill.shop, bill.total], ['Tiffin Rocket', 171.5]);
});
test('a spoken line loses any label the model put in front', async () => {
  const { tidy } = await import('../lib/script.js');
  assert.equal(tidy('To speak: Well, look at that.'), 'Well, look at that.');
  assert.equal(tidy('The pen: is red.'), 'The pen: is red.');
});
test('another voice model is a private setting, with the public voices behind it', async () => {
  process.env.SARVAM_TTS_MODEL = 'some-voice';
  assert.ok((await run('speak', { language: 'hi', text: 'नमस्ते', mood: 'firm' }))[1].audio);
  assert.deepEqual([last('/text-to-speech').body.model, last('/text-to-speech').body.text], ['some-voice', '<angry>नमस्ते']);
  process.env.SARVAM_TTS_MODEL = 'refused-voice';
  assert.ok((await run('speak', { language: 'hi', text: '<happy>नमस्ते [LAUGH]' }))[1].audio);
  assert.deepEqual([last('/text-to-speech').body.model, last('/text-to-speech').body.text], ['bulbul:v4-flash', 'नमस्ते']);
  delete process.env.SARVAM_TTS_MODEL;
});
test('the pen reacts, and only known stage directions survive', async () => {
  const [, d] = await run('verdict', { language: 'en', moment: 'found', amount: '₹20', points: ['x'] });
  assert.equal(d.script, '<confused>Fifteen percent? Really? [LAUGH] I circled it.');
  assert.equal(d.text, 'Fifteen percent? Really? I circled it.');
});
test('long text is sent in parts under 500 characters that keep the feeling', async () => {
  const { pieces } = await import('../lib/script.js');
  const parts = pieces(`<happy>${'This sentence is about a bill. '.repeat(30)}`);
  assert.ok(parts.length > 1 && parts.every((p) => p.length <= 500 && p.startsWith('<happy>')));
});
test('nothing public names an unreleased model or links to its guide', async () => {
  const { readdir, readFile } = await import('node:fs/promises');
  const root = new URL('..', import.meta.url), hits = [];
  for (const f of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!f.isFile() || /node_modules|\.git\/|voice-test|vendor/.test(`${f.parentPath}/${f.name}`) || f.name === '.env' || /woff2$/.test(f.name)) continue;
    const body = await readFile(`${f.parentPath}/${f.name}`, 'utf8');
    const models = [...body.matchAll(/bulbul[:\s-]+v[4-9](?:[\s-]\w+)?/gi)].map((m) => m[0]).filter((m) => !/flash$/i.test(m));
    if (models.length || body.includes('sarvam-' + 'preview')) hits.push(`${f.name}: ${models}`);
  }
  assert.deepEqual(hits, []);
});
test('the count printed next to the price wins over a misread one', async () => {
  const [, { bill }] = await run('read', { text: 'Deluxe room 2 nights x 4,500 = 9000, breakfast 2 x Rs 450 = 1350, pickup 1200. two nights lost' });
  assert.deepEqual(bill.items.map((i) => [i.name, i.qty]), [['Deluxe room 2 nights', 2], ['breakfast', 2], ['pickup', 1]]);
});

test('a name the model skipped is found in the sentence', async () => {
  for (const [text, shop] of [['Your booking at Banyan Kite Resort, Goa is confirmed! Room 2 x 4500 = 9000', 'Banyan Kite Resort'], ['Receipt from Tiffin Rocket for 1 meal 200', 'Tiffin Rocket'], ['Your order at Rs 450 is on its way. Mango sorbet 450', 'Your bill']]) {
    const [, { bill }] = await run('read', { text: `${text}. skipped some` });
    assert.equal(bill.shop, shop, text);
  }
});

test('a PDF is read by Document AI, in reading order', async () => {
  const { POST } = await import('../routes/pdf.js');
  const r = await POST(new Request('http://app/api/pdf?language=es', { method: 'POST', body: '%PDF-1.7 test' }));
  assert.deepEqual(await r.json(), { text: 'Tacos | 85\nTotal 166.75' });
  assert.equal((await POST(new Request('http://app/api/pdf', { method: 'POST', body: 'hello there' }))).status, 400);
});
test('a spoken bill goes through Dictate', async () => {
  const { POST } = await import('../routes/dictate.js');
  const r = await POST(new Request('http://app/api/dictate', { method: 'POST', headers: { 'Content-Type': 'audio/webm' }, body: new Uint8Array(2000) }));
  assert.match((await r.json()).text, /Tacos/);
});
test('Indian languages use Sarvam Translate, others use gemma4', async () => {
  assert.deepEqual((await run('words', { language: 'hi', lines: ['A', 'B'] }))[1].lines, ['[hi-IN] A', '[hi-IN] B']);
  assert.deepEqual((await run('words', { language: 'es', lines: ['A', 'B'] }))[1].lines, ['[t] A', '[t] B']);
});
test('words to say: 105B and Bulbul in Hindi, gemma4 and no Bulbul in Spanish', async () => {
  const hi = (await run('say', { language: 'hi', shop: 'X', points: ['Tea ₹20'] }))[1];
  assert.ok(hi.say);
  assert.equal(last('/v2/chat/completions').body.model, 'sarvam-105b-conversations');
  await run('speak', { language: 'hi', text: hi.say });
  assert.equal(last('/text-to-speech').body.language_code, 'hi-IN');
  const es = (await run('say', { language: 'es', shop: 'X', points: ['Té $20'] }))[1];
  assert.equal((await run('speak', { language: 'es', text: es.say }))[1].audio, null);
  assert.equal(es.say, 'Hola, ¿me ayuda a revisar la cuenta?');
});
test('a spoken question goes through Saaras, and what it heard is answered', async () => {
  const { POST } = await import('../routes/hear.js');
  const hear = async (query, bytes = 2000) => POST(new Request(`http://app/api/hear${query}`, { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: new Uint8Array(bytes) }));
  const heard = await (await hear('')).json();
  assert.equal(heard.text, 'What is this 15% for?');
  assert.match(last('/speech-to-text').raw, /saaras:v4/);
  assert.match(last('/speech-to-text').raw, /retelling\.wav/);
  assert.match(last('/speech-to-text').raw, /unknown/);
  await hear('?lang=ta&live=1');
  assert.match(last('/speech-to-text').raw, /ta-IN/);
  await hear('?lang=fr');
  assert.match(last('/speech-to-text').raw, /unknown/);
  const form = new FormData();
  form.set('language', 'en'); form.set('bill', '{}'); form.set('findings', 'none'); form.set('question', heard.text);
  const [status, data] = await run('ask', form);
  assert.equal(status, 200);
  assert.equal(data.question, heard.text);
  assert.equal((await run('ask', new FormData()))[0], 400);
  // Silence is a problem at the end of a sentence, and normal in the middle of one.
  quiet.on = true;
  assert.equal((await hear('')).status, 422);
  assert.deepEqual(await (await hear('?live=1')).json(), { text: '' });
  quiet.on = false;
});
test('live words have their own allowance, so talking never uses up the checks', async () => {
  const { POST } = await import('../routes/hear.js');
  const ask = (query) => POST(new Request(`http://app/api/hear${query}`, { method: 'POST', headers: { 'Content-Type': 'audio/wav', 'x-forwarded-for': '203.0.113.9' }, body: new Uint8Array(10) }));
  for (let i = 0; i < 320; i++) assert.equal((await ask('?live=1')).status, 422);
  assert.equal((await ask('')).status, 422);
});
test('bad input and a bad key give clear errors, and the key never leaks', async () => {
  assert.equal((await run('read', { image: 'nope' }))[0], 400);
  assert.equal((await run('say', { language: 'en', points: [] }))[0], 400);
  process.env.SARVAM_API_KEY = 'wrong-key';
  const [status, data] = await run('speak', { language: 'en', text: 'Hi' });
  process.env.SARVAM_API_KEY = 'test-key';
  assert.equal(status, 502);
  assert.match(data.error, /API key/);
  assert.ok(!JSON.stringify(data).includes('wrong-key'));
});
test('a rate in a charge name is not printed twice', async () => {
  const { cleanBill } = await import('../lib/parse.js');
  const names = (list) => cleanBill({ currency: 'INR', items: [], charges: list.map(([name, percent]) => ({ name, percent, amount: 1 })) }).charges.map((c) => c.name);
  assert.deepEqual(names([['GST 5%', 5], ['CGST (2.5%)', 2.5], ['VAT @ 20 %', 20], ['Tax 5%', null], ['10% service', 12], ['5%', 5]]), ['GST', 'CGST', 'VAT', 'Tax 5%', '10% service', '5%']);
});
test('a spoken payday becomes numbers, and silence is an honest no', async () => {
  assert.deepEqual((await run('payday', { text: 'I earn 85,000, rent and bills are 42,000, and I owe 40,000 at 42%' }))[1].numbers, { income: 85000, must: 42000, share: 0, saved: 0, owed: 40000, rate: 42, day: 0 });
  assert.equal(last('/v2/chat/completions').body.model, 'sarvam-105b');
  assert.equal((await run('payday', { text: 'nothing really' }))[0], 422);
  assert.equal((await run('payday', {}))[0], 400);
});
test('the payday numbers are added by code, and one that nobody said is thrown out', async () => {
  // The first model says 27,000 is owed. Nobody said that, so the second one is asked.
  assert.deepEqual((await run('payday', { text: 'मेरी सैलरी 60 हज़ार है, 5 तारीख को। किराया 18000 और राशन 9000। कार्ड पर 25000 बाकी है।' }))[1].numbers, { income: 60000, must: 27000, share: 0, saved: 0, owed: 25000, rate: 0, day: 5 });
  const { fromWords, saidNumbers } = await import('../routes/payday.js');
  assert.deepEqual(fromWords({ income: 120000, must: [35000, 12000], owed: 300000, rate: 3.5, rate_every: 'month' }, 'Salary 1.2 lakh, rent 35k, fees 12k, loan 3 lakh at 3.5% a month').numbers, { income: 120000, must: 47000, share: 0, saved: 0, owed: 300000, rate: 42, day: 0 });
  assert.ok(saidNumbers('₹१८,००० और ৯০০০').has(18000) && saidNumbers('৯০০০').has(9000) && saidNumbers('௧௨').has(12));
  assert.equal(saidNumbers('sixty thousand'), null);
});
test('something you want to buy is read as one thing, not a subscription', async () => {
  assert.deepEqual((await run('subs', { text: 'I saw some headphones for 24,990', once: true }))[1].subs.map((x) => [x.name, x.amount]), [['Headphones', 24990]]);
});
