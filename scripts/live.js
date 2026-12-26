// Runs every Sarvam product the app uses, for real, and writes what happened to sarvam-check.txt.
//   npm run live        costs a few rupees of credit, plus up to a minute of dubbing
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');
if (!process.env.SARVAM_API_KEY) { console.log('There is no key in .env yet, so there is nothing to test.'); process.exit(1); }
console.error = () => {}; // problems go in the report instead

const lib = await import('../lib/sarvam.js');
const route = async (name, payload, type = 'application/json') => {
  const { POST } = await import(`../routes/${name}.js`);
  const body = payload instanceof FormData || payload instanceof Uint8Array ? payload : JSON.stringify(payload);
  const res = await POST(new Request(`http://local/api/${name}?language=en`, { method: 'POST', headers: payload instanceof FormData ? {} : { 'Content-Type': type }, body }));
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
};
const file = (name) => readFile(new URL(`./check/${name}`, import.meta.url));
const secret = process.env.SARVAM_TTS_MODEL;
// The report never holds the key or the name of a private model.
const safe = (s) => [process.env.SARVAM_API_KEY, process.env.SARVAM_AGENTS_KEY, secret].filter(Boolean).reduce((t, x) => t.replaceAll(x, '[private]'), String(s)).replace(/\s+/g, ' ').slice(0, 260);
const total = ({ bill }) => { if (Math.abs((bill.total ?? 0) - 1071.15) > 0.01) throw new Error(`Read the total as ${bill.total}, but it is 1071.15`); return `${bill.items.length} items, ${bill.charges.length} charges, total ${bill.total} ${bill.currency}. ${bill.charges.map((c) => `${c.name}: ${c.type || '?'}`).join(', ')}`; };

let spoken = null;
const CHECKS = [
  ['Sarvam 105B', 'reads a pasted bill', async () => total(await route('read', { text: 'Tiffin Rocket, order 24 Dec 2026, Mumbai\nVegetable biryani 2 x 289 = 578\nTofu tikka roll 1 x 189 = 189\nMango sorbet 2 x 79 = 178\nSubtotal 945\nDelivery 35\nPackaging 30\nPlatform fee 14.90\nSaver membership 99\nGST 5% 47.25\nCoupon FEAST -100\nTotal INR 1071.15' }))],
  ['Token Factory', 'reads a photo of the bill (gemma4)', async () => total(await route('read', { image: `data:image/jpeg;base64,${(await file('bill.jpg')).toString('base64')}` }))],
  ['Prism', 'decides what a charge is', async () => { const a = await lib.decide({ shop: 'Tiffin Rocket', charge: 'Saver membership', amount: 99 }, { q: { type: 'choice', criteria: { addon: 'An optional extra such as a membership or insurance', delivery: 'Delivery or shipping' }, instructions: 'What kind of charge is this?' } }); if (a.q?.choice !== 'addon') throw new Error(`Answered ${JSON.stringify(a)}`); return JSON.stringify(a.q); }],
  ['Document AI', 'reads a PDF bill', async () => { const { text } = await route('pdf', new Uint8Array(await file('bill.pdf')), 'application/pdf'); if (!/1,?071\.15/.test(text)) throw new Error(`No total in: ${text}`); return text; }],
  ['Sarvam 105B', 'writes the refund message in Hindi', async () => (await route('say', { language: 'hi', online: true, shop: 'Tiffin Rocket', points: ['Mango sorbet: 2 × ₹79.00 is ₹158.00, but I was charged ₹178.00.'] })).say],
  ['Sarvam 105B', 'plays the refund agent', async () => { const d = await route('chat', { mode: 'practice', level: 'easy', language: 'en', notes: 'In dispute: ₹134.90', turns: [{ who: 'you', text: 'I was charged ₹134.90 by mistake. I never chose the membership.' }] }); return `${d.reply} | refund: ${d.refund} | tip: ${d.tip}`; }],
  ['Translate', 'explains a problem in Tamil', async () => (await route('words', { language: 'ta', lines: ['Two separate lines, same price. Fine if you ordered it twice.'] })).lines[0]],
  ['Token Factory', 'switches the page to Spanish', async () => (await route('ui', { language: 'es', lines: ['Add a bill', 'You kept {0}.'] })).lines.join(' | ')],
  ['Bulbul', 'speaks English', async () => { spoken = Buffer.from((await route('speak', { text: 'Why is there a ninety nine rupee membership on my bill?', language: 'en' })).audio, 'base64'); return `${spoken.length} bytes of audio`; }],
  ['Bulbul', 'speaks Hindi', async () => `${Buffer.from((await route('speak', { text: 'यह ₹99 की मेंबरशिप मैंने नहीं चुनी।', language: 'hi', role: 'pen' })).audio, 'base64').length} bytes of audio`],
  ...(secret ? [['Latest TTS model', 'acts out a line', async () => { const text = '<confused>A membership? [LAUGH] With biryani?', t0 = performance.now(), mp3 = await lib.speak(text, 'en-IN', { role: 'pen', only: true }); return `${Buffer.from(mp3, 'base64').length} bytes in ${Math.round(performance.now() - t0)} ms`; }]] : []),
  ['Saaras', 'hears that English line back', async () => { if (!spoken) throw new Error('Skipped, there was no audio to hear.'); const { text } = await route('hear', new Uint8Array(spoken), 'audio/mpeg'); if (!/member/i.test(text)) throw new Error(`Heard: ${text}`); return text; }],
  ['Dictate', 'writes it down', async () => { if (!spoken) throw new Error('Skipped, there was no audio to hear.'); return (await route('dictate', new Uint8Array(spoken), 'audio/mpeg')).text; }],
  ...(lib.hasAgent() ? [['Voice Agents', 'opens a practice call', async () => { const { url } = await lib.callAddress(); return `Connected to ${new URL(url).host}`; }]] : []),
  ['Cowork', 'plans next month', async () => { const d = await route('plan', { subs: [{ name: 'FitKlub', amount: 399, currency: 'INR', every: 'month', cut: true }] }); if (d.by !== 'agent') throw new Error(`The agent gave no usable answer (${d.trouble || 'its numbers were off'}).`); return d.steps[0].do; }],
  ['Content Studio', 'dubs that line into Hindi', async () => {
    if (!spoken) throw new Error('Skipped, there was no audio to dub.');
    const id = await lib.startDub(new Uint8Array(spoken), 'audio/mpeg', 'hi', 'Red Pen check'), until = Date.now() + 8 * 6e4;
    for (;;) { const d = await lib.dubProgress(id); if (d.done) return d.words || 'The Hindi voice is ready.'; if (Date.now() > until) throw new Error(`Still at ${d.progress}% after 8 minutes.`); await new Promise((r) => setTimeout(r, process.env.SARVAM_BASE_URL ? 5 : 8000)); }
  }],
];

const rows = [];
for (const [product, job, run] of CHECKS) {
  const t0 = performance.now();
  let ok = true, note;
  try { note = await run(); } catch (err) { ok = false; note = `${err.message}${err.detail ? ` (${err.detail})` : ''}`; }
  const line = `${ok ? 'OK  ' : 'FAIL'}  ${product.padEnd(17)} ${job.padEnd(36)} ${String(Math.round(performance.now() - t0)).padStart(6)} ms  ${safe(note)}`;
  rows.push(line);
  console.log(line);
  if (!ok && /rejected the API key|out of credits/.test(note)) { console.log('\nStopped here, so nothing else is wasted. Fix that, then run npm run live again.'); process.exit(1); }
}
const bad = rows.filter((r) => r.startsWith('FAIL')).length;
const end = [`${rows.length - bad} of ${rows.length} passed.`, 'Voice cloning (Content Studio) needs your own voice, so try it in the app: Already paid > Voice note, my voice.'];
await writeFile('sarvam-check.txt', [`Checked ${new Date().toISOString()}`, ...rows, ...end].join('\n'));
console.log(`\n${end.join('\n')}\nSaved in sarvam-check.txt`);
