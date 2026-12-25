// The picture people send: what was wrong, and what came back.
import { engraving } from './rosette.js';

export const CARD = { w: 1080, h: 1350 };

function loop(g, x, y, w, h) {
  g.beginPath();
  for (let i = 0; i <= 60; i++) {
    const a = -2.1 + (i / 60) * 6.95, q = 1 + 0.035 * Math.sin(a * 2) + 0.05 * (i / 60 - 0.5), c = Math.cos(a), s = Math.sin(a);
    const px = x + w / 2 + Math.sign(c) * Math.abs(c) ** 0.72 * (w / 2) * q, py = y + h / 2 + Math.sign(s) * Math.abs(s) ** 0.86 * (h / 2) * q;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.stroke();
}

function fit(g, text, max) {
  if (g.measureText(text).width <= max) return text;
  while (text.length > 3 && g.measureText(`${text}…`).width > max) text = text.slice(0, -1);
  return `${text.trim()}…`;
}

/** lines: [{ name, amount }] already formatted. top, big and foot are the words on the card. */
export async function drawCard(canvas, { shop, lines, top, big, foot }) {
  await Promise.all(['88px Anek', '700 40px Mukta', '700 40px "Courier Prime"'].map((f) => document.fonts.load(f, 'Aa₹')));
  const { w, h } = CARD, g = canvas.getContext('2d');
  canvas.width = w;
  canvas.height = h;
  g.fillStyle = '#0b3a2f';
  g.fillRect(0, 0, w, h);
  for (const layer of engraving(1500)) g.drawImage(layer, w / 2 - 750, 480 - 750);
  const words = (text, x, y, size, color) => { g.font = `${size}px Anek, Mukta, sans-serif`; g.letterSpacing = `${-size * 0.03}px`; g.fillStyle = color; g.fillText(text, x, y); g.letterSpacing = '0px'; };
  g.textBaseline = 'alphabetic';
  g.strokeStyle = '#ff5166'; g.lineWidth = 7; g.lineCap = 'round';
  loop(g, 58, 50, 74, 50);
  words('Red Pen', 156, 96, 62, '#fff');

  g.save();
  g.translate(w / 2, 480);
  g.rotate(-0.02);
  const pw = 800, ph = 250 + lines.length * 96, x0 = -pw / 2, y0 = -ph / 2;
  g.shadowColor = 'rgba(0,16,12,.6)'; g.shadowBlur = 70; g.shadowOffsetY = 34;
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(x0, y0); g.lineTo(x0 + pw, y0); g.lineTo(x0 + pw, y0 + ph);
  for (let i = 0; i < 40; i++) g.lineTo(x0 + pw - (i + 1) * (pw / 40), y0 + ph + (i % 2 ? 0 : -15));
  g.closePath(); g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = '#10251f';
  g.textAlign = 'center';
  g.font = '700 46px "Courier Prime", Mukta, monospace';
  g.fillText(fit(g, shop, pw - 120), 0, y0 + 84);
  g.strokeStyle = '#9db0a7'; g.lineWidth = 3; g.setLineDash([16, 12]);
  g.beginPath(); g.moveTo(x0 + 56, y0 + 122); g.lineTo(x0 + pw - 56, y0 + 122); g.stroke();
  g.setLineDash([]);
  lines.forEach((l, i) => {
    const y = y0 + 196 + i * 96;
    g.font = '400 40px "Courier Prime", Mukta, monospace';
    g.textAlign = 'right';
    g.fillText(l.amount, x0 + pw - 66, y);
    const room = pw - 170 - g.measureText(l.amount).width;
    g.textAlign = 'left';
    g.fillText(fit(g, l.name, room), x0 + 66, y);
    g.strokeStyle = '#c4122f'; g.lineWidth = 6; g.lineCap = 'round';
    loop(g, x0 + 34, y - 52, pw - 68, 78);
  });
  g.restore();

  g.textAlign = 'center';
  words(top, w / 2, 944, 62, '#fff');
  let size = 236;
  do { size -= 6; g.font = `${size}px Anek, Mukta, sans-serif`; } while (g.measureText(big).width > w - 130);
  words(big, w / 2, 1150, size, '#fff');
  g.fillStyle = '#dcebe2';
  g.font = '400 42px Mukta, sans-serif';
  g.fillText(fit(g, foot, w - 120), w / 2, 1258);
  g.textAlign = 'left';
}

/** Scraps of paper for a refund. */
export function confetti(el) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = el.getBoundingClientRect(), colors = ['#c4122f', '#fff', '#0b3a2f', '#dcebe2', '#ff5166'];
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 70; i++) {
    const bit = document.createElement('i'), a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 180 + Math.random() * 340;
    bit.style.cssText = `left:${box.left + box.width * 0.3}px;top:${box.top + box.height / 2}px;width:${7 + Math.random() * 11}px;height:${5 + Math.random() * 13}px;background:${colors[i % 5]}`;
    const x = Math.cos(a) * v, y = Math.sin(a) * v, turn = (Math.random() - 0.5) * 1400;
    bit.animate([
      { transform: 'translate(0,0) rotate(0)', easing: 'cubic-bezier(.1,.7,.4,1)' },
      { transform: `translate(${x}px,${y}px) rotate(${turn * 0.5}deg) rotateX(${turn}deg)`, offset: 0.38, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: `translate(${x * 1.35}px,${innerHeight}px) rotate(${turn}deg) rotateX(${turn * 2}deg)` },
    ], { duration: 1500 + Math.random() * 900, fill: 'forwards' });
    layer.append(bit);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 2500);
}
