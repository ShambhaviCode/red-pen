// A button you can talk to. What you said comes back as text, written down by Saaras.
import { h, env, toast, MIC } from './kit.js';
import { record, micProblem } from './voice.js';

export function micButton(label, onText) {
  let stop = null;
  const mic = h('button', { class: 'mic', type: 'button', 'aria-label': label, 'aria-pressed': 'false', html: MIC });
  const hush = async () => {
    const end = stop; stop = null;
    mic.setAttribute('aria-pressed', 'false');
    try {
      const clip = await end(), res = await fetch('api/dictate', { method: 'POST', headers: { 'Content-Type': clip.type }, body: clip }), data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'The server did not answer. Try again.');
      onText(data.text);
    } catch (err) { toast(micProblem(err), true); }
  };
  mic.onclick = async () => {
    if (stop) return hush();
    if (!env.live) return toast('Speaking needs the live app with a Sarvam key. Type it instead.');
    try { stop = await record({ onLevel: (v) => mic.style.setProperty('--loud', v), onLimit: hush }); mic.setAttribute('aria-pressed', 'true'); } catch (err) { toast(micProblem(err), true); }
  };
  return mic;
}
