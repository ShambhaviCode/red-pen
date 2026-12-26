// A button you can talk to. What you said comes back as text, written down by Dictate or Saaras.
import { h, env, toast, MIC } from './kit.js';
import { listen, listening } from './listen.js';

/** Keeps the button pressed while the microphone is open, and gives back the words or null. */
export async function hearFrom(button, options) {
  if (!env.live) { toast('Speaking needs the live app with a Sarvam key. Type it instead.'); return null; }
  if (listening()) return listen();
  button.setAttribute('aria-pressed', 'true');
  try { return await listen(options); } finally { button.setAttribute('aria-pressed', 'false'); }
}

export function micButton(label, onText) {
  const mic = h('button', { class: 'mic', type: 'button', 'aria-label': label, 'aria-pressed': 'false', html: MIC });
  mic.onclick = async () => { const said = await hearFrom(mic, { dictate: true, pause: 1900 }); if (said) onText(said); };
  return mic;
}
