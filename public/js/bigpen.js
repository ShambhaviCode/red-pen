// The big pen on the front page. It leans towards the cursor, rolls a little, and every click makes it
// jab down and draw a ring where you clicked. The pen is a set of photographs of a 3D model (src/pen3d.js),
// so all the browser does is move, turn and swap pictures.
const NS = 'http://www.w3.org/2000/svg', TURNS = 13, REST = 6;
const TIP = 0.07, LEAN = -45.4; // where the tip sits in a picture, and the angle the pen was photographed at

/** word is the circled word in the headline. On phones the pen rests beside it, as if it had just drawn the ring. */
export async function mountPen(shutter, box, inkLayer, word) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = box.querySelector('canvas'), shade = box.querySelector('img'), g = canvas.getContext('2d');
  const photos = new Array(TURNS).fill(null);
  const load = async (i) => { const img = new Image(); img.src = `pen/${i}.webp`; await img.decode(); photos[i] = img; };
  await load(REST);
  canvas.width = canvas.height = photos[REST].naturalWidth;

  let w = 0, h = 0, size = 600, phone = false, shown = -1, free = [0, 0]; // free: where the words end, on the first screen and further down
  const home = { x: 0, y: 0 }, anchor = { x: 0, y: 0 };
  const tip = { x: 0, y: 0, u: 0, v: 0 }, tail = { x: 0, y: 0, u: 0, v: 0 };
  const cursor = { x: 0, y: 0, seen: false }, roll = { p: 0, v: 0 }, lift = { p: 1, v: 0 };
  let job = null, held = null, clock = 0, last = 0, raf = 0, awake = false;
  const zoom = { p: 1, v: 0 }, holders = new Map();
  // On a wide screen the pen stays in view while the page scrolls. On a phone it stays with the headline.
  const down = () => (phone && !held ? 0 : shutter.scrollTop);

  /** Is any other word of the headline on the same line, where the pen would lie? */
  const crowded = (ring) => {
    const range = document.createRange();
    range.selectNodeContents(shutter.querySelector('h1'));
    return [...range.getClientRects()].some((r) => r.width > 8 && r.left > ring.right - 12 && Math.abs(r.top + r.height / 2 - ring.top - ring.height / 2) < ring.height * 0.5);
  };

  /** How far right the words reach. The pen keeps to the right of that. */
  function wordsEnd(el, left) {
    const range = document.createRange();
    range.selectNodeContents(el);
    return Math.max(0, ...[...range.getClientRects()].filter((r) => r.width > 1).map((r) => r.right - left));
  }

  function measure() {
    w = shutter.clientWidth;
    h = shutter.clientHeight;
    if (!w || !h) return;
    phone = w < 900;
    const ring = phone && word()?.getBoundingClientRect(), top = shutter.getBoundingClientRect().top - shutter.scrollTop, beside = ring && w - ring.right > 84 && !crowded(ring);
    box.style.visibility = phone && !beside && !held ? 'hidden' : ''; // on a phone it only shows where it covers no words
    size = phone ? (beside ? 350 : Math.min(h * 0.5, w)) : Math.min(h * 1.08, w * 0.54);
    const left = shutter.getBoundingClientRect().left;
    free = phone ? [0, 0] : [wordsEnd(shutter.querySelector('.hero'), left) + 22, shutter.querySelector('.how').getBoundingClientRect().right - left + 26];
    const put = (at, x, y) => { at.x = x; at.y = y; };
    if (beside) { put(home, ring.right + 14, ring.bottom - top - ring.height * 0.3); put(anchor, ring.right + 300, ring.bottom - top - ring.height * 1.6); }
    else if (phone) { put(home, w * 0.42, h * 0.95); put(anchor, w * 1.12, h * 0.6); }
    else { put(home, w * 0.63, h * 0.78); put(anchor, w * 0.9, h * 0.04); }
    canvas.style.width = canvas.style.height = shade.style.width = shade.style.height = `${size}px`;
    if (!tip.x) { Object.assign(tip, still ? home : { x: home.x + 60, y: home.y - 260 }); Object.assign(tail, still ? anchor : { x: anchor.x + 160, y: anchor.y - 260 }); }
  }

  const spring = (s, x, y, k, d, dt) => {
    const f = Math.exp(-d * dt);
    s.u = (s.u + (x - s.x) * k * dt) * f;
    s.v = (s.v + (y - s.y) * k * dt) * f;
    s.x += s.u * dt;
    s.y += s.v * dt;
  };
  const spring1 = (s, to, k, d, dt) => { s.v = (s.v + (to - s.p) * k * dt) * Math.exp(-d * dt); s.p += s.v * dt; };

  function ring(x, y) {
    const r = phone ? 40 : 58, a0 = -2 + Math.random() * 0.5, squash = 0.68 + Math.random() * 0.12, lean = -0.18 + Math.random() * 0.16;
    const pts = Array.from({ length: 27 }, (_, i) => {
      const t = i / 26, a = a0 + t * 7.05, q = r * (1 + 0.07 * Math.sin(a * 2 + x) + 0.13 * (t - 0.5));
      const u = Math.cos(a) * q, v = Math.sin(a) * q * squash;
      return [x + u * Math.cos(lean) - v * Math.sin(lean), y + u * Math.sin(lean) + v * Math.cos(lean)];
    });
    let d = `M${pts[0]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const [p0, p1, p2, p3] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
      d += `C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2}`;
    }
    const group = document.createElementNS(NS, 'g'), path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    group.append(path);
    inkLayer.append(group);
    while (inkLayer.children.length > 9) inkLayer.firstChild.remove();
    const total = path.getTotalLength();
    path.style.strokeDasharray = total;
    path.style.strokeDashoffset = still ? 0 : total;
    setTimeout(() => { group.classList.add('dry'); setTimeout(() => group.remove(), 1300); }, 5200);
    return { path, total };
  }

  function click(x, y) {
    if (held) return;
    if (job) job.path.style.strokeDashoffset = 0;
    const r = ring(x, y + shutter.scrollTop);
    job = still ? null : { ...r, t: 0, go: 0.13, draw: 0.46 };
    wake();
  }

  function step(dt) {
    clock += dt;
    const sway = still ? 0 : 1, dx = cursor.seen ? cursor.x - home.x : 0, dy = cursor.seen ? cursor.y - home.y : 0, reach = phone ? 0.3 : 0.44;
    const s = phone ? 0 : Math.min(1, down() / 160), edge = free[0] + (free[1] - free[0]) * s, shift = phone ? 0 : Math.max(0, edge - home.x);
    let x = Math.max(edge, home.x + shift + dx * (dx < 0 && !phone ? 0.28 : reach) + Math.sin(clock * 0.9) * 6 * sway), y = home.y + dy * reach + Math.sin(clock * 1.3) * 7 * sway, k = 95, d = 9, up = 1;
    if (job) {
      job.t += dt;
      const p = Math.min(1, Math.max(0, (job.t - job.go) / job.draw)), e = p * p * (3 - 2 * p), at = job.path.getPointAtLength(job.total * e);
      job.path.style.strokeDashoffset = job.total * (1 - e);
      x = at.x; y = at.y - down(); k = 1500; d = 46; up = 0;
      if (p >= 1) job = null;
    }
    let ax = anchor.x + shift + dx * 0.16, ay = anchor.y + dy * 0.1 + Math.sin(clock * 0.8 + 1) * 7 * sway;
    if (held) { // somebody else is guiding it, so it follows closely and leans the way a hand would
      x = held.x + (held.ink ? 0 : Math.sin(clock * 0.9) * 3 * sway); y = held.y + (held.ink ? 0 : Math.sin(clock * 1.3) * 4 * sway);
      [k, d, up] = held.ink ? [1500, 46, 0] : [150, 17, 1];
      ax = x + held.size * 0.62 + Math.sin(clock * 0.8) * 5 * sway; ay = y - held.size * 0.78;
    }
    spring(tip, x, y, k, d, dt);
    spring(tail, ax, ay, held ? 130 : 60, held ? 17 : 8.5, dt);
    spring1(zoom, held ? held.size / size : 1, 70, 13, dt);
    spring1(roll, (cursor.seen && !held ? (cursor.x / w - 0.5) * 7 : 0) + Math.max(-3, Math.min(3, tip.u * 0.005)), 60, 9, dt);
    spring1(lift, up, 160, 16, dt);
  }

  function paint() {
    const f = Math.max(0, Math.min(TURNS - 1, REST + roll.p)), i = Math.floor(f);
    if (Math.abs(f - shown) > 0.03) {
      // Between two photographs, one fades into the next.
      const a = photos[i] || photos[REST], b = photos[i + 1];
      g.globalAlpha = 1;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(a, 0, 0);
      if (b && a === photos[i] && f > i) { g.globalAlpha = f - i; g.drawImage(b, 0, 0); }
      shown = f;
    }
    const angle = (Math.atan2(tail.y - tip.y, tail.x - tip.x) * 180) / Math.PI - LEAN, x = tip.x - TIP * size, y = tip.y - (1 - TIP) * size;
    canvas.style.transform = `translate3d(${x}px,${y}px,0) rotate(${angle}deg) scale(${zoom.p})`;
    shade.style.transform = `translate3d(${x + lift.p * 5}px,${y + lift.p * 9}px,0) rotate(${angle + 5 + lift.p * 7}deg) scale(${zoom.p})`;
  }

  function frame(t) {
    raf = awake && !still ? requestAnimationFrame(frame) : 0;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016), n = Math.max(1, Math.ceil(dt / 0.008));
    last = t;
    for (let i = 0; i < n; i++) step(dt / n);
    paint();
  }
  function wake() {
    if (still) { for (let i = 0; i < 400; i++) step(0.008); return paint(); }
    if (awake && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  const point = (e) => { const b = shutter.getBoundingClientRect(); cursor.x = e.clientX - b.left; cursor.y = e.clientY - b.top; cursor.seen = true; };
  shutter.addEventListener('pointermove', (e) => { point(e); if (!still) wake(); }, { passive: true });
  shutter.addEventListener('pointerdown', (e) => { point(e); click(cursor.x, cursor.y); });
  document.addEventListener('pointerleave', () => { cursor.seen = false; });
  shutter.addEventListener('scroll', () => { box.style.transform = `translateY(${down()}px)`; if (still) wake(); }, { passive: true });
  const look = new ResizeObserver(() => { measure(); wake(); });
  look.observe(shutter);
  look.observe(shutter.querySelector('h1'));
  measure();
  box.classList.add('on');
  // The other turns arrive while nothing else is going on.
  (async () => { for (let d = 1; d <= REST; d++) for (const i of [REST - d, REST + d]) await load(i).catch(() => {}); })();
  return {
    awake(on) {
      awake = on;
      if (on) { cursor.seen = false; wake(); }
    },
    /** Gives the pen a place to be: { x, y, ink, size }, or null to let go. Each part of the page has its own say, and the last one wins. */
    hold(to, who) {
      to ? holders.set(who, to) : holders.delete(who);
      const next = [...holders.values()].at(-1) || null, flip = Boolean(next) !== Boolean(held);
      if (flip && phone) { const by = shutter.scrollTop * (next ? -1 : 1); tip.y += by; tail.y += by; } // the pen changes from the page to the window, or back
      held = next;
      if (flip) { box.classList.toggle('held', Boolean(held)); measure(); box.style.transform = `translateY(${down()}px)`; }
      if (flip || still) wake();
    },
  };
}
