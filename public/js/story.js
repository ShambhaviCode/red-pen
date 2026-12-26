// The story on the front page. One flight booking, and a red pen that goes through it as you scroll.
// Scrolling is the clock: every stroke, tear and sum has a place on it, so it runs backwards as well.
import { $, h, env, api, money, still, toast } from './kit.js';
import { check, toAsk, taxOnTop } from './check.js';
import { SAMPLES } from './samples.js';
import { loop, line as slash } from './pen.js';
import { roll } from './paper.js';
import { say, hush, unlock, heardSoFar } from './voice.js';
import { VOICED } from './reader.js';

const NS = 'http://www.w3.org/2000/svg';
const ease = (t) => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), part = (q, a, b) => clamp((q - a) / (b - a));
const KITE = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M27 3 36 15 20 26 15 11z" fill="#0f7c86"/><path d="M27 3 20 26 15 11z" fill="#0a5b63"/><path d="M20 26c-5 1-4 5-8 5s-4 5-9 5" fill="none" stroke="#0a5b63" stroke-width="2" stroke-linecap="round"/></svg>';
const PLANE = '<svg viewBox="0 0 120 24" preserveAspectRatio="none" aria-hidden="true"><path d="M2 20Q60-8 118 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/></svg><i>✈</i>';

export function story(root, { open, add }) {
  const shutter = $('shutter'), { bill } = SAMPLES.flight, { flags } = check(bill), n = (v) => money(v, bill.currency), bare = (v) => n(v).replace(/^\D+/, '');
  const [bags, seats, fee, cover] = flags, tax = taxOnTop(flags), off = toAsk(flags) + tax, due = bill.total - off, gst = bill.charges.find((c) => c.name === 'GST');

  // ---- The words ----
  const beats = [
    ['Four seats to Goa.', `The booking says ${n(bill.total)}, and the Pay button is right there.`],
    ['Two bags, charged as three.', `Two bags at ${n(2500)} each come to ${n(5000)}. They wrote ${n(7500)}.`],
    ['The same four seats, twice.', 'Four people are flying. Nobody needs eight seats.'],
    ['A fee that waited until the last screen.', 'The first price didn’t include it. India’s rules have a name for that: drip pricing.'],
    ['Insurance nobody chose.', 'Apps in India can’t slip it into your cart. You have to pick it yourself.'],
    ['Then the tax on all of it.', `Fix those four and GST drops by ${n(tax)} too.`],
    ['That stays in your pocket.', `${Math.round((off / bill.total) * 100)}% of the trip, found before paying.`],
  ];
  let left = bill.total;
  const sums = [left, (left -= bags.amount), (left -= seats.amount), (left -= fee.amount), (left -= cover.amount), due, off];
  const sum = h('b', { class: 'tale-sum', 'data-raw': true }), label = h('span', {}, 'To pay');
  const list = h('ol', { class: 'beats' }, ...beats.map(([title, words], i) => h('li', {}, i ? h('h3', {}, title) : h('h2', { id: 'storyTitle' }, title), h('p', {}, words),
    i === beats.length - 1 && h('div', { class: 'row-buttons' }, h('button', { class: 'plate add-one', type: 'button', onclick: add }, 'Check my bill'), h('button', { class: 'plate white', type: 'button', onclick: () => open('flight') }, 'Open this booking')))));
  const tally = document.createElementNS(NS, 'svg');
  tally.setAttribute('viewBox', '0 0 92 64'); tally.setAttribute('class', 'tally'); tally.setAttribute('aria-hidden', 'true');
  tally.innerHTML = ['M12 9c2 15-1 30 1 47', 'M30 7c1 17 0 32 2 48', 'M49 9c0 15-2 31 1 46', 'M67 7c2 16-1 33 1 49', 'M3 46C26 38 58 24 88 13'].map((d) => `<path pathLength="1" d="${d}"/>`).join('');
  const aloud = h('button', { class: 'tale-play', type: 'button', onclick: () => (telling ? enough() : tellIt()) }, 'Hear this story');
  const tale = h('div', { class: 'tale' }, h('div', { class: 'tale-pay' }, h('div', { class: 'tale-top' }, label, aloud), h('span', { class: 'tale-fig' }, sum), tally), list);

  // ---- The booking ----
  const row = (id, name, note, amount, cls = '') => h('div', { class: `r ${cls}`, 'data-r': id }, h('span', {}, name), h('span', { class: 'a' }, amount), note && h('small', {}, note));
  const item = (id, i, cls) => { const x = bill.items[i]; return row(id, x.name, `${x.qty} × ${bare(x.rate)}`, bare(x.amount), cls); };
  const rows = h('div', { class: 'rows' },
    item('fare', 0), item('bags', 1), item('seats', 2), item('again', 3, 'loose'), item('meals', 4),
    row('fee', 'Convenience fee', '', bare(fee.amount), 'loose'), row('cover', 'Travel insurance', '', bare(cover.amount), 'loose'),
    row('gst', 'GST 5%', '', bare(gst.amount)), row('total', 'Total', '', n(bill.total), 'total'));
  const leaf = h('div', { class: 'leaf' }), sheet = h('div', { class: 'booking', 'aria-hidden': 'true', 'data-raw': true }, leaf,
    h('header', {}, h('span', { class: 'brand', html: KITE }), h('b', {}, bill.shop), h('small', {}, bill.date)),
    h('div', { class: 'route' }, h('span', {}, h('b', {}, 'DEL'), h('small', {}, 'Delhi')), h('span', { class: 'hop', html: PLANE }), h('span', {}, h('b', {}, 'GOI'), h('small', {}, 'Goa'))),
    rows);
  const stage = h('div', { class: 'scene' }, tale, h('div', { class: 'desk' }, sheet));
  root.replaceChildren(stage);

  // ---- The ink ----
  const at = (id) => rows.querySelector(`[data-r=${id}]`);
  /** A drawing layer that belongs to one element, so a torn line takes its ring along. */
  const layer = (el) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'strokes'); el.append(s); return s; };
  const layers = new Map();
  const inkOn = (el, d, cls = '') => {
    if (!layers.has(el)) layers.set(el, el.querySelector(':scope > .strokes') || layer(el));
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('class', cls);
    layers.get(el).append(p);
    const total = p.getTotalLength();
    p.style.strokeDasharray = total;
    return { a: 0, b: 1, point: (e) => p.getPointAtLength(total * e).matrixTransform(p.getScreenCTM()), draw: (e) => { p.style.strokeDashoffset = total * (1 - e); } };
  };
  /** An amount in the pen's own hand, written from left to right. */
  const hand = (el, words, cls = '') => {
    const s = h('em', { class: `hand ${cls}` }, words);
    el.append(s);
    return { a: 0, b: 1, point: (e) => { const r = s.getBoundingClientRect(), c = Math.min(words.length - 0.01, e * words.length); return { x: r.left + r.width * e, y: r.top + r.height * (0.62 - 0.24 * Math.abs(Math.sin(c * Math.PI))) }; }, draw: (e) => { s.style.clipPath = `inset(-30% ${100 - e * 104}% -30% -5%)`; } };
  };
  const when = (stroke, a, b) => Object.assign(stroke, { a, b });

  let acts = [], size = {}, shown = -1, paid = -1;
  function draw() {
    root.querySelectorAll('.strokes,.hand').forEach((x) => x.remove());
    layers.clear();
    const ringRow = (id) => { const r = at(id); return loop(6, 1, r.offsetWidth - 12, r.offsetHeight - 2); };
    const over = (el, box) => slash(el.offsetLeft - 4, el.offsetTop + el.offsetHeight * 0.52, el.offsetWidth + 8, box);
    const amount = (id) => at(id).querySelector('.a'), fig = sum.parentElement;
    const A = amount('bags');
    acts = [
      [],
      [when(inkOn(at('bags'), loop(A.offsetLeft - 2, A.offsetTop + 1, A.offsetWidth + 4, A.offsetHeight - 2)), 0.1, 0.4), when(hand(at('bags'), bare(5000)), 0.5, 0.74)],
      [when(inkOn(at('again'), ringRow('again')), 0.08, 0.5)],
      [when(inkOn(at('fee'), ringRow('fee')), 0.08, 0.5)],
      [when(inkOn(at('cover'), ringRow('cover')), 0.08, 0.5)],
      [when(inkOn(at('gst'), over(amount('gst'), 3)), 0.06, 0.16), when(hand(at('gst'), bare(gst.amount - tax)), 0.22, 0.4), when(inkOn(at('total'), over(amount('total'), 4)), 0.48, 0.58), when(hand(at('total'), n(due), 'big'), 0.64, 0.88)],
      [when(inkOn(fig, loop(2, fig.offsetHeight * 0.1, size.kept - 2, fig.offsetHeight * 0.76), 'wet'), 0.1, 0.46)],
    ];
  }

  function measure() {
    if (!shutter.clientHeight || !root.offsetWidth) return;
    sheet.style.fontSize = '';
    const room = sheet.parentElement.clientHeight - (innerWidth > 900 ? 104 : 72), tall = sheet.offsetHeight, base = parseFloat(getComputedStyle(sheet).fontSize);
    if (tall > room) sheet.style.fontSize = `${Math.max(8, (base * room) / tall)}px`;
    size = { stage: stage.offsetHeight, step: (root.offsetHeight - stage.offsetHeight) / (beats.length - 0.35), top: root.offsetTop, sheet: sheet.offsetHeight, rows: [...rows.children].map((r) => ({ el: r, top: rows.offsetTop + r.offsetTop, tall: r.offsetHeight })) };
    sum.textContent = n(off);
    size.kept = sum.offsetWidth;
    sum.textContent = sum.dataset.now = n(sums[0]);
    paid = shown = -1;
    draw();
  }

  // ---- One moment of it ----
  const PILE = [[-2.6, -3], [2.2, 4], [-1.4, 0]]; // turn and sideways shift of each loose line
  function show(p) {
    const now = Math.min(beats.length - 1, Math.floor(p)), q = p - now;
    acts.forEach((strokes, i) => strokes.forEach((s) => s.draw(i < now ? 1 : i > now ? 0 : ease(part(q, s.a, s.b)))));
    // Lines the pen refuses come loose, drop below the page and leave the rest to close up.
    const gone = { again: part(p, 2.56, 2.98), fee: part(p, 3.56, 3.98), cover: part(p, 4.56, 4.98) };
    let up = 0, k = 0, below = 16;
    const lost = size.rows.filter((r) => gone[r.el.dataset.r] !== undefined).reduce((a, r) => a + r.tall, 0);
    for (const r of size.rows) {
      const g = gone[r.el.dataset.r];
      if (g === undefined) { r.el.style.transform = `translateY(${-up}px)`; continue; }
      const e = ease(g), [turn, x] = PILE[k], floor = size.sheet - lost + below - r.top;
      r.el.style.transform = `translate(${x * e}%,${(1 - e) * -up + floor * e - Math.sin(g * Math.PI) * 14}px) rotate(${turn * e + Math.sin(g * Math.PI) * (k % 2 ? 5 : -5)}deg)`;
      r.el.style.setProperty('--loose', Math.min(1, g * 6));
      r.el.style.zIndex = g > 0 ? 3 : 1;
      up += r.tall * e;
      below += r.tall + 5;
      k++;
    }
    leaf.style.height = `${size.sheet - up}px`;
    [...tally.children].forEach((t, i) => { t.style.strokeDashoffset = 1 - part(p, i + 1.42, i + 1.6); });
    if (now !== shown) {
      shown = now;
      [...list.children].forEach((li, i) => { li.classList.toggle('on', i === now); li.inert = i !== now && !still.matches; });
      label.textContent = now === beats.length - 1 ? 'You keep' : 'To pay';
    }
    const to = now === beats.length - 1 ? now : q > 0.72 ? now : Math.max(0, now - 1);
    if (to !== paid) { paid = to; roll(sum, n(sums[to])); }
    return pose(now, q);
  }

  /** Where the pen should be, in the window: on the ink while it writes, and beside the line otherwise. */
  function pose(now, q) {
    const box = shutter.getBoundingClientRect(), page = sheet.getBoundingClientRect(), strokes = acts[now], narrow = page.left < 80, pen = narrow ? Math.min(300, page.width * 0.86) : Math.min(page.width * 1.3, 620);
    const place = (pt, ink) => ({ x: pt.x - box.left, y: pt.y - box.top, ink, size: pen });
    const writing = strokes.find((s) => q >= s.a && q <= s.b);
    if (writing) return place(writing.point(ease(part(q, writing.a, writing.b))), true);
    const next = strokes.find((s) => q < s.a);
    if (next) return place(next.point(0), false);
    const line = strokes.at(-1)?.point(1) || at('fare').getBoundingClientRect();
    return place({ x: page.right + (narrow ? -26 : 22), y: Math.min(line.y + 34, page.bottom) }, false);
  }

  // ---- The rest of the page ----
  /** The pen steps out of the way of the bills, and signs off by circling the last button. */
  const bills = $('bills'), tools = $('tools'), last = $('shootLast'), title = $('finaleTitle'), ink = layer(last);
  let sign = null;
  function around() {
    const wide = innerWidth > 900, h2 = shutter.clientHeight, top = shutter.getBoundingClientRect().top, f = last.getBoundingClientRect(), full = tools.getBoundingClientRect().top - top < h2 * 0.8 && bills.getBoundingClientRect().bottom - top > h2 * 0.34;
    document.body.classList.toggle('full', full);
    pen?.hold(wide && full ? { x: innerWidth + 280, y: h2 * 0.5, size: 560 } : null, 'bills');
    if (!last.offsetWidth) return;
    if (!sign) { ink.replaceChildren(); sign = inkOn(last, loop(4, 0, last.offsetWidth - 8, last.offsetHeight), 'wet'); }
    const q = still.matches ? 1 : clamp((top + h2 * 0.94 - f.bottom) / (h2 * 0.18)), at = sign.point(ease(q)), box = shutter.getBoundingClientRect();
    sign.draw(ease(q));
    if (q === 1) { at.x = wide ? title.getBoundingClientRect().right - title.offsetWidth * 0.06 : f.right + 6; at.y = f.bottom + (wide ? 4 : 128); } // done, and out of the way of the words
    pen?.hold(f.top < top + h2 && (wide || f.top > top) ? { x: at.x - box.left, y: at.y - box.top, ink: q > 0 && q < 1, size: wide ? 620 : 270 } : null, 'finale');
  }

  // ---- Told out loud: her voice is the clock, so every ring closes as she gets to it ----
  let telling = 0;
  function enough() {
    if (!telling) return;
    telling = 0;
    hush();
    aloud.textContent = 'Hear this story';
    aloud.setAttribute('aria-pressed', 'false');
  }
  async function tellIt() {
    if (!env.live || !VOICED.includes(env.lang)) return toast('The story is spoken in English and ten Indian languages. Scroll to read it.');
    unlock();
    document.dispatchEvent(new Event('redpen:listen')); // the guide stops first
    const mine = (telling = Date.now()), code = env.lang, words = (i) => `${i === beats.length - 1 ? `${n(off)}. ` : ''}${[...list.children[i].querySelectorAll('h2,h3,p')].map((x) => x.textContent).join(' ')}`;
    const clip = (i) => (i < beats.length ? api('speak', { text: words(i), language: code, role: 'pen' }).then((d) => d.audio, () => null) : null);
    aloud.textContent = 'Stop';
    aloud.setAttribute('aria-pressed', 'true');
    const go = (top) => { shutter.scrollTo({ top, behavior: 'instant' }); return new Promise(requestAnimationFrame); };
    const on = () => telling === mine && document.body.dataset.view === 'home' && !document.querySelector('dialog[open]');
    let next = clip(0), from = shutter.scrollTop, missed = false;
    for (let t = 0; t < 1 && on(); t += 0.04) await go(from + (size.top - from) * ease(t));
    for (let i = 0; i < beats.length && on() && !missed; i++) {
      const mp3 = await next;
      if (!on()) break;
      next = clip(i + 1);
      if (!mp3) { missed = true; toast('The voice didn’t come through. Scroll to read on.', true); break; }
      let done = false;
      say(words(i), code, mp3).then(() => { done = true; });
      while (!done && on()) await go(size.top + size.step * (i + 0.97 * (heardSoFar() ?? 0)));
    }
    if (telling !== mine) return;
    const whole = on() && !missed;
    enough();
    if (whole) aloud.textContent = 'Hear it again';
  }
  // Scrolling, or any other voice, takes over.
  for (const kind of ['wheel', 'touchmove', 'keydown']) shutter.addEventListener(kind, (e) => { if (kind !== 'keydown' || /Arrow|Page|Home|End/.test(e.key)) enough(); }, { passive: true });

  let pen = null, ticking = false;
  function tick() {
    ticking = false;
    if (!size.rows) return;
    around();
    const y = shutter.scrollTop - size.top, near = y > -size.stage * 0.5 && y < root.offsetHeight - size.stage * 0.62;
    if (still.matches) { show(beats.length - 0.01); pen?.hold(near ? { x: -900, y: 0, size: 400 } : null, 'story'); return; }
    document.body.classList.toggle('telling', y > -size.stage * 0.35 && y < root.offsetHeight - size.stage * 0.7);
    if (y < -size.stage || y > root.offsetHeight) return pen?.hold(null, 'story');
    const at = show(clamp(y / size.step, 0, beats.length - 0.001));
    pen?.hold(near ? at : null, 'story');
  }
  const later = () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } };
  root.classList.toggle('flat', still.matches);
  root.style.setProperty('--beats', beats.length);
  shutter.addEventListener('scroll', later, { passive: true });
  const again = () => { sign = null; measure(); later(); };
  new ResizeObserver(again).observe(root);
  document.fonts?.ready.then(again);
  measure();
  later();
  return { use(p) { pen = p; later(); }, beats: () => [...list.children], to: (i, q = 0.55) => size.top + size.step * (i + q) };
}
