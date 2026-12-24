// A PDF invoice to text (Document AI). The page then sends the text to api/read.
import { route } from '../lib/http.js';
import { parsePdf, AppError } from '../lib/sarvam.js';
import { INDIAN, code } from '../lib/languages.js';

export const POST = route(async (request) => {
  const bytes = await request.arrayBuffer(), lang = code(new URL(request.url).searchParams.get('language'));
  if (bytes.byteLength > 4_000_000) throw new AppError(413, 'That PDF is too large.');
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-') throw new AppError(400, 'That file is not a PDF.');
  const text = await parsePdf(bytes, INDIAN.has(lang) ? `${lang}-IN` : 'en-IN');
  if (text.length < 20) throw new AppError(422, 'No text found in that PDF.');
  return { text: text.slice(0, 9000) };
});
