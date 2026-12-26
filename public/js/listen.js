// One way to talk to the page, used by every microphone button. Your words appear while you say them, written down
// by Saaras, and it carries on by itself when you stop talking.
import { h, env, store, toast } from './kit.js';
import { hush, micProblem } from './voice.js';
import { RATE, thinner, loudness, judge, wav } from './earmaths.js';

const LONGEST = 28; // seconds, because Sarvam's REST speech endpoints take clips under 30
const NOTHING = 'I didn’t hear anything. Check the microphone, then try again.';
let open = null, shut = null;

/** Audio in, words out. dictate tidies the sentence and writes numbers as digits. */
async function write(samples, { dictate = false, live = false } = {}) {
  let res;
  const query = new URLSearchParams({ lang: env.lang, ...(live && { live: 1 }) }); // the site's language is a hint. On an English page any language is welcome
  try { res = await fetch(`api/${dictate ? 'dictate' : 'hear'}?${query}`, { method: 'POST', headers: { 'Content-Type': 'audio/wav' }, body: wav(samples) }); } catch { throw new Error('No connection. Check your internet, then try again.'); }
  const data = await res.json().catch(() => ({}));
  env.work(dictate ? 'dictate' : 'saaras', res.headers.get('X-Work'));
  if (res.ok) return data.text.trim();
  if (res.status === 422) return ''; // no words in it
  throw new Error(data.error || 'The server did not answer. Try again.');
}

/** What you see while it listens: a red light, your voice as a moving line, and your words. */
function panel(finish, cancel) {
  const title = h('b', {}, 'Opening the microphone'), clock = h('span', { class: 'ear-clock', 'data-raw': true }), canvas = h('canvas', { 'aria-hidden': 'true' });
  const words = h('p', { class: 'ear-words', 'data-raw': true, 'aria-live': 'polite' }), hint = h('p', { class: 'ear-hint' }), pick = h('label', { class: 'ear-pick', hidden: true });
  const done = h('button', { class: 'plate', type: 'button', onclick: finish }, 'Done');
  const box = h('section', { class: 'ear', 'aria-label': 'Microphone' },
    h('div', { class: 'ear-top' }, h('i', { 'aria-hidden': 'true' }), title, clock), canvas, words, hint, pick,
    h('div', { class: 'row-buttons' }, done, h('button', { class: 'quiet', type: 'button', onclick: cancel }, 'Cancel')));
  const bars = [], ink = getComputedStyle(document.documentElement), red = ink.getPropertyValue('--pen'), grey = ink.getPropertyValue('--line');
  const draw = () => { // newest on the right
    const w = canvas.clientWidth, tall = canvas.clientHeight, dots = devicePixelRatio || 1, g = canvas.getContext('2d'), n = Math.floor(w / 6);
    if (canvas.width !== Math.round(w * dots)) { canvas.width = Math.round(w * dots); canvas.height = Math.round(tall * dots); }
    g.setTransform(dots, 0, 0, dots, 0, 0);
    g.clearRect(0, 0, w, tall);
    for (let i = 0; i < n; i++) {
      const bar = bars[bars.length - n + i], high = bar ? Math.max(3, bar.level * tall) : 3;
      g.fillStyle = bar?.loud ? red : grey;
      g.fillRect(i * 6, (tall - high) / 2, 3.4, high);
    }
  };
  const add = (level, loud) => { bars.push({ level: Math.min(1, Math.sqrt(level * 7)), loud }); if (bars.length > 300) bars.shift(); draw(); };
  return { box, title, clock, words, hint, pick, done, add };
}

/** Resolves with what was said, or null when it was closed. Calling it again while it is open means "I'm done". */
export async function listen({ dictate = false, pause = 1200 } = {}) {
  if (open) { open(); return null; }
  hush();
  for (const quiet of ['redpen:voice', 'redpen:listen']) document.dispatchEvent(new Event(quiet));
  // Made inside the tap itself, because a browser may keep one that is made later silent.
  const ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
  const home = [...document.querySelectorAll('dialog[open]')].at(-1), before = document.activeElement;
  let settle, stream = null, source = null, ear = null, thin = null, over = false;
  const said = new Promise((r) => { settle = r; });

  // ---- What has been heard ----
  const heard = [];
  let hears = judge(), count = 0, from = -1, lastLoud = 0, most = 0, dead = 0;
  let asking = false, askedAt = 0, early = null, finishing = false;
  const clip = () => { // starts just before the first word
    const start = Math.floor(Math.max(0, from - RATE * 0.35)), out = new Float32Array(count - start);
    let at = 0;
    for (const p of heard) { if (at + p.length > start) out.set(at < start ? p.subarray(start - at) : p, Math.max(0, at - start)); at += p.length; }
    return out;
  };

  const stop = (text, problem) => {
    if (over) return;
    over = true;
    open = shut = null;
    stream?.getTracks().forEach((t) => t.stop());
    ctx.close().catch(() => {});
    document.body.classList.remove('listening');
    ui.box.remove();
    home?.removeEventListener('close', cancel);
    removeEventListener('keydown', keys, true);
    if (before?.isConnected) before.focus({ preventScroll: true });
    if (problem) toast(micProblem(problem), true);
    settle(text || null);
  };
  const cancel = () => stop(null);
  const keys = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); } };

  /** Writes down everything so far. If there were no words in it, only a noise set it off, so it keeps listening. */
  const finish = async (ready = null, asked = true) => {
    if (finishing || over) return;
    if (from < 0 && most < 3e-4) return stop(null, new Error(NOTHING));
    from = Math.max(from, 0);
    finishing = true;
    ui.box.classList.add('writing');
    ui.title.textContent = 'Writing it down';
    let text = '', problem = null;
    try { text = await (ready || write(clip(), { dictate })); } catch (err) { problem = err; }
    if (over) return;
    text ||= ui.words.textContent; // the words already on screen are never lost
    if (text) return stop(text);
    if (problem || asked) return stop(null, problem || new Error('No words came through. Try again, a little closer to the microphone.'));
    finishing = false; from = -1; early = null; heard.length = 0; count = lastLoud = askedAt = 0;
    ui.box.classList.remove('writing');
    ui.title.textContent = 'Listening';
  };

  /** The words so far, while you are still talking. One question at a time, so they never arrive out of order. */
  const peek = async () => {
    asking = true;
    askedAt = count;
    const upTo = count;
    try {
      const text = await write(clip(), { live: true });
      if (!over && !finishing && text) {
        // A voice too soft for the meter still counts, as long as new words keep coming.
        if (from < 0) from = 0;
        if (text.length > ui.words.textContent.length) lastLoud = Math.max(lastLoud, upTo);
        ui.words.textContent = text;
        ui.words.scrollTop = 1e6;
        ui.hint.textContent = '';
        ui.pick.hidden = true;
      }
    } catch { /* the last pass writes it all down again */ }
    asking = false;
  };

  const piece = (wave) => {
    if (over || !thin) return;
    const level = loudness(wave), { loud, talking } = hears(level), small = thin(wave);
    ui.add(level, loud);
    if (finishing) return;
    heard.push(small);
    count += small.length;
    most = Math.max(most, level);
    const seconds = count / RATE;
    ui.clock.textContent = `0:${String(Math.floor(seconds)).padStart(2, '0')}`;
    if (loud) { lastLoud = count; early = null; }
    if (talking && from < 0) { from = count - small.length * 6; ui.hint.textContent = ''; ui.pick.hidden = true; }
    if (from < 0) {
      dead = level < 1e-6 ? dead + 1 : 0;
      if (seconds > 3) { ui.hint.textContent = dead > 45 ? 'This microphone is on mute. Switch it on, then speak.' : 'I can’t hear you yet. Speak up, or move closer to the microphone.'; ui.pick.hidden = !ui.pick.children.length; }
      if (seconds > 2 && most > 3e-4 && !asking && count - askedAt > RATE * 2) peek();
      if (seconds > 22) stop(null, new Error(NOTHING));
      return;
    }
    const quiet = ((count - lastLoud) / RATE) * 1000;
    if (seconds > LONGEST - 5) ui.hint.textContent = 'Almost out of time. Finish this sentence.';
    // The last pass starts as soon as you fall quiet, so it is usually ready when the pause is long enough.
    if (quiet > Math.min(500, pause / 2) && !early) { early = write(clip(), { dictate }); early.catch(() => {}); }
    if (quiet > pause || seconds >= LONGEST) return finish(early, false);
    if (!asking && !early && count - askedAt > RATE * Math.max(0.5, seconds / 10)) peek();
  };

  // ---- The microphone ----
  const connect = async (id) => {
    const audio = { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true };
    const ask = (more) => navigator.mediaDevices.getUserMedia({ audio: { ...audio, ...more } });
    const next = await (id ? ask({ deviceId: { exact: id } }).catch(() => ask()) : ask());
    if (over) return next.getTracks().forEach((t) => t.stop());
    source?.disconnect();
    stream?.getTracks().forEach((t) => t.stop());
    stream = next;
    source = ctx.createMediaStreamSource(stream);
    source.connect(ear);
    hears = judge();
    dead = 0;
  };
  /** With more than one microphone, the wrong one is the usual reason for silence. */
  const offer = async () => {
    const mics = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput' && d.label && !['default', 'communications'].includes(d.deviceId));
    if (mics.length < 2 || over) return;
    const on = stream.getAudioTracks()[0], used = mics.find((m) => m.deviceId === on.getSettings().deviceId) || mics.find((m) => on.label.includes(m.label));
    ui.pick.replaceChildren(h('span', {}, 'Microphone'), h('select', { onchange: (e) => { store.set('redpen.mic', e.target.value); connect(e.target.value).catch((err) => stop(null, err)); } },
      ...mics.map((m) => h('option', { value: m.deviceId, selected: m === used }, m.label.replace(/ \([\da-f]{4}:[\da-f]{4}\)$/, '')))));
  };

  const ui = panel(() => finish(early), cancel);
  open = () => finish(early);
  shut = cancel;
  document.body.classList.add('listening');
  if (home) { // over the window you are in, not across its edge
    ui.box.style.setProperty('--at', `${home.offsetLeft + home.offsetWidth / 2}px`); // it may still be sliding in
    ui.box.style.setProperty('--wide', `${home.offsetWidth}px`);
  }
  (home || document.body).append(ui.box);
  home?.addEventListener('close', cancel);
  addEventListener('keydown', keys, true);
  ui.done.focus({ preventScroll: true });
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser can’t use the microphone. Open the page in Chrome or Safari.');
    const mute = ctx.createGain(); // the graph has to end somewhere, but you shouldn't hear yourself
    mute.gain.value = 0;
    const heed = ctx.audioWorklet?.addModule(new URL('./ear.js', import.meta.url)).then(() => true, () => false);
    if (await heed) { ear = new AudioWorkletNode(ctx, 'ear'); ear.port.onmessage = (e) => piece(e.data); } else {
      ear = ctx.createScriptProcessor(2048, 1, 1); // an older browser
      ear.onaudioprocess = (e) => piece(e.inputBuffer.getChannelData(0).slice());
    }
    ear.connect(mute).connect(ctx.destination);
    await connect(store.get('redpen.mic'));
    if (over) return said;
    await ctx.resume();
    thin = thinner(ctx.sampleRate);
    ui.box.classList.add('on');
    ui.title.textContent = 'Listening';
    ui.hint.textContent = 'Speak now. It stops when you do.';
    offer().catch(() => {});
  } catch (err) { stop(null, err); }
  return said;
}
export const listening = () => Boolean(open);
/** For when the page moves on. */
export const stopListening = () => shut?.();
