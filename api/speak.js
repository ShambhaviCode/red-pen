// Words to speech. mood sets how a rehearsed message is performed, role picks who is speaking.
import { route, body, text } from '../lib/http.js';
import { speak, AppError } from '../lib/sarvam.js';
import { VOICED, code } from '../lib/languages.js';
import { MOODS, tidy, plain } from '../lib/script.js';

export const POST = route(async (request) => {
  const input = await body(request, 8_000);
  const lang = code(input.language), words = tidy(text(input.text, 1200));
  if (!plain(words)) throw new AppError(400, 'There is nothing to read out.');
  if (!VOICED.has(lang)) return { audio: null };
  const feeling = Object.hasOwn(MOODS, input.mood) ? `<${MOODS[input.mood]}>` : '';
  return { audio: await speak(feeling + words, `${lang}-IN`, { role: ['pen', 'agent'].includes(input.role) ? input.role : 'customer' }) };
});
