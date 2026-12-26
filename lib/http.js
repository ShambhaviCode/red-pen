import { AppError } from './sarvam.js';
import { onShift, asHeader } from './work.js';

const hits = new Map();
const WINDOW = 10 * 60_000;
const LIMIT = 300; // reading one bill aloud takes about 15 calls
const LIVE = 900; // words shown while you speak, about one call a second
const DAILY = Number(process.env.MAX_CALLS_PER_DAY) || 1500; // per running server
let today = '', calls = 0;

// Best-effort limit per visitor, so a public link cannot drain the credits quickly.
function limit(request) {
  const url = new URL(request.url), live = url.pathname === '/api/hear' && url.searchParams.has('live');
  const ip = `${(request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim()}${live ? ' live' : ''}`;
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW);
  if (recent.length >= (live ? LIVE : LIMIT)) throw new AppError(429, 'That is a lot of bills. Wait ten minutes, then carry on.');
  const day = new Date().toISOString().slice(0, 10);
  if (day !== today) { today = day; calls = 0; }
  calls += live ? 0.2 : 1;
  if (calls > DAILY) throw new AppError(429, 'Red Pen has checked all it can today. The samples still work, and it opens again tomorrow.');
  recent.push(now);
  hits.set(ip, recent);
}

function sameSite(request) {
  const origin = request.headers.get('origin');
  if (!origin) return;
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (host && origin.replace(/^https?:\/\//, '') !== host) throw new AppError(403, 'This API only answers its own site.');
}

export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  });

export const route = (handler) => async (request) => {
  try {
    sameSite(request);
    limit(request);
    const { data, notes } = await onShift(() => handler(request));
    return json(data, 200, notes.size ? { 'X-Work': asHeader(notes) } : {});
  } catch (err) {
    if (!(err instanceof AppError)) console.error(err);
    return json({ error: err instanceof AppError ? err.message : 'Something broke on the server. Try again.' }, err.status || 500);
  }
};

export async function body(request, maxBytes = 200_000) {
  const raw = await request.text();
  if (raw.length > maxBytes) throw new AppError(413, 'That is too large. Send one bill at a time.');
  try {
    return JSON.parse(raw);
  } catch {
    throw new AppError(400, 'The request was not valid JSON.');
  }
}

export const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
