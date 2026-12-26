import { env } from './kit.js';
// Records one short question. Sarvam's REST speech endpoint takes clips under 30 seconds.
export const MAX_SECONDS = 25;

export async function record({ onLevel, onLimit, seconds = MAX_SECONDS }) {
  document.dispatchEvent(new Event('redpen:voice'));
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const parts = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const ctx = new AudioContext(), meter = ctx.createAnalyser(), wave = new Float32Array(512);
  meter.fftSize = 512;
  ctx.createMediaStreamSource(stream).connect(meter);
  let peak = 0;
  const watch = setInterval(() => {
    meter.getFloatTimeDomainData(wave);
    const rms = Math.sqrt(wave.reduce((a, v) => a + v * v, 0) / wave.length);
    peak = Math.max(peak, rms);
    onLevel(Math.min(1, rms * 7));
  }, 60);
  const cap = setTimeout(onLimit, seconds * 1000);
  rec.start();
  return () => new Promise((resolve, reject) => {
    clearInterval(watch);
    clearTimeout(cap);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      ctx.close();
      onLevel(0);
      peak < 0.003 ? reject(new Error('The microphone picked up silence. Check it isn’t muted, then try again.')) : resolve(new Blob(parts, { type: (rec.mimeType || 'audio/webm').split(';')[0] }));
    };
    rec.stop();
  });
}

/** Any recording to 24 kHz mono WAV, at most 14.5 seconds, which is what voice cloning accepts. */
export async function toWav(blob) {
  const ctx = new AudioContext(), rate = 24000;
  const heard = await ctx.decodeAudioData(await blob.arrayBuffer());
  ctx.close();
  const length = Math.min(Math.ceil(heard.duration * rate), 14.5 * rate), off = new OfflineAudioContext(1, length, rate), src = off.createBufferSource();
  src.buffer = heard;
  src.connect(off.destination);
  src.start();
  const wave = (await off.startRendering()).getChannelData(0), out = new DataView(new ArrayBuffer(44 + wave.length * 2));
  const word = (at, s) => [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)));
  word(0, 'RIFF'); out.setUint32(4, 36 + wave.length * 2, true); word(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); word(36, 'data'); out.setUint32(40, wave.length * 2, true);
  wave.forEach((v, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true));
  return new Blob([out], { type: 'audio/wav' });
}

export const micProblem = (err) =>
  err.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it in the address bar, or type your question.'
  : err.name === 'NotFoundError' ? 'No microphone found. Type your question instead.'
  : err.name === 'NotReadableError' ? 'Another app is using the microphone. Close it, then try again.'
  : err instanceof DOMException ? 'The microphone didn’t open. Reload the page, or type instead.'
  : err.message;

// ---- Playback: Sarvam's voices. Only the demo, which has no key, uses the device's own ----
// One player for every clip: once a tap has unlocked it, a phone lets it speak again later.
const player = new Audio();
let audio = null;
let finish = null;
let run = 0;
/** How far the clip that is playing has got, from 0 to 1, or null when it is quiet. */
export const heardSoFar = () => (audio && player.duration ? Math.min(1, player.currentTime / player.duration) : null);
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
export function unlock() { if (audio) return; player.src = SILENCE; player.play().catch(() => {}); }
export function hush() {
  run++;
  quiet();
}
function quiet() {
  if (audio) { player.onended = player.onerror = null; player.pause(); }
  audio = null;
  globalThis.speechSynthesis?.cancel();
  finish?.();
  finish = null;
}
/** Plays one clip, or several that may still be on their way. Resolves false when there is no voice for the language. */
export async function say(text, lang, clips) {
  hush();
  const mine = run;
  if (document.body.classList.contains('listening')) return true; // never talks over you
  document.dispatchEvent(new Event('redpen:voice'));
  let spoke = false;
  for (const clip of [clips].flat()) {
    const mp3 = await clip;
    if (mine !== run) return true;
    if (spoke && !mp3) break; // the start was heard, and the words are on screen
    spoke = await play(text, lang, mp3);
    if (mine !== run || !spoke) break;
  }
  return spoke;
}
function play(text, lang, mp3) {
  quiet();
  return new Promise((resolve) => {
    finish = () => resolve(true);
    if (mp3) {
      audio = player;
      player.src = `data:audio/mpeg;base64,${mp3}`;
      player.onended = player.onerror = quiet;
      player.play().catch((err) => { if (err.name !== 'AbortError') quiet(); });
      return;
    }
    if (env.live) { finish = null; return resolve(false); }
    const voices = globalThis.speechSynthesis?.getVoices() || [];
    if (!globalThis.speechSynthesis || (voices.length && !voices.some((v) => v.lang.toLowerCase().startsWith(lang)))) { finish = null; return resolve(false); }
    const line = new SpeechSynthesisUtterance(text);
    line.lang = lang;
    line.voice = voices.find((v) => v.lang.toLowerCase().startsWith(lang)) || null;
    line.onend = quiet;
    line.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') { finish = null; resolve(false); } };
    speechSynthesis.speak(line);
  });
}
