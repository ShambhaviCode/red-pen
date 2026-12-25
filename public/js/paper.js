// Paper that behaves like paper: refused charges tear off the bill, wrong sums get corrected by hand, totals roll over.
import { h, still } from './kit.js';

/** Tears a line out of the bill and lets it fall. from is where it starts when the bill is off screen. */
export function tear(line, on, from) {
  if (line.classList.contains('torn') === on) return;
  const box = line.getBoundingClientRect(), seen = box.bottom > 90 && box.top < innerHeight - 20, at = seen ? box : from?.getBoundingClientRect();
  if (on && at && !still.matches) {
    const copy = line.cloneNode(true), strip = h('div', { class: 'strip', 'aria-hidden': 'true' }, copy), w = Math.min(box.width || 320, innerWidth - 40);
    copy.classList.remove('lit');
    strip.style.cssText = `left:${seen ? box.left : at.left}px;top:${at.top - 4}px;width:${w}px`;
    document.body.append(strip);
    const drop = innerHeight - at.top + 80, way = Math.random() < 0.5 ? -1 : 1;
    // A quick rip from one corner, a beat hanging on, then it sways down.
    strip.animate([
      { transform: 'rotate(0)', easing: 'cubic-bezier(.3,0,.2,1)' },
      { transform: 'translate(5px,5px) rotate(4.5deg)', offset: 0.16, easing: 'cubic-bezier(.6,0,.9,.5)' },
      { transform: `translate(${20 + way * 26}px,${drop * 0.3}px) rotate(${way * 9}deg)`, offset: 0.5, easing: 'cubic-bezier(.4,.2,.8,.7)' },
      { transform: `translate(${-way * 34}px,${drop}px) rotate(${-way * 16}deg)` },
    ], { duration: 1150, fill: 'forwards' }).finished.catch(() => {}).then(() => strip.remove());
  }
  line.classList.toggle('torn', on);
}

/** Writes the right amount beside a wrong one, in the pen's hand. */
export function correct(line, words) {
  const a = line.querySelector('.a');
  if (!a) return;
  line.classList.toggle('righted', Boolean(words));
  if (words) a.dataset.right = words; else delete a.dataset.right;
}

/** Changes a number digit by digit. Only the digits that differ move. */
export function roll(el, text) {
  const old = el.dataset.now || '';
  if (old === text) return;
  el.dataset.now = text;
  if (!old || still.matches) return void (el.textContent = text);
  const gap = text.length - old.length;
  el.replaceChildren(...[...text].map((c, i) => {
    if (i === 0 && old[0] === c) return c; // the currency sign stays put
    const was = i - gap > 0 ? old[i - gap] : '';
    return was === c ? c : h('span', { class: 'roll', style: `--d:${(text.length - i) * 34}ms`, 'data-old': was }, h('i', {}, c));
  }));
}
