import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const T = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
};
const B = '/jimyeon';
createServer(async (q, s) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (!p.startsWith(B)) {
    s.writeHead(302, { location: B + '/' });
    return s.end();
  }
  p = normalize(p.slice(B.length) || '/');
  if (p.endsWith('/')) p += 'index.html';
  try {
    const f = await readFile(join('dist', p));
    s.writeHead(200, { 'content-type': T[extname(p)] || 'application/octet-stream' });
    s.end(f);
  } catch {
    s.writeHead(404, { 'content-type': T['.html'] });
    s.end(await readFile('dist/404.html').catch(() => '404'));
  }
}).listen(process.env.PORT || 4173, () => console.log('http://localhost:4173' + B + '/'));
