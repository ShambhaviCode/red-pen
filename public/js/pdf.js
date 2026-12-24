// First pages of a PDF invoice as one tall image. PDF.js only loads when someone adds a PDF.
export async function pdfToCanvas(file) {
  const pdfjs = await import('../vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  for (let n = 1; n <= Math.min(3, doc.numPages); n++) {
    const page = await doc.getPage(n), scale = 1150 / page.getViewport({ scale: 1 }).width, viewport = page.getViewport({ scale });
    const c = document.createElement('canvas');
    c.width = viewport.width;
    c.height = viewport.height;
    await page.render({ canvas: c, canvasContext: c.getContext('2d'), viewport }).promise;
    pages.push(c);
  }
  const out = document.createElement('canvas');
  out.width = Math.max(...pages.map((p) => p.width));
  out.height = pages.reduce((a, p) => a + p.height, 0);
  const g = out.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, out.width, out.height);
  let y = 0;
  for (const p of pages) { g.drawImage(p, 0, y); y += p.height; }
  return out;
}
