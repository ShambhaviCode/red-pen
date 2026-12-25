// Stage directions for an expressive voice: a feeling before a sentence, or a sound inside it.
const FEELINGS = ['happy', 'confused', 'angry', 'whisper'];
const SOUNDS = ['LAUGH', 'SIGH'];
export const MOODS = { friendly: 'happy', puzzled: 'confused', firm: 'angry' };

/** Keeps the directions above and drops anything else that looks like markup. */
export const tidy = (text) => text
  .replace(/^\s*["“]?(?:to speak|(?:red )?pen|spoken|script|reply|answer)\s*:\s*/i, '')
  .replace(/<(\/?)([a-z]+)>/gi, (_, slash, name) => (FEELINGS.includes(name.toLowerCase()) ? `<${slash}${name.toLowerCase()}>` : ''))
  .replace(/\[(\w+)\]/g, (_, name) => (SOUNDS.includes(name.toUpperCase()) ? `[${name.toUpperCase()}]` : ''))
  .replace(/[*_#`]|<(?!\/?(?:happy|confused|angry|whisper)>)[^>]*>/g, '').replace(/ {2,}/g, ' ').trim();

/** The words alone, for the screen and for voices that can't act. */
export const plain = (text) => text.replace(/<\/?[a-z]+>|\[[A-Z]+\]/g, '').replace(/\s+([,.!?।])/g, '$1').replace(/\s+/g, ' ').trim();

/** Requests are limited to 500 characters, so long text goes in parts that repeat the feeling. */
export function pieces(text, max = 470) {
  if (text.length <= max) return [text];
  const feeling = text.match(/^<[a-z]+>/)?.[0] || '', out = [''];
  for (const s of text.match(/[^.!?।]+[.!?।]*\s*/g) || [text]) {
    if (out.at(-1) && out.at(-1).length + s.length > max) out.push(feeling);
    out[out.length - 1] += s.slice(0, max - feeling.length);
  }
  return out.map((p) => p.trim()).filter((p) => plain(p)).slice(0, 4);
}
