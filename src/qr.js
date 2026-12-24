// QR codes as SVG. Includes qrcode-generator by Kazuhiko Arase (MIT). Built with: npm run qr
import qrcode from 'qrcode-generator';
export function qrSvg(text) {
  qrcode.stringToBytes = (s) => [...new TextEncoder().encode(s)];
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" role="img" aria-label="QR code to pay"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path fill="#16213e" d="${d}"/></svg>`;
}
