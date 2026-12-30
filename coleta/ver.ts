// Mostra a pasta out/ em http://localhost:4320/efetivado, como no GitHub Pages.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { createGzip } from 'node:zlib';
const raiz = path.resolve('out'), base = process.env.BASE ?? '/efetivado', porta = Number(process.env.PORTA) || 4320;
const TIPO: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.geojson': 'application/geo+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url ?? '/', 'http://x').pathname);
  if (u === '/' || u === base) return r.writeHead(302, { location: `${base}/` }).end();
  let a = path.join(raiz, u.startsWith(`${base}/`) ? u.slice(base.length) : '/404.html'), st = 200;
  // No Windows, o Next grava estes arquivos numa subpasta; no Linux do GitHub, com ponto no nome
  if (!existsSync(a)) { const b = a.replace(/(__next\..+)\.(__PAGE__\.txt)$/, (_, x: string, y: string) => path.join(x, y)); if (existsSync(b)) a = b; }
  if (a.startsWith(raiz) && existsSync(a) && statSync(a).isDirectory()) a = path.join(a, 'index.html');
  if (!a.startsWith(raiz + path.sep) || !existsSync(a) || a.endsWith('404.html')) { a = path.join(raiz, '404.html'); st = 404; }
  const tipo = TIPO[path.extname(a)] ?? 'application/octet-stream', gz = /text|json|javascript|svg/.test(tipo) && /gzip/.test(String(q.headers['accept-encoding']));
  r.writeHead(st, { 'content-type': tipo, 'cache-control': 'no-cache', ...(gz && { 'content-encoding': 'gzip' }) }); const f = createReadStream(a); if (gz) f.pipe(createGzip()).pipe(r); else f.pipe(r);
}).listen(porta, '127.0.0.1', () => console.log(`Site em http://localhost:${porta}${base}/`));
