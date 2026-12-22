import { createServer } from 'node:http';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(__dirname, 'dist');
const htmlPath = join(distDir, 'index.html');
const htmlBuffer = readFileSync(htmlPath);
const htmlGzipBuffer = gzipSync(htmlBuffer, { level: 9 });

const port = Number.parseInt(process.env.PORT ?? '8080', 10) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

const IMMUTABLE_PREFIXES = ['/items/', '/enchants/', '/currencies/', '/assets/'];

function resolveSafeDistFile(rawPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return { status: 400 };
  }
  if (decoded.includes('\0')) {
    return { status: 400 };
  }
  const normalized = decoded.replace(/^\/+/, '');
  if (!normalized) {
    return { status: 404 };
  }
  const candidate = resolve(distDir, normalized);
  if (candidate !== distDir && !candidate.startsWith(distDir + sep)) {
    return { status: 403 };
  }
  try {
    const stat = statSync(candidate);
    if (!stat.isFile()) {
      return { status: 404 };
    }
    return { status: 200, path: candidate, size: stat.size };
  } catch {
    return { status: 404 };
  }
}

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

  // Serve static files (images, assets, etc.) safely from dist/
  const isAssetPrefix = IMMUTABLE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const hasFileExt = extname(pathname) !== '';

  if (pathname !== '/' && pathname !== '/index.html' && (isAssetPrefix || hasFileExt)) {
    const result = resolveSafeDistFile(pathname);
    if (result.status !== 200) {
      const code = result.status;
      res.writeHead(code, {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(method === 'HEAD' ? undefined : code === 404 ? 'Not Found' : code === 403 ? 'Forbidden' : 'Bad Request');
      return;
    }

    const ext = extname(result.path).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    const cacheControl = isAssetPrefix
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=3600';

    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      'Content-Length': String(result.size),
    });

    if (method === 'HEAD') {
      res.end();
      return;
    }
    createReadStream(result.path).pipe(res);
    return;
  }

  // SPA fallback to pre-compressed dist/index.html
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
