import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
for (const file of ['server/index.mjs', 'frontend/public/js/app.js', 'frontend/public/js/inbox-filter.js', 'tools/ui/tailwind.config.js']) {
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  assert.equal(result.status, 0, `Syntax: ${file}`);
}
const html = readFileSync('frontend/public/index.html', 'utf8');
for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  const path = match[1];
  if (/^(?:https?:|#|mailto:|tel:|data:|javascript:)/.test(path)) continue;
  assert.ok(existsSync(resolve('frontend/public', path)), `Missing asset: ${path}`);
}
assert.ok(!html.includes('Bản demo, tài khoản:'));
assert.ok(!html.includes('staff-header-toggle'));
assert.ok(html.includes('id="uc1-back-btn"'), 'Ticket detail needs a back button for staff');
const app = readFileSync('frontend/public/js/app.js', 'utf8');
const policy = app.match(/  function isLead\(\) \{[\s\S]*?(?=  function authUser)/)[0];
const ctx = { curUser: { role: 'Nhân viên' } };
vm.createContext(ctx); vm.runInContext(policy, ctx);
for (const route of ['login', 'inbox', 'UC_1']) assert.equal(ctx.allowed(route), true);
for (const route of ['UC_4', 'UC_5', 'UC_6', 'UC_7', 'UC_8', '9.1', '9.2', '9.3', '9.4']) assert.equal(ctx.allowed(route), false);
ctx.curUser.role = 'Lead / Admin'; assert.equal(ctx.allowed('UC_7'), true);
console.log('Syntax, assets, employee layout and UI route permissions passed.');
