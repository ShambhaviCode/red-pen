// A stand-in for the Sarvam API with the documented request and response shapes.
import { createServer } from 'node:http';

const BILL = {
  shop: 'Taquería Ficticia', date: '21/12/2026', country: 'MX', currency: 'MXN', online: false, kind: 'restaurant',
  items: [{ name: 'Tacos de nopales', qty: 3, rate: 25, mrp: null, amount: 85 }, { name: 'Agua de jamaica', qty: 2, rate: 30, mrp: null, amount: 60 }],
  charges: [{ name: 'Cargo por atención', percent: 15, amount: 21.75 }], subtotal: 145, total: 166.75,
};

export function fakeSarvam(seen = []) {
  return createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    const type = req.headers['content-type'] || '';
    const body = type.includes('json') ? JSON.parse(raw) : null;
    seen.push({ path: req.url, body, raw: body ? null : raw.toString('latin1'), key: req.headers['api-subscription-key'] });
    const send = (status, data) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
    if (req.headers['api-subscription-key'] !== 'test-key') return send(403, { error: { message: 'bad key' } });
    if (req.url === '/v2/chat/completions') {
      const system = body.messages[0].content;
      const content = system.startsWith?.('This is a practice call') ? '{"reply":"You are right. I am sending 134.90 back.","refund":true,"tip":"Clear and calm."}'
        : system.startsWith?.('Translate the interface') ? JSON.stringify(JSON.parse(body.messages[1].content).map((l) => `«${l}»`))
        : system.startsWith?.('You are Red Pen, a talking red pen that marks bills: sharp') ? '<happy>You got back ₹134.90 this month. [LAUGH]'
        : Array.isArray(system) || system.startsWith('Read this bill') ? '```json\n' + JSON.stringify(BILL) + '\n```'
        : system.startsWith('Translate') ? JSON.stringify(JSON.parse(body.messages[1].content).map((l) => `[t] ${l}`))
        : system.startsWith('You are Red Pen') ? '<confused>Fifteen percent? <b>Really</b>? [LAUGH] [YAWN] I circled it.'
        : system.startsWith('Write ') ? '"Hola, ¿me ayuda a revisar la cuenta?"' : 'The 15% is a tip. It is your choice.';
      return send(200, { choices: [{ message: { content } }] });
    }
    if (req.url === '/v2/systemone') {
      return send(200, { answers: Object.fromEntries(Object.keys(body.questions).map((k) => [k, { type: 'choice', choice: 'service', confidence: 0.9, probabilities: { service: 0.94, other: 0.06 } }])) });
    }
    if (req.url === '/translate') return send(200, { translated_text: `[${body.target_language_code}] ${body.input}` });
    if (req.url === '/text-to-speech') return body.model === 'refused-voice' ? send(400, {}) : send(200, { audios: ['SUQzBAAAAAAAI1RTU0U='] });
    if (req.url === '/voices/clone') return send(200, { audio_b64: 'SUQzBAAAAAAAI1RTU0U=', request_id: 'r' });
    if (req.url === '/speech-to-text') return send(200, { transcript: raw.includes('name="mode"\r\n\r\ntranslate') ? (raw.length > 90000 ? 'This is my own voice and I agree to red pen using it to make this voice note' : 'hello hello') : 'What is this 15% for?', language_code: 'en-IN' });
    if (req.url === '/v2/dictate') return send(200, { text: 'Tacos, 3 at 25 each, 85. Total 166.75.', transcript: 'x' });
    if (req.url === '/doc-ai/v1/job/parse') return send(200, { job_id: 'j1', status: 'pending' });
    if (req.url === '/doc-ai/v1/job/j1/status') return send(200, { status: seen.filter((x) => x.path === req.url).length < 2 ? 'running' : 'completed' });
    if (req.url === '/doc-ai/v1/job/j1/results') return send(200, { documents: [{ pages: [{ blocks: [{ reading_order: 2, text: 'Total 166.75' }, { reading_order: 1, text: '<table><tr><td>Tacos</td><td>85</td></tr></table>' }] }] }] });
    return send(404, {});
  });
}
if (process.argv[1]?.endsWith('fake-sarvam.js')) fakeSarvam().listen(3999);
