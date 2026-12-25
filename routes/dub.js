// A voice note or clip about a bill, in your own language (Content Studio dubbing).
// POST starts a job, GET asks how it is going. The speaker's voice is never cloned, since they haven't agreed to it.
import { route, text } from '../lib/http.js';
import { startDub, dubProgress, AppError } from '../lib/sarvam.js';
import { CLONED, code } from '../lib/languages.js';

const PER_DAY = Number(process.env.MAX_DUBS_PER_DAY) || 25; // dubbing costs far more than any other call
let day = '', done = 0;

export const POST = route(async (request) => {
  const form = await request.formData().catch(() => { throw new AppError(400, 'That file could not be read.'); });
  const clip = form.get('clip'), lang = code(form.get('language'));
  if (!(clip instanceof Blob) || !/^(audio|video)\//.test(clip.type)) throw new AppError(400, 'Use a voice note, a sound file or a short video.');
  if (clip.size < 800) throw new AppError(422, 'That file is empty.');
  if (clip.size > 4_000_000) throw new AppError(413, 'Keep it under 4 MB. A voice note of two minutes fits.');
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; done = 0; }
  if (++done > PER_DAY) throw new AppError(429, 'That’s all the dubbing for today. It opens again tomorrow.');
  const target = CLONED.has(lang) ? lang : 'en';
  return { id: await startDub(await clip.arrayBuffer(), clip.type, target, text(clip.name, 60)), language: target };
});

export const GET = route(async (request) => {
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!/^[\w-]{4,80}$/.test(id)) throw new AppError(400, 'That job doesn’t exist.');
  return dubProgress(id);
});
