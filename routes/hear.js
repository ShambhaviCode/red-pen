// Speech to text (Saaras). With ?live=1 it writes down a sentence that is still being said, so hearing nothing yet is fine.
import { route } from '../lib/http.js';
import { transcribe, AppError } from '../lib/sarvam.js';

export const POST = route(async (request) => {
  const type = (request.headers.get('content-type') || '').split(';')[0];
  if (!type.startsWith('audio/')) throw new AppError(400, 'Send an audio recording.');
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength < 800) throw new AppError(422, 'That recording was empty. Check the microphone, then try again.');
  if (bytes.byteLength > 3_000_000) throw new AppError(413, 'Keep it under 25 seconds.');
  const text = (await transcribe(bytes, type, 'codemix')).transcript?.trim();
  if (!text && !new URL(request.url).searchParams.has('live')) throw new AppError(422, 'No words came through. Try again, a little closer to the microphone.');
  return { text: text || '' };
});
