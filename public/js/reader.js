// The background reader. It reads a bill aloud while you scroll, change screens or open another tab.
// Every voice is Sarvam's. Without a key, the demo uses the device's own voice so the controls can be tried.
import { $, env, api, toast } from './kit.js';

export const VOICED = ['en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'od'];
const SPEEDS = [1, 1.25, 1.5, 0.8];
const ICON = { play: 'M7 4l13 8-13 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', back: 'M19 5v14l-10-7zM5 5h3v14H5z', next: 'M5 5v14l10-7zM16 5h3v14h-3z', close: 'M5 7l2-2 5 5 5-5 2 2-5 5 5 5-2 2-5-5-5 5-2-2 5-5z' };
const icon = (n) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;

const audio = new Audio();
audio.preload = 'auto';
let list = [], title = '', at = 0, on = false, speed = 0, run = 0, follow = () => {};
const clips = new Map();

function clip(part) {
  const key = `${part.lang} ${part.text}`;
  if (!clips.has(key)) {
    if (clips.size > 80) { for (const c of clips.values()) c.then((u) => u && URL.revokeObjectURL(u), () => {}); clips.clear(); }
    clips.set(key, api('speak', { text: part.text, language: part.lang, role: part.role || 'pen' })
      .then(({ audio: mp3 }) => URL.createObjectURL(new Blob([Uint8Array.from(atob(mp3), (c) => c.charCodeAt(0))], { type: 'audio/mpeg' })))
      .catch((err) => { clips.delete(key); throw err; }));
  }
  return clips.get(key);
}

/** Fetches one part ahead of time. */
export const warm = (part) => (env.live ? clip(part).catch(() => {}) : null);

function paint() {
  const bar = $('reader');
  bar.hidden = !list.length;
  document.body.classList.toggle('reading', Boolean(list.length));
  if (!list.length) return;
  $('readerPlay').innerHTML = icon(on ? 'pause' : 'play');
  $('readerPlay').setAttribute('aria-label', on ? 'Pause' : 'Play');
  $('readerNow').textContent = list[at].text;
  $('readerNow').lang = list[at].lang;
  bar.style.setProperty('--w', (at + 1) / list.length);
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = on ? 'playing' : 'paused';
}

async function play(i) {
  const mine = ++run;
  if (i >= list.length) return stopReading();
  at = Math.max(0, i);
  on = true;
  audio.pause();
  globalThis.speechSynthesis?.cancel();
  paint();
  follow(list[at]);
  try {
    if (env.live) {
      const url = await clip(list[at]);
      if (mine !== run || !on) return;
      audio.src = url;
      audio.playbackRate = SPEEDS[speed];
      await audio.play();
      if (list[at + 1]) clip(list[at + 1]).catch(() => {});
    } else {
      const line = new SpeechSynthesisUtterance(list[at].text);
      line.lang = list[at].lang;
      line.rate = SPEEDS[speed];
      line.onend = () => { if (mine === run && on) play(at + 1); };
      speechSynthesis.speak(line);
    }
  } catch (err) {
    if (mine !== run || err.name === 'AbortError') return;
    pauseReading();
    toast(err.name === 'NotAllowedError' ? 'The browser blocked the sound. Press play.' : err.message, true);
  }
}
audio.onended = () => play(at + 1);

export function pauseReading() {
  if (!on) return;
  on = false;
  audio.pause();
  if (!env.live) { run++; globalThis.speechSynthesis?.cancel(); }
  paint();
}
const resume = () => { if (env.live && audio.src && audio.paused && audio.currentTime > 0 && !audio.ended) { on = true; audio.play().catch(() => {}); paint(); } else play(at); };
export function stopReading() {
  run++;
  on = false;
  audio.pause();
  audio.removeAttribute('src');
  globalThis.speechSynthesis?.cancel();
  list = [];
  follow(null);
  paint();
}

/** parts: [{ text, lang, ref }]. onLine hears which part is being read, so the bill can follow along. */
export function readAloud(name, parts, onLine) {
  stopReading();
  title = name;
  list = parts.filter((p) => p.text);
  follow = onLine;
  if ('mediaSession' in navigator && globalThis.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'Red Pen' });
  play(0);
}

export function setupReader() {
  $('readerPlay').onclick = () => (on ? pauseReading() : resume());
  for (const [id, name, go] of [['readerBack', 'back', () => play(at - 1)], ['readerNext', 'next', () => play(at + 1)], ['readerClose', 'close', stopReading]]) { $(id).innerHTML = icon(name); $(id).onclick = go; }
  $('readerSpeed').onclick = () => { speed = (speed + 1) % SPEEDS.length; $('readerSpeed').textContent = `${SPEEDS[speed]}×`; audio.playbackRate = SPEEDS[speed]; if (!env.live && on) play(at); };
  // Any other voice, or the microphone, gets the floor.
  document.addEventListener('redpen:voice', pauseReading);
  if ('mediaSession' in navigator) for (const [k, f] of [['play', resume], ['pause', pauseReading], ['previoustrack', () => play(at - 1)], ['nexttrack', () => play(at + 1)], ['stop', stopReading]]) try { navigator.mediaSession.setActionHandler(k, f); } catch { /* not offered here */ }
}
