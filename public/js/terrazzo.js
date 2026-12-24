// The counter top: a tile of stone chips, drawn once and repeated.
export function terrazzo(el) {
  const size = 420, c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  let seed = 11;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#dfe8e4';
  g.fillRect(0, 0, size, size);
  const colors = ['#c3d2cc', '#c3d2cc', '#b4c6bf', '#f3f7f5', '#f3f7f5', '#9fb8af', '#e9b9c0', '#ecd79a', '#a9b3c9'];
  for (let i = 0; i < 150; i++) {
    const x = r() * size, y = r() * size, s = 3 + r() ** 2.4 * 15, n = 4 + Math.floor(r() * 3), turn = r() * 6.3;
    const pts = Array.from({ length: n }, (_, k) => [Math.cos(turn + (k / n) * 6.283) * s * (0.55 + r() * 0.6), Math.sin(turn + (k / n) * 6.283) * s * (0.55 + r() * 0.6)]);
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      g.beginPath();
      pts.forEach(([a, b], k) => g[k ? 'lineTo' : 'moveTo'](x + dx + a, y + dy + b));
      g.closePath();
      g.fill();
    }
  }
  el.style.backgroundImage = `url(${c.toDataURL()})`;
}
