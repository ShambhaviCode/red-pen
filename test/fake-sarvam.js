// A stand-in for the Sarvam API with the documented request and response shapes.
import { createServer } from 'node:http';

const asked = new Set();
const BILL = {
  shop: 'Taquería Ficticia', date: '21/12/2026', country: 'MX', currency: 'MXN', online: false, kind: 'restaurant',
  items: [{ name: 'Tacos de nopales', qty: 3, rate: 25, mrp: null, amount: 85 }, { name: 'Agua de jamaica', qty: 2, rate: 30, mrp: null, amount: 60 }],
  charges: [{ name: 'Cargo por atención', percent: 15, amount: 21.75 }], subtotal: 145, total: 166.75,
};

// Half a second of a real tone, so players have something to play.
export const BEEP = 'SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMQAAAAAAAAAAAAAA//NYwAAAAAAAAAAAAEluZm8AAAAPAAAAEAAABTQAMDAwMDAwPj4+Pj4+TExMTExMWVlZWVlZZ2dnZ2dnZ3V1dXV1dYODg4ODg5GRkZGRkZ+fn5+fn5+srKysrKy6urq6urrIyMjIyMjW1tbW1tbW5OTk5OTk8vLy8vLy////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQCgAAAAAAAAAU08Qj2CgAAAAAAAAAAAAAA//MoxAALwALNv0EYAqkAZLh/+AAD4Pg+D58EIPg+CDjkuD4Pg/wQdg+f/5QP8HDmIAf1g4cyAP8CO5/oaUoF//4NAE9feP39//MoxAwQMOaIAZuQADCi84RmBhkcYogUUPHFQHyDeEPhAcYt6ADqHcxAhzhzij/kVIqZF4vf+iiYiI99YKiI9/BV///7kadq//MoxAYOaHY4Ad4QAG5AXCMAUCYBA1GBsC6YWA8ppwDDG/6QMYr4uhhzBXmEkJGFwdTAuAFR9ep+rUyKu////0qld5dpf0Kg//MoxAcNYGowAAe2LAgIATMAMC4wFgbzBZFuMmryg1QR5jBGBdMdBDhrMys1BSMiK06Kzwxv//////6q///9yh+3tYSIgIYB//MoxAwOmG4sAOf4gA2YUHRjlDmlM8YaChKGN6BGRgZ4FqZnNJqaAGOSIBiegY09+JfSAn////0f/r2V///9yRsrSlLiYFHi//MoxAwOcG4sAN+4gLDFwBY5+QoapoTx2mAfGI2C+ZFQZhDUBdEEgTVSbDJJuoGXf//////s/////6H///3TP6zpIYtyCQUY//MoxA0MsGo0AOe2gBBCYbKxmCVmULkyauwxpgrgfGECZtN4Y8bAoxTWcWLWR7P///+9///9U8UgZmSHMKA4wKKzDhmMs0ky//MoxBULsG40AOe2gRDW00dRvzCECENGQDgZ0yYjDjRSbyReWWwx///9R96HRZKi2HDgCSzUhI9FXNJw6M52QjTD2BgMgHIx//MoxCENGG4wAN+4gC28AHMUBS23oj8xXD3////R//0K///9UrtM5SFLhAADmCQ0YkJpnOJGXBd0bHItRg4AWgUgNc2zGUEB//MoxCcLkG40AOe2gRUnS40VtcpqsSN+WQpOCMAsEARGAaCyYGwlBix4aGYIMgYLoN5t1p8MRoRg0rW5C5y3YCP////T//21//MoxDMMmG44AAe0LP///cxH488yvAwHMUADORc5hoM3dIw3agnjC5BPMYlMxNDgCTguAW4ROYrgg///////9ar///3WhlrS//MoxDsMyGo4AN+4gKZCSWWMIDzIzY3DVMsuWM2BhGzBzASICU0PUMMPAMKrqd2XWep////6Kv///C7DbX05EVBIAAwGQQTB//MoxEIMEG44AN+2gBwaTDdExMSKRUweQ0wuAAAgLAgFcwEACzAUAKRQYJQ08+HeYBIIH//C1gyBfXl7/hgLMDhMcLZkw8GB//MoxEwM8HZAAV4YAIRHDCOWEEZtGIWLh4T4QKxk0AFIwDwwFgH+KAGqMmQP/yOIgTBiT//5TMicMDEn//86kaHETdv+kIAM//MoxFMYEXKAK5ygAJhD/8BhsEgGGwz//3JqBuXcNRIlTmgEArIgFFjqkjppEiRJBRoUNig2IK4KdCG4i+grgp2R2IvwV0L8//MoxC0MkF6QWcYIAYb034rsqkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq';

export const quiet = { on: false };
export const fakeAgents = [];
export const fakeTurn = { text: '', polls: 0, answer: (text) => JSON.stringify({ steps: [...text.matchAll(/^(\d+)\. (.+?): .*?([₹$€£][\d,.]*\d)/gm)].slice(0, 3).map((m) => ({ fact: Number(m[1]), do: `Sort out the ${m[2]}.`, why: `It is worth ${m[3]}.` })) }) };
export function fakeSarvam(seen = []) {
  return createServer(async (req, res) => {
  if (/^\/orgs\/[^/]+\/workspaces\/[^/]+\/apps\/[^/]+\/url/.test(req.url)) return void res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ url: 'ws://localhost:3999/call?token=once', reference_id: 'ref-1' }));
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    const type = req.headers['content-type'] || '';
    const body = type.includes('json') ? JSON.parse(raw) : null;
    seen.push({ path: req.url, body, raw: body ? null : raw.toString('latin1'), key: req.headers['api-subscription-key'] });
    const send = (status, data) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
    if (req.url === '/rates') return send(200, { result: 'success', time_next_update_unix: 0, rates: { USD: 1, INR: 85, EUR: 0.9, GBP: 0.8, KES: 130, NZD: 1.7 } });
    if (req.url.startsWith('/store/')) { // signed storage, which must never see the key
      if (req.headers['api-subscription-key']) return send(400, {});
      if (req.method === 'PUT') return res.writeHead(req.headers['x-ms-blob-type'] === 'BlockBlob' ? 201 : 403).end();
      return req.url.endsWith('.srt') ? res.writeHead(200).end('1\n00:00:00,000 --> 00:00:02,000\nWe will send back 99 rupees\n\n2\n00:00:02,000 --> 00:00:04,000\nwithin five days.\n') : res.writeHead(200, { 'Content-Type': 'audio/mpeg' }).end(Buffer.from(BEEP, 'base64'));
    }
    // Managed Agents: its own host in real life, with a Bearer key and its own header.
    if (/^\/v2\/agents|^\/v1\/(conversations|responses)/.test(req.url)) {
      if (req.headers.authorization !== 'Bearer test-key' || req.headers['x-panja-origin'] !== 'managed_agents') return send(401, { error: { code: 'CHAT_UNAUTHORIZED' } });
      if (req.url.startsWith('/v2/agents?')) return send(200, { data: fakeAgents, total: fakeAgents.length, hasMore: false });
      if (req.url === '/v2/agents') { const a = { id: `ag_${fakeAgents.length + 1}`, name: body.name, liveVersion: null }; fakeAgents.push(a); return send(201, a); }
      if (req.url.endsWith('/versions')) return send(201, { version: 1 });
      if (req.url.endsWith('/deploy')) { fakeAgents.find((a) => req.url.includes(a.id)).liveVersion = 1; return send(200, { liveVersion: 1 }); }
      if (req.url === '/v1/conversations') return fakeAgents.find((a) => a.id === body.agentId)?.liveVersion ? send(201, { id: 'conv_1' }) : send(409, { error: { code: 'CHAT_CONFLICT', reason: 'AGENT_NOT_DEPLOYED' } });
      if (req.url === '/v1/responses') { fakeTurn.text = body.message.parts[0].text; fakeTurn.polls = 0; return send(202, { responseId: 'resp_1' }); }
      if (req.url.endsWith('/status')) return send(200, { status: fakeTurn.polls++ < 2 ? 'in_progress' : 'completed' });
      return send(200, { output: [{ role: 'assistant', parts: [{ type: 'text', text: fakeTurn.answer(fakeTurn.text) }] }] });
    }
    if (req.headers['api-subscription-key'] !== 'test-key') return send(403, { error: { message: 'bad key' } });
    if (req.url === '/v2/chat/completions') {
      const system = body.messages[0].content;
      const content = system.startsWith?.('This is a practice call') ? '{"reply":"You are right. I am sending 134.90 back.","refund":true,"tip":"Clear and calm."}'
        : system.startsWith?.('Translate the interface') ? JSON.stringify(Object.fromEntries(JSON.parse(body.messages[1].content).filter((l) => !/^Forget/.test(l) && !(/^Once/.test(l) && !asked.has(l) && asked.add(l))).map((l) => [l.replace('’', "'"), /^Lose/.test(l) ? 'x' : /^Bracket/.test(l) ? '«[Bracket] me»' : `«${l}»`])))
        : system.startsWith?.('You are Red Pen, a talking red pen that marks bills: sharp') ? /blank/.test(body.messages.at(-1).content) && !asked.has('blank') && asked.add('blank') ? '{"reply":"","action":"none"}' : /tamil/i.test(body.messages.at(-1).content) ? '{"reply":"<happy>சரி, இனி தமிழ்.","action":"language","value":"ta"}' : /sample/i.test(body.messages.at(-1).content) ? '{"reply":"Here is one.","action":"sample","value":"paris"}' : /klingon/i.test(body.messages.at(-1).content) ? '{"reply":"I can’t speak that one yet.","action":"language","value":"tlh"}' : '<happy>You got back ₹134.90 this month. [LAUGH]'
        : system.startsWith?.('Someone describes their monthly money') ? (/nothing/.test(body.messages[1].content) ? '{}' : /किराया/.test(body.messages[1].content) ? (body.model === 'gemma4' ? '{"income":60000,"must":[18000,9000],"owed":25000,"day":5}' : '{"income":60000,"must":[18000,9000],"share":0,"saved":0,"owed":27000,"rate":0,"rate_every":"year","day":5}') : '{"income":85000,"must":[42000],"share":0,"saved":0,"owed":40000,"rate":42,"rate_every":"year","day":0}')
        : system.startsWith?.('The person names things') ? '{"subscriptions":[{"name":"Headphones","amount":24990,"currency":"INR","every":"month","next":""}]}'
        : system.startsWith?.('Find every subscription') ? '{"subscriptions":[{"name":"Skyline Music","amount":119,"currency":"INR","every":"month","next":""},{"name":"PixVault 200 GB","amount":2100,"currency":"INR","every":"year","next":"2027-01-09"}]}'
        : /two nights lost/.test(system) ? JSON.stringify({ ...BILL, currency: 'INR', items: [{ name: 'Deluxe room 2 nights', qty: 1, rate: 4500, amount: 9000 }, { name: 'breakfast 2', qty: 1, rate: 450, amount: 1350 }, { name: 'pickup', qty: 1, rate: 1200, amount: 1200 }] })
        : /skipped some/.test(system) ? JSON.stringify({ ...BILL, shop: '', currency: 'INR', total: null })
        : body.model === 'sarvam-105b' && /nothing for you/.test(system) ? '{"items":[]}'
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
    if (req.url === '/text-to-speech') return body.model === 'refused-voice' ? send(400, {}) : send(200, { audios: [BEEP] });
    if (req.url === '/voices/clone') return send(200, { audio_b64: BEEP, request_id: 'r' });
    if (req.url === '/speech-to-text' && quiet.on) return send(200, { transcript: '' });
    if (req.url === '/speech-to-text') return send(200, { transcript: raw.includes('name="mode"\r\n\r\ntranslate') ? (raw.length > 90000 ? 'This is my own voice and I agree to red pen using it to make this voice note' : 'hello hello') : 'What is this 15% for?', language_code: 'en-IN' });
    if (req.url === '/v2/dictate') return send(200, { text: 'Tacos, 3 at 25 each, 85. Total 166.75.', transcript: 'x' });
    if (req.url === '/doc-ai/v1/job/parse') return send(200, { job_id: 'j1', status: 'pending' });
    if (req.url === '/doc-ai/v1/job/j1/status') return send(200, { status: seen.filter((x) => x.path === req.url).length < 2 ? 'running' : 'completed' });
    if (req.url === '/doc-ai/v1/job/j1/results') return send(200, { documents: [{ pages: [{ blocks: [{ reading_order: 2, text: 'Total 166.75' }, { reading_order: 1, text: '<table><tr><td>Tacos</td><td>85</td></tr></table>' }] }] }] });
    const here = `http://${req.headers.host}`;
    if (req.url === '/dubbing/jobs' && !body.voice_cloning && !body.voice_id) return send(400, { message: 'voice_id is required when voice_cloning is false' });
    if (req.url === '/dubbing/jobs') return send(200, { status: 'success', message: 'ok', data: { job_id: 'dub-1', upload_url: `${here}/store/dub-1`, expires_in_hours: 1 } });
    if (req.url === '/dubbing/jobs/dub-1/start') return send(200, { status: 'success' });
    if (req.url === '/dubbing/jobs/dub-1/live-status') { const n = seen.filter((x) => x.path === req.url).length; return send(200, { data: { job_id: 'dub-1', status: n < 2 ? 'in_progress' : 'completed', progress: n < 2 ? 40 : 100 } }); }
    if (req.url.startsWith('/dubbing/jobs/dub-1/export-status')) return send(200, { data: { exports: [{ export_type: 'audio', status: 'completed', is_stale: false, download_url: `${here}/store/dub.mp3` }, { export_type: 'srt', status: 'completed', is_stale: false, download_url: `${here}/store/dub.srt` }] } });
    return send(404, {});
  });
}
if (process.argv[1]?.endsWith('fake-sarvam.js')) fakeSarvam().listen(3999);
