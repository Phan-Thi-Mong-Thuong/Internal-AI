import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

test('Portable HTTP server serves UI and rejects private paths', async () => {
  const child = spawn(process.execPath, ['server/index.mjs'], { cwd: fileURLToPath(new URL('../', import.meta.url)), env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    const port = await new Promise((resolve, reject) => {
      let output = '';
      const timer = setTimeout(() => reject(new Error('Server startup timed out')), 10000);
      child.stdout.on('data', data => { output += data; const match = output.match(/ready on port (\d+)/); if (match) { clearTimeout(timer); resolve(match[1]); } });
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('exit', code => { clearTimeout(timer); reject(new Error(`Server exited early: ${code}`)); });
    });
    const url = `http://127.0.0.1:${port}`;
    const root = await fetch(url); assert.equal(root.status, 200); assert.match(await root.text(), /Internal Helpdesk AI/);
    for (const path of ['/css/custom.css', '/css/tailwind.generated.css', '/js/app.js', '/js/inbox-filter.js']) assert.equal((await fetch(url + path)).status, 200);
    assert.equal((await (await fetch(url + '/healthz')).json()).status, 'ok');
    const head = await fetch(url, { method: 'HEAD' }); assert.equal(head.status, 200); assert.equal(await head.text(), '');
    for (const path of ['/package.json', '/server/index.mjs', '/.git/config', '/missing', '/%2e%2e%2fpackage.json']) assert.ok([403, 404].includes((await fetch(url + path)).status));
    assert.equal((await fetch(url + '/%invalid')).status, 400);
    assert.equal((await fetch(url, { method: 'POST' })).status, 405);
  } finally {
    const exited = once(child, 'exit'); child.kill('SIGTERM'); await exited;
  }
});
