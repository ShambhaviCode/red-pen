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
