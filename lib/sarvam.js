import { pieces, plain } from './script.js';
import { timed } from './work.js';

// Thin client for the Sarvam AI REST APIs. The key stays on the server.
const BASE = () => process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai';

export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function explain(status) {
  if (status === 401 || status === 403) return 'Sarvam rejected the API key. Check SARVAM_API_KEY on the server.';
  if (status === 402) return 'The Sarvam account is out of credits.';
  if (status === 429) return 'Too many requests right now. Wait a minute, then try again.';
  if (status >= 500) return 'Sarvam is busy. Try again in a few seconds.';
  return 'Sarvam could not process that request.';
}

async function call(path, makeInit, { tries = 3, seconds = 45 } = {}) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new AppError(503, 'No Sarvam key is set on the server.');
  let status = 502, detail = '';
  for (let i = 0; i < tries; i++) {
    let res = null;
    try {
      const init = makeInit();
      res = await fetch(BASE() + path, {
        ...init,
        headers: { ...init.headers, 'api-subscription-key': key },
        signal: AbortSignal.timeout(seconds * 1000),
      });
    } catch (err) {
      console.error('sarvam', path, err.name);
      status = 502;
    }
    if (res?.ok) return res.json();
    if (res) {
      status = res.status;
      detail = (await res.text()).slice(0, 300);
      console.error('sarvam', path, status, detail);
    }
    if (![429, 502, 503].includes(status)) break;
    if (i < tries - 1) await wait(400 * 2 ** i);
  }
  const err = new AppError(status === 429 ? 429 : 502, explain(status));
  err.upstream = status;
  err.detail = detail;
  throw err;
}

const post = (path, body, options) =>
  call(path, () => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }), options);

/** Sarvam 105B and Token Factory models: text out. schema asks for JSON in exactly that shape, json for any JSON. */
const thinks = new Set(); // models that turned down a request to answer without thinking first
export async function chat({ model, messages, json = false, schema, maxTokens = 900, temperature = 0.4, quick = false }) {
  const body = { model, messages, temperature, max_tokens: maxTokens };
  if (quick && model.startsWith('sarvam') && !thinks.has(model)) body.reasoning_effort = null;
  if (schema) body.response_format = { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema } };
  else if (json) body.response_format = { type: 'json_object' };
  const ask = () => timed(model.startsWith('sarvam') ? 'm105b' : 'factory', () => post('/v2/chat/completions', body));
  let data;
  try {
    data = await ask();
  } catch (err) {
    // A model may not take one of the extras. The prompt also asks for JSON, so ask once more in the plainest way.
    if (err.upstream !== 400 || !(body.response_format || 'reasoning_effort' in body)) throw err;
    if ('reasoning_effort' in body) { thinks.add(model); delete body.reasoning_effort; } else delete body.response_format;
    try { data = await ask(); } catch (again) {
      if (again.upstream !== 400 || !body.response_format) throw again;
      delete body.response_format;
      data = await ask();
    }
  }
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new AppError(502, 'The model sent back an empty answer. Try again.');
  return text;
}

/** Saaras: speech in any supported language to text. */
export async function transcribe(bytes, type, mode) {
  const ext = { 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav' }[type] || 'webm';
  return timed('saaras', () => call('/speech-to-text', () => {
    const form = new FormData();
    form.set('file', new Blob([bytes], { type }), `retelling.${ext}`);
    form.set('model', 'saaras:v4');
    form.set('mode', mode);
    form.set('language_code', 'unknown');
    return { method: 'POST', body: form };
  }));
}

// Voices by language. Languages without their own entry use the first one with their language code.
const VOICES = {
  customer: { any: 'ishita_enhi_customer_expressive', en: 'neha_en_customer', hi: 'ritu_hi_customer_warm' },
  agent: { any: 'ishita_enhi_customer_expressive', en: 'simran_en_customer', hi: 'aarti_hi_customer' },
  pen: { any: 'roopa_hi_companion', en: 'aparna_en_companion' }, // a woman, warm and steady
};
const SPOKEN = new Set(['bn', 'en', 'gu', 'hi', 'kn', 'ml', 'mr', 'od', 'pa', 'ta', 'te']);

/** True when a voice model that can act out feelings is set up. */
export const expressive = () => Boolean(process.env.SARVAM_TTS_MODEL);

/**
 * Text to a base64 MP3. SARVAM_TTS_MODEL, a private setting, picks the voice model. Without it, or if that
 * model turns a request down, the public Bulbul models speak the same words without the feelings.
 */
const spoken = new Map(); // the same words in the same voice are only made once
export async function speak(script, language, options = {}) {
  const key = JSON.stringify([script, language, options.role, options.standard]);
  if (!spoken.has(key)) {
    if (spoken.size > 150) spoken.delete(spoken.keys().next().value);
    spoken.set(key, perform(script, language, options).catch((err) => { spoken.delete(key); throw err; }));
  }
  return spoken.get(key);
}
async function perform(script, language, { role = 'customer', standard = false, only = false }) {
  const base = String(language || 'en-IN').slice(0, 2), known = SPOKEN.has(base);
  const speaker = VOICES[role][base] || VOICES[role].any;
  const models = [!standard && process.env.SARVAM_TTS_MODEL, 'bulbul:v4-flash', 'bulbul:v3'].filter(Boolean);
  let problem;
  for (const model of models) {
    const acts = model === process.env.SARVAM_TTS_MODEL && !standard;
    const voice = model === 'bulbul:v3' ? 'ishita' : speaker;
    try {
      const clips = await timed(acts ? 'voice' : 'bulbul', () => Promise.all(pieces(acts ? script : plain(script)).map((text) =>
        post('/text-to-speech', { text, language_code: known ? `${base}-IN` : 'en-IN', model, speaker: voice, output_audio_codec: 'mp3' }, { tries: 2, seconds: 90 }))));
      return Buffer.concat(clips.map((c) => Buffer.from(c.audios[0], 'base64'))).toString('base64');
    } catch (err) {
      problem = err;
      if (only || ![400, 403, 404, 422].includes(err.upstream)) throw err;
    }
  }
  throw problem;
}

/** Sarvam Prism: yes/no questions answered with a probability. */
export async function decide(state, questions) {
  const data = await timed('prism', () => post('/v2/systemone', { model: 'sarvam-prism', state, questions }));
  return data.answers || {};
}

/** Sarvam Translate: English to any of the scheduled Indian languages. */
const translated = new Map();
export async function translate(text, language) {
  const key = `${language} ${text}`;
  if (translated.has(key)) return translated.get(key); // most explanations repeat word for word
  const data = await timed('translate', () => post('/translate', {
    input: text.slice(0, 2000),
    source_language_code: 'en-IN',
    target_language_code: `${language}-IN`,
    model: 'sarvam-translate:v1',
  }));
  if (translated.size > 2000) translated.clear();
  if (data.translated_text) translated.set(key, data.translated_text);
  return data.translated_text || text;
}

/** Dictate: a spoken note to clean, punctuated text. */
export async function dictate(bytes, type) {
  const data = await timed('dictate', () => call('/v2/dictate', () => {
    const form = new FormData();
    form.set('file', new Blob([bytes], { type }), `note.${type === 'audio/mp4' ? 'm4a' : type === 'audio/ogg' ? 'ogg' : type === 'audio/mpeg' ? 'mp3' : 'webm'}`);
    form.set('mode', 'codemix');
    form.set('style', JSON.stringify({ preset: 'clean' }));
    return { method: 'POST', body: form };
  }));
  return (data.text || data.transcript || '').trim();
}

/** Document AI: a PDF invoice to text, in reading order. Jobs are asynchronous, so this waits for one. */
export const parsePdf = (bytes, language = 'en-IN') => timed('docai', () => pdfJob(bytes, language));
async function pdfJob(bytes, language) {
  const job = await call('/doc-ai/v1/job/parse', () => {
    const form = new FormData();
    form.set('file', new Blob([bytes], { type: 'application/pdf' }), 'bill.pdf');
    form.set('language', language);
    form.set('output_format', 'json');
    return { method: 'POST', body: form };
  });
  const get = (path) => call(`/doc-ai/v1/job/${encodeURIComponent(job.job_id)}/${path}`, () => ({ method: 'GET' }));
  const until = Date.now() + 70_000;
  for (let ms = 1200; ; ms = Math.min(4000, ms * 1.3)) {
    await wait(process.env.SARVAM_BASE_URL ? 5 : ms);
    const { status } = await get('status');
    if (status === 'completed' || status === 'partially_completed') break;
    if (status === 'failed' || status === 'rejected' || Date.now() > until) throw new AppError(422, 'That PDF could not be read.');
  }
  const { documents = [] } = await get('results');
  return documents.flatMap((d) => d.pages || []).flatMap((p) => (p.blocks || []).slice().sort((a, b) => a.reading_order - b.reading_order))
    .map((b) => b.text).filter(Boolean).join('\n').replace(/<\/t[dh]>\s*<t[dh][^>]*>/g, ' | ').replace(/<\/tr>/g, '\n').replace(/<[^>]+>/g, '').replace(/\n{2,}/g, '\n').trim();
}

/** Content Studio voice cloning: words spoken in the voice of a short recording. Nothing is stored. */
export async function cloneVoice(wav, text, language) {
  const data = await timed('studio', () => call('/voices/clone', () => {
    const form = new FormData();
    form.set('ref_audio', new Blob([wav], { type: 'audio/wav' }), 'voice.wav');
    form.set('text', text.slice(0, 1000));
    form.set('language_code', `${language}-IN`);
    form.set('output_audio_codec', 'mp3');
    return { method: 'POST', body: form };
  }, { tries: 2, seconds: 90 }));
  return data.audio_b64 || data.audio;
}

/** Content Studio dubbing: a clip to another language, in a standard voice. Returns the job to ask about. */
const forDub = (lang) => (lang === 'od' ? 'or-IN' : `${lang}-IN`);
export const startDub = (...clip) => timed('studio', () => sendDub(...clip));
async function sendDub(bytes, type, lang, name) {
  const { data } = await post('/dubbing/jobs', { src_lang: 'auto', target_langs: [forDub(lang)], export_options: ['audio', 'srt'], voice_cloning: false, voice_id: 'ishita', num_speakers: 1, register: 'modern-colloquial', job_name: name || 'Red Pen voice note' });
  // The clip goes straight to storage. That address is signed, so the key must not travel with it.
  const put = await fetch(data.upload_url, { method: 'PUT', headers: { 'Content-Type': type, 'x-ms-blob-type': 'BlockBlob' }, body: bytes, signal: AbortSignal.timeout(60_000) }).catch(() => null);
  if (!put?.ok) throw new AppError(502, 'The clip could not be uploaded. Try again.');
  await post(`/dubbing/jobs/${encodeURIComponent(data.job_id)}/start`, {});
  return data.job_id;
}
export async function dubProgress(id) {
  const get = (path) => call(`/dubbing/jobs/${encodeURIComponent(id)}/${path}`, () => ({ method: 'GET' }));
  const { data } = await get('live-status');
  if (data.status === 'failed' || data.status === 'deleted') throw new AppError(422, 'That clip could not be translated. Try a clearer one.');
  const waiting = { done: false, progress: data.progress || 0 };
  if (data.status !== 'completed' && data.status !== 'partial_failure') return waiting;
  const list = (await get('export-status?limit=10')).data.exports || [];
  const url = (...types) => list.find((e) => types.includes(e.export_type) && e.status === 'completed' && !e.is_stale)?.download_url;
  const audio = url('audio', 'mp3'), srt = url('srt');
  if (!audio) { if (list.some((e) => e.export_type !== 'srt' && e.status === 'failed')) throw new AppError(422, 'The translated voice did not come through. Try again.'); return { ...waiting, progress: 99 }; }
  const raw = srt ? await fetch(srt, { signal: AbortSignal.timeout(15_000) }).then((r) => (r.ok ? r.text() : '')).catch(() => '') : '';
  return { done: true, progress: 100, audio, words: raw.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim() && !/^\d+$/.test(l.trim()) && !l.includes('-->')).join(' ').slice(0, 4000) };
}

// Voice Agents. The agent is built in Sarvam's dashboard, and these IDs say which one it is.
// It takes its own key, from Settings > API Key there. The key for the other APIs is refused.
const agent = () => ({ org: process.env.SARVAM_ORG_ID, space: process.env.SARVAM_WORKSPACE_ID, id: process.env.SARVAM_AGENT_ID });
export const hasAgent = () => Boolean(process.env.SARVAM_AGENTS_KEY) && Object.values(agent()).every((v) => /^[\w.-]{3,80}$/.test(v || ''));

export async function callAddress() {
  const key = process.env.SARVAM_AGENTS_KEY;
  if (!hasAgent()) throw new AppError(503, 'Voice calls are not set up on this server. You can still practise by typing.');
  const { org, space, id } = agent(), base = process.env.SARVAM_AGENTS_URL || 'https://apps.sarvam.ai/api/app-runtime';
  let res;
  try {
    res = await fetch(`${base}/orgs/${org}/workspaces/${space}/apps/${id}/url?interaction_type=call`, { headers: { 'X-API-Key': key }, signal: AbortSignal.timeout(15_000) });
  } catch { throw new AppError(502, explain(502)); }
  if (!res.ok) {
    console.error('sarvam agent', res.status, (await res.text().catch(() => '')).slice(0, 300));
    throw new AppError(res.status === 429 ? 429 : 502, [401, 403].includes(res.status) ? 'Sarvam Voice Agents rejected its key. Check SARVAM_AGENTS_KEY on the server.' : explain(res.status));
  }
  const { url, reference_id } = await res.json();
  if (!/^wss?:\/\//.test(url || '')) throw new AppError(502, 'The call could not be connected. Try again.');
  return { url, reference_id };
}
