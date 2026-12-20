import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const htmlPath = join(__dirname, 'dist', 'index.html');
const htmlBuffer = readFileSync(htmlPath);
const htmlGzipBuffer = gzipSync(htmlBuffer, { level: 9 });

const port = Number.parseInt(process.env.PORT ?? '8080', 10) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

const server = createServer((req, res) => {
  const method = req.method ?? 'GET';
  const rawUrl = req.url ?? '/';
  const pathname = rawUrl.split('?')[0];

  if (pathname === '/healthz') {
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(method === 'HEAD' ? undefined : 'ok');
    return;
  }

  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, {
      ...SECURITY_HEADERS,
      Allow: 'GET, HEAD',
      'Content-Type': 'text/plain; charset=utf-8',
    });
    res.end('Method Not Allowed');
    return;
  }

  const acceptEncoding = String(req.headers['accept-encoding'] ?? '');
  const useGzip = acceptEncoding.includes('gzip');
  const body = useGzip ? htmlGzipBuffer : htmlBuffer;

  const headers = {
    ...SECURITY_HEADERS,
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
    'Content-Length': String(body.length),
    Vary: 'Accept-Encoding',
  };
  if (useGzip) {
    headers['Content-Encoding'] = 'gzip';
  }

  res.writeHead(200, headers);
  res.end(method === 'HEAD' ? undefined : body);
});

server.listen(port, host, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
