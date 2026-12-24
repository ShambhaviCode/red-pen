// Which model writes and which voice speaks, per language.
// Indian languages and English go to Sarvam 105B. Other world languages go to gemma4 on Token Factory.
export const NAMES = {
  en: 'English', hi: 'Hindi', bn: 'Bengali', ta: 'Tamil', te: 'Telugu', mr: 'Marathi', gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam', pa: 'Punjabi', od: 'Odia', ur: 'Urdu',
  es: 'Spanish', pt: 'Portuguese', fr: 'French', de: 'German', it: 'Italian', nl: 'Dutch', tr: 'Turkish', ar: 'Arabic', id: 'Indonesian', vi: 'Vietnamese', th: 'Thai', ja: 'Japanese', ko: 'Korean', zh: 'Simplified Chinese',
};
export const INDIAN = new Set(['hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'od', 'ur']);
export const VOICED = new Set(['en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'od']);
export const code = (value) => (Object.hasOwn(NAMES, value) ? value : 'en');
export const writer = (lang) => (lang === 'en' || INDIAN.has(lang) ? 'sarvam-105b-conversations' : 'gemma4');
