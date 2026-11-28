/**
 * 로컬 검증용 정적 서버 (프로덕션과 같은 압축·헤더를 흉내 낸다)
 * Cloudflare Pages 는 텍스트 자산을 brotli/gzip 으로 압축해 보내므로,
 * Lighthouse 측정도 압축된 응답 기준이어야 실제와 가깝다.
 *
 * 사용: node tests/serve.mjs [port]
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve('dist');
const port = Number(process.argv[2] ?? 4322);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const compressible = new Set(['.html', '.css', '.js', '.json', '.svg', '.xml', '.txt']);

async function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const candidates = [
    path.join(root, clean),
    path.join(root, clean, 'index.html'),
    path.join(root, `${clean}.html`),
  ];
  for (const candidate of candidates) {
    if (!candidate.startsWith(root)) continue;
    if (existsSync(candidate)) {
      const info = await stat(candidate);
      if (info.isFile()) return candidate;
    }
  }
  return null;
}

// 파일별 압축 결과를 한 번만 만들어 캐시한다(측정 중 CPU 변동을 줄인다).
const cache = new Map();

const server = createServer(async (request, response) => {
  const file = await resolveFile(request.url ?? '/');
  const isNotFound = !file;
  const target = file ?? path.join(root, '404.html');
  const body = await readFile(target);
  const ext = path.extname(target);
  const accept = request.headers['accept-encoding'] ?? '';

  const headers = {
    'Content-Type': types[ext] ?? 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': ext === '.woff2' ? 'public, max-age=31536000, immutable' : 'no-cache',
  };

  let payload = body;
  if (compressible.has(ext)) {
    const encoding = accept.includes('br') ? 'br' : accept.includes('gzip') ? 'gzip' : '';
    if (encoding) {
      const key = `${target}:${encoding}`;
      let cached = cache.get(key);
      if (!cached) {
        cached =
          encoding === 'br'
            ? zlib.brotliCompressSync(body, {
                params: {
                  [zlib.constants.BROTLI_PARAM_QUALITY]: 5,
                  [zlib.constants.BROTLI_PARAM_SIZE_HINT]: body.length,
                },
              })
            : zlib.gzipSync(body, { level: 6 });
        cache.set(key, cached);
      }
      payload = cached;
      headers['Content-Encoding'] = encoding;
    }
  }

  response.writeHead(isNotFound ? 404 : 200, headers);
  response.end(request.method === 'HEAD' ? undefined : payload);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`serving ${root} on http://127.0.0.1:${port}`);
});
