// Local server with no dependencies. On Vercel, /public and /api are served without this file.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./public', import.meta.url));
const envFile = fileURLToPath(new URL('./.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const routes = Object.fromEntries(
  await Promise.all(['health', 'read', 'words', 'say', 'speak', 'ask', 'verdict', 'dictate', 'pdf', 'hear', 'chat', 'ui', 'voicenote', 'rate', 'dub', 'mcp', 'call'].map(async (n) => [`/api/${n}`, await import(`./api/${n}.js`)])),
);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.json': 'application/json' };

async function api(req, res, handler) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 5_000_000) return res.writeHead(413).end();
    chunks.push(chunk);
  }
  const reply = await handler(new Request(`http://${req.headers.host}${req.url}`, {
    method: req.method,
    headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string'),
    body: chunks.length ? Buffer.concat(chunks) : undefined,
  }));
  res.writeHead(reply.status, Object.fromEntries(reply.headers));
  res.end(Buffer.from(await reply.arrayBuffer()));
}

const server = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://local');
    if (pathname.startsWith('/api/')) {
      const handler = routes[pathname]?.[req.method];
      return handler ? await api(req, res, handler) : res.writeHead(404).end();
    }
    const file = normalize(join(root, decodeURIComponent(pathname === '/' ? '/index.html' : pathname)));
    if (!file.startsWith(root + sep)) return res.writeHead(403).end();
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }).end(data);
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(err);
    if (!res.headersSent) res.writeHead(err.code === 'ENOENT' ? 404 : 500);
    res.end();
  }
});

const port = Number(process.env.PORT) || 3000;
server.listen(port, () => {
  console.log(`Red Pen is open at http://localhost:${port}`);
  if (!process.env.SARVAM_API_KEY) console.log('No SARVAM_API_KEY yet, so it runs the prepared demo. Copy .env.example to .env and add your key.');
});
