// The pen's greeting. The words and the voice are the same for everyone, so the network keeps one copy per language.
import { route } from '../lib/http.js';
import { speak, expressive, AppError } from '../lib/sarvam.js';
import { VOICED, code } from '../lib/languages.js';
import { translateUi } from './ui.js';

const LINE = 'Hi, I’m Red Pen. Got a bill? Let me see it.';

const greet = route(async (request) => {
  const lang = code(new URL(request.url).searchParams.get('lang'));
  const words = lang === 'en' ? LINE : (await translateUi(lang, [LINE]))[0];
  if (!words) throw new AppError(502, 'The greeting did not arrive. Try again.');
  return { text: words, audio: VOICED.has(lang) ? await speak((expressive() ? '<happy>' : '') + words, `${lang}-IN`, { role: 'pen' }) : null };
});

export async function GET(request) {
  const reply = await greet(request);
  if (reply.ok) reply.headers.set('Cache-Control', 'public, max-age=3600, s-maxage=2592000');
  return reply;
}
