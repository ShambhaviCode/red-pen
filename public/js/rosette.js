// The engraving on the front page: the line work of a banknote, drawn once into two layers.
// The layers turn slowly against each other, so the pattern keeps changing while the browser only moves two pictures.
const OUTER = [{ from: 0.7, to: 0.995, waves: 28, lines: 18 }, { from: 0.3, to: 0.52, waves: 14, lines: 16 }];
const INNER = [{ from: 0.46, to: 0.76, waves: 18, lines: 20 }, { from: 0.05, to: 0.34, waves: 9, lines: 18 }];

function engrave(size, bands, color, width) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d'), R = size / 2, TAU = Math.PI * 2;
  g.translate(R, R);
  g.strokeStyle = color;
  g.lineWidth = width;
  for (const { from, to, waves, lines } of bands) {
    const mid = ((from + to) / 2) * R, swing = ((to - from) / 2) * R, steps = waves * 26;
    for (let l = 0; l < lines; l++) {
      const shift = (l / lines) * TAU, lean = Math.cos(shift / 2);
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * TAU, r = mid + swing * lean * Math.sin(waves * a + shift);
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.stroke();
    }
  }
  return c;
}

/** The two layers on their own, for the picture people send. */
export const engraving = (size) => [OUTER, INNER].map((bands) => engrave(size, bands, 'rgba(178,224,204,.34)', size / 1150));

/** Fills el with the engraving. turn() gives it a push, for when somebody taps the name. */
export function rosette(el) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const size = Math.min(1700, Math.round(el.offsetWidth * Math.min(devicePixelRatio || 1, 1.5))), line = size / 1150;
  el.append(engrave(size, OUTER, 'rgba(178,224,204,.34)', line));
  // The second layer waits for a quiet moment, so the page can be used at once.
  (globalThis.requestIdleCallback || setTimeout)(() => el.append(engrave(size, INNER, 'rgba(178,224,204,.4)', line)));
  let angle = 0, lean = 0;
  const show = () => { el.style.transform = `rotate(${angle + lean}deg)`; };
  if (matchMedia('(hover: hover)').matches && !still.matches) addEventListener('pointermove', (e) => {
    const next = Math.round((e.clientX / innerWidth - 0.5) * 28);
    if (next !== lean && document.body.dataset.view === 'home') { lean = next; show(); }
  }, { passive: true });
  return { turn() { angle += 40; show(); } };
}
