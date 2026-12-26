// The red pen: hand-drawn loops around lines of the bill, with a pen that follows the ink.
const NS = 'http://www.w3.org/2000/svg';
const still = matchMedia('(prefers-reduced-motion: reduce)');
const PEN = `<svg viewBox="0 0 46 178" xmlns="${NS}"><path d="M23 178l-6-19h12z" fill="#cfd8d4"/><path d="M23 178l-2.4-7.6h4.8z" fill="#c4122f"/><path d="M15 34h16v112l-3 14H18l-3-14z" fill="#c4122f"/><path d="M15 34h5v126h-2l-3-14z" fill="#fff" opacity=".28"/><path d="M27 34h4v112l-3 14h-1z" fill="#10251f" opacity=".28"/><path d="M13 0h20v46H13z" fill="#10251f"/><path d="M33 8h5v44h-5z" fill="#dfe6e3"/><path d="M15 128h16v5H15z" fill="#fff" opacity=".7"/></svg>`;

const el = (name, attrs = {}) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** A quick stroke through something, a little uneven. */
export const line = (x, y, w, lean = 3) => `M${x},${y + lean}C${x + w * 0.3},${y - lean * 0.4} ${x + w * 0.62},${y + lean * 0.7} ${x + w},${y - lean}`;

/** One and a bit turns around a box, never quite the same twice. */
export function loop(x, y, w, h) {
  const cx = x + w / 2, cy = y + h / 2, a = w / 2 + 9, b = h / 2 + 6;
  const start = -2.2 + Math.random() * 0.35, turns = 6.283 + 0.75, n = 30, tilt = (Math.random() - 0.5) * 0.03;
  const w1 = Math.random() * 6, pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, ang = start + turns * t;
    const swell = 1 + 0.035 * Math.sin(ang * 2 + w1) + 0.05 * (t - 0.5);
    // A squarer shape than an ellipse, so long lines fit inside.
    const c = Math.cos(ang), s = Math.sin(ang);
    const px = Math.sign(c) * Math.abs(c) ** 0.72 * a * swell, py = Math.sign(s) * Math.abs(s) ** 0.86 * b * swell;
    pts.push([cx + px - py * tilt, cy + py + px * tilt]);
  }
  let d = `M${pts[0].map((v) => v.toFixed(1))}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += `C${[p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, ...p2].map((v) => v.toFixed(1))}`;
  }
  return d;
}

let run = 0;

/** Circles each target on the paper in turn. onMark(i) fires as each loop closes. */
export async function mark(paper, targets, onMark = () => {}) {
  const mine = ++run;
  clear(paper);
  if (!targets.length) return;
  const svg = el('svg', { class: 'marks', 'aria-hidden': 'true' });
  const pen = document.createElement('div');
  pen.className = 'pen';
  pen.innerHTML = PEN;
  pen.style.opacity = 0; // hidden until the first stroke has somewhere to start
  paper.append(svg, pen);

  const width = paper.offsetWidth;
  const tasks = targets.map((line, i) => {
    const path = el('path', { d: loop(line.offsetLeft, line.offsetTop, line.offsetWidth, line.offsetHeight) });
    const same = targets.slice(0, i).filter((t) => t === line).length;
    const no = el('text', { class: 'no', x: width + 2 - same * 22, y: line.offsetTop + line.offsetHeight / 2 + 9 });
    no.textContent = i + 1;
    no.style.opacity = 0;
    svg.append(path, no);
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    path.style.strokeDashoffset = len;
    return { path, no, len };
  });

  const put = (x, y, r, o = 1) => { pen.style.transform = `translate(${x}px,${y}px) rotate(${r}deg)`; pen.style.opacity = o; };
  const play = (ms, fn) => new Promise((resolve) => {
    if (still.matches) { fn(1); return resolve(); }
    const t0 = performance.now();
    const f = (now) => {
      if (mine !== run) return resolve();
      const t = Math.min(1, Math.max(0, now - t0) / ms);
      fn(t);
      t < 1 ? requestAnimationFrame(f) : resolve();
    };
    requestAnimationFrame(f);
  });

  let at = [width + 160, -60];
  for (const [i, { path, no, len }] of tasks.entries()) {
    const from = at, to = path.getPointAtLength(0);
    await play(i ? 170 : 320, (t) => { const e = ease(t); put(from[0] + (to.x - from[0]) * e, from[1] + (to.y - from[1]) * e - Math.sin(t * 3.14) * 26, 34, 1); });
    await play(Math.max(300, len * 0.55), (t) => {
      const e = ease(t), p = path.getPointAtLength(len * e);
      path.style.strokeDashoffset = len * (1 - e);
      put(p.x, p.y, 34 + (p.x / width - 0.5) * 16);
    });
    if (mine !== run) return;
    const nx = Number(no.getAttribute('x')) + 7, ny = Number(no.getAttribute('y'));
    await play(110, (t) => put(nx + Math.sin(t * 9) * 4, ny - 20 + t * 20, 40));
    no.style.opacity = 1;
    at = [nx, ny];
    onMark(i);
  }
  const rest = [width * 0.5, paper.offsetHeight + 92];
  const narrow = innerWidth <= 900; // no room to lie down beside the bill on a phone
  await play(480, (t) => { const e = ease(t); put(at[0] + (rest[0] - at[0]) * e, at[1] + (rest[1] - at[1]) * e, 40 + 46 * e, narrow ? 1 - e : 1); });
}

export function clear(paper) {
  paper.querySelectorAll('.marks,.pen').forEach((n) => n.remove());
}
export function stop() { run++; }
