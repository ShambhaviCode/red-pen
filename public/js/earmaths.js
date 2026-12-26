// The sums behind the microphone, kept apart from the browser so they can be tested.
export const RATE = 16000; // what Saaras listens at

/** Brings any microphone rate down to 16 kHz, piece by piece, without losing the join between pieces. */
export function thinner(from) {
  const ratio = from / RATE;
  let left = new Float32Array(0), at = 0;
  return (piece) => {
    const all = new Float32Array(left.length + piece.length), out = [];
    all.set(left);
    all.set(piece, left.length);
    while (at + ratio <= all.length) {
      const a = Math.floor(at), b = Math.max(a + 1, Math.floor(at + ratio));
      let sum = 0;
      for (let i = a; i < b; i++) sum += all[i];
      out.push(sum / (b - a));
      at += ratio;
    }
    const used = Math.min(all.length, Math.floor(at));
    left = all.slice(used);
    at -= used;
    return Float32Array.from(out);
  };
}

export const loudness = (wave) => Math.sqrt(wave.reduce((a, v) => a + v * v, 0) / (wave.length || 1));

/**
 * Tells speech from the room. The room is the quietest it has been lately, so a noisy one and a weak microphone both work.
 * Once somebody is talking a softer voice still counts, so the end of a sentence isn't cut off.
 */
export function judge() {
  let room = Infinity, recent = [];
  return (level) => {
    room = Math.max(1e-5, Math.min(level, room * 1.005));
    const mid = recent.some(Boolean), loud = level > Math.max(mid ? 0.0012 : 0.002, room * (mid ? 2.2 : 3));
    recent = [...recent, loud].slice(-6);
    return { loud, talking: recent.filter(Boolean).length >= 3 };
  };
}

/** Samples to a WAV file. A quiet voice is turned up first. */
export function wav(samples) {
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  const gain = peak > 0 ? Math.min(16, Math.max(1, 0.8 / peak)) : 1, size = samples.length * 2;
  const out = new DataView(new ArrayBuffer(44 + size)), word = (at, s) => [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)));
  word(0, 'RIFF'); out.setUint32(4, 36 + size, true); word(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, RATE, true); out.setUint32(28, RATE * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); word(36, 'data'); out.setUint32(40, size, true);
  for (let i = 0; i < samples.length; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i] * gain)) * 32767, true);
  return out.buffer;
}

/** A reply in two parts, so the voice can start on the first sentence while the rest is still being made. */
export function parts(text) {
  const feeling = text.match(/^<[a-z]+>/)?.[0] || '', body = text.slice(feeling.length);
  let cut = body.search(/[.!?।](?=\s+\S)/) + 1;
  if (cut <= 0 || cut > 120) { const soft = body.slice(30).search(/[,;:–—](?=\s)/); if (soft >= 0 && soft < 90) cut = 31 + soft; }
  if (cut < 4 || body.length - cut < 12) return [text];
  return [text.slice(0, feeling.length + cut), `${feeling}${body.slice(cut).trim()}`];
}
