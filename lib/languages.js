// Which model writes and which voice speaks, per language.
// Indian languages and English go to Sarvam 105B. Other world languages go to gemma4 on Token Factory.
import { LANGUAGES, INDIAN as LIST, languageName } from '../public/js/world.js';

export const INDIAN = new Set(LIST);
export const VOICED = new Set(['en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'od']);
export const CLONED = new Set([...VOICED, 'as']);
export const KNOWN = new Set(LANGUAGES);
export const NAMES = new Proxy({}, { get: (_, c) => languageName(c) });
export const code = (value) => (KNOWN.has(value) ? value : 'en');
export const writer = (lang) => (lang === 'en' || INDIAN.has(lang) ? 'sarvam-105b-conversations' : 'gemma4');

const SCRIPTS = { hi: 'Devanagari', bn: 'Bengali', ta: 'Tamil', te: 'Telugu', gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam', pa: 'Gurmukhi', od: 'Oriya', ur: 'Arabic' };
const letters = (text, script) => (text.match(new RegExp(`\\p{Script=${script}}`, 'gu')) || []).length;
/** Somebody who speaks Hindi to an English page gets Hindi back. A language that shares the script, like Marathi, stays as it is. */
export function heardIn(text, lang) {
  const [most, count] = Object.entries(SCRIPTS).map(([l, script]) => [l, letters(text, script)]).sort((a, b) => b[1] - a[1])[0];
  if (lang !== 'en' || count < 3 || count < (text.match(/\p{L}/gu) || []).length / 2) return lang;
  return most;
}
