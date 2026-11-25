import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, relative, extname, sep } from 'node:path';

const publicRoot = fileURLToPath(new URL('../frontend/public/', import.meta.url));
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid PORT');
const server = createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  const send = (status, content, type = 'text/plain; charset=utf-8') => {
    response.writeHead(status, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(content), 'Cache-Control': 'no-cache' });
    response.end(request.method === 'HEAD' ? undefined : content);
  };
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.setHeader('Allow', 'GET, HEAD');
    return send(405, 'Method not allowed');
  }
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname.includes('\0') || pathname.includes('\\')) return send(400, 'Invalid path');
    if (pathname === '/healthz') return send(200, JSON.stringify({ status: 'ok', service: 'internal-ai-frontend' }), 'application/json; charset=utf-8');
    const file = resolve(publicRoot, '.' + (pathname === '/' ? '/index.html' : pathname));
    const fromRoot = relative(publicRoot, file);
    if (fromRoot === '..' || fromRoot.startsWith('..' + sep)) return send(403, 'Forbidden');
    if (fromRoot.split(sep).some(part => part.startsWith('.'))) return send(404, 'Not found');
    if (!(await stat(file)).isFile()) return send(404, 'Not found');
    const body = await readFile(file);
    send(200, body, mime[extname(file).toLowerCase()] || 'application/octet-stream');
  } catch (error) {
    if (error instanceof URIError || error instanceof TypeError) return send(400, 'Invalid request');
    if (['ENOENT', 'ENOTDIR', 'EACCES'].includes(error.code)) return send(404, 'Not found');
    console.error('Request failed:', error.message);
    send(500, 'Internal server error');
  }
});
server.listen(port, '0.0.0.0', () => console.log(`Internal AI ready on port ${server.address().port}`));
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
});
