// Use the existing local Chrome installation; no browser download is required.
import { chromium } from '../interacthub-frontend/node_modules/playwright-core/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const state = JSON.parse(readFileSync(path.join(root, '.local-demo/state.json'), 'utf8'));
const env = Object.fromEntries(readFileSync(path.join(root, '.env.demo'), 'utf8').split(/\r?\n/)
  .filter(l => l && !l.startsWith('#')).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1)]; }));
const baseURL = process.env.DEMO_URL || `http://127.0.0.1:${env.WEB_PORT || 18080}`;
if (!['127.0.0.1', 'localhost', '18.143.88.206'].includes(new URL(baseURL).hostname)) throw new Error('Unexpected demo target');
const browser = await chromium.launch({ executablePath: process.env.DEMO_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const results = [];
const runtimeErrors = [];
const serverErrors = [];
async function check(name, fn) {
  try { await fn(); results.push({ name, status: 'PASS' }); console.log('PASS ' + name); }
  catch (e) { results.push({ name, status: 'FAIL', reason: e.message.split('\n')[0] }); console.log('FAIL ' + name + ': ' + e.message.split('\n')[0]); }
}
async function pageFor(email, password) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.on('pageerror', error => runtimeErrors.push(error.name));
  page.on('response', response => { if (response.url().startsWith(baseURL + '/api/') && response.status() >= 500) serverErrors.push(new URL(response.url()).pathname); });
  page.setDefaultTimeout(15000);
  await page.goto(baseURL + '/Login', { waitUntil: 'domcontentloaded' });
  await page.getByRole('textbox', { name: 'Email sinh viên' }).fill(email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Đăng nhập ngay' }).click();
  await page.waitForURL('**/Home');
  return page;
}
try {
  let alice, bob;
  await check('browser: login and feed render through nginx', async () => {
    alice = await pageFor(state.a.email, state.password);
    bob = await pageFor(state.b.email, state.password);
    await alice.getByText('Local demo #verification', { exact: true }).first().waitFor();
    await alice.screenshot({ path: path.join(root, '.local-demo/feed.png') });
  });
  if (alice && bob) {
    await check('browser: create text post through React', async () => {
      await alice.getByPlaceholder('Bạn đang nghĩ gì thế?').fill('Browser demo verification');
      const created = alice.waitForResponse(r => r.url().endsWith('/api/post') && r.request().method() === 'POST');
      await alice.getByRole('button', { name: 'Đăng', exact: true }).click();
      assert.equal((await created).status(), 201);
      await alice.getByText('Browser demo verification', { exact: true }).first().waitFor();
    });
    await check('browser: deep links survive refresh', async () => {
      for (const route of ['/Profile', '/Notifications', '/friends/list']) {
        await alice.goto(baseURL + route, { waitUntil: 'domcontentloaded' });
        await alice.reload({ waitUntil: 'domcontentloaded' });
        assert(!(await alice.locator('body').innerText()).includes('404 - Không tìm thấy'));
      }
    });
    await check('browser: two users exchange realtime chat via SockJS', async () => {
      await alice.goto(baseURL + '/chat', { waitUntil: 'domcontentloaded' });
      await bob.goto(baseURL + '/chat', { waitUntil: 'domcontentloaded' });
      await alice.getByRole('button').filter({ hasText: state.b.displayName }).first().click();
      await bob.getByRole('button').filter({ hasText: 'Demo Alice' }).first().click();
      const box = alice.getByPlaceholder('Nhập tin nhắn... (Enter để gửi)');
      await box.fill('Browser realtime verified'); await box.press('Enter');
      await bob.getByText('Browser realtime verified', { exact: true }).first().waitFor();
      await bob.screenshot({ path: path.join(root, '.local-demo/chat.png') });
    });
    await check('browser: admin moderation page loads', async () => {
      const admin = await pageFor('admin@interacthub.com', env.ADMIN_PASSWORD);
      const loaded = admin.waitForResponse(r => r.url().includes('/api/admin/moderation/reported-posts'));
      await admin.goto(baseURL + '/admin/moderation', { waitUntil: 'domcontentloaded' });
      assert.equal((await loaded).status(), 200);
    });
  }
  await check('browser: no uncaught JavaScript errors or HTTP 5xx', async () => {
    assert.equal(runtimeErrors.length, 0, 'uncaught errors: ' + runtimeErrors.join(', '));
    assert.equal(serverErrors.length, 0, 'HTTP 5xx: ' + [...new Set(serverErrors)].join(', '));
  });
} finally {
  await browser.close();
  writeFileSync(path.join(root, '.local-demo/browser-results.json'), JSON.stringify(results, null, 2));
}
if (results.some(r => r.status === 'FAIL')) process.exitCode = 1;
