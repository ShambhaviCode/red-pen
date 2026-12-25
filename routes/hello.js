// The pen's greeting. The words and the voice are the same for everyone, so the network keeps one copy per language.
import { route } from '../lib/http.js';
import { speak, AppError } from '../lib/sarvam.js';
import { VOICED, code } from '../lib/languages.js';
import { translateUi } from './ui.js';

const LINE = 'Hi, I’m Red Pen. Got a bill? Let me see it.';
const LINES = {
  en: LINE,
  hi: 'नमस्ते, मैं Red Pen हूँ। कोई बिल है? मुझे दिखाइए।',
  bn: 'হ্যালো, আমি Red Pen। কোনো বিল আছে? আমাকে দেখান।',
  ta: 'வணக்கம், நான் Red Pen. பில் இருக்கா? காட்டுங்க.',
  te: 'నమస్తే, నేను Red Pen. బిల్లు ఉందా? నాకు చూపించండి.',
  mr: 'नमस्कार, मी Red Pen. बिल आहे का? मला दाखवा.',
  gu: 'નમસ્તે, હું Red Pen છું. કોઈ બિલ છે? મને બતાવો.',
  kn: 'ನಮಸ್ಕಾರ, ನಾನು Red Pen. ಬಿಲ್ ಇದೆಯಾ? ನನಗೆ ತೋರಿಸಿ.',
  ml: 'നമസ്കാരം, ഞാൻ Red Pen. ബില്ലുണ്ടോ? എന്നെ കാണിക്കൂ.',
  pa: 'ਹੈਲੋ, ਮੈਂ Red Pen ਹਾਂ। ਕੋਈ ਬਿੱਲ ਹੈ? ਮੈਨੂੰ ਦਿਖਾਓ।',
  od: 'ନମସ୍କାର, ମୁଁ Red Pen। ବିଲ୍ ଅଛି କି? ମୋତେ ଦେଖାନ୍ତୁ।',
};

const greet = route(async (request) => {
  const lang = code(new URL(request.url).searchParams.get('lang'));
  const words = LINES[lang] || (await translateUi(lang, [LINE]))[0];
  if (!words) throw new AppError(502, 'The greeting did not arrive. Try again.');
  return { text: words, audio: VOICED.has(lang) ? await speak(words, `${lang}-IN`, { role: 'pen' }) : null };
});

export async function GET(request) {
  const reply = await greet(request);
  if (reply.ok) {
    reply.headers.set('Cache-Control', 'public, max-age=3600');
    reply.headers.set('CDN-Cache-Control', 'public, s-maxage=2592000');
    reply.headers.set('Vercel-CDN-Cache-Control', 'public, s-maxage=2592000');
  }
  return reply;
}
