// Your message as a voice note in your own voice (Content Studio voice cloning).
// The recording has to be the speaker reading a consent sentence. Saaras checks that before anything is cloned.
import { route, text } from '../lib/http.js';
import { cloneVoice, transcribe, AppError } from '../lib/sarvam.js';
import { CLONED, code } from '../lib/languages.js';

export const CONSENT = 'This is my own voice, and I agree to Red Pen using it to make this voice note.';

export function agrees(heard) {
  const words = (s) => s.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean);
  const said = new Set(words(heard)), wanted = [...new Set(words(CONSENT))];
  return ['own', 'voice', 'agree'].every((w) => said.has(w)) && wanted.filter((w) => said.has(w)).length / wanted.length >= 0.6;
}

export const POST = route(async (request) => {
  const form = await request.formData().catch(() => { throw new AppError(400, 'That recording could not be read.'); });
  const lang = code(form.get('language')), clip = form.get('voice'), words = text(form.get('text'), 900);
  if (!words) throw new AppError(400, 'There is no message to speak.');
  if (!CLONED.has(lang)) throw new AppError(422, 'Voice notes work in English and 11 Indian languages. Switch the message to one of those.');
  if (!(clip instanceof Blob) || clip.size < 40_000) throw new AppError(422, 'That was too short. Read the whole sentence out loud.');
  if (clip.size > 2_000_000) throw new AppError(413, 'That was too long. Read just the sentence.');
  const wav = await clip.arrayBuffer();
  const heard = (await transcribe(wav, 'audio/wav', 'translate')).transcript || '';
  if (!agrees(heard)) throw new AppError(422, 'I couldn’t hear the whole sentence. Read it out loud exactly as it’s written.');
  const audio = await cloneVoice(wav, words, lang);
  if (!audio) throw new AppError(502, 'The voice note came back empty. Try again.');
  return { audio };
});
