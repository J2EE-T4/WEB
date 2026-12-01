// Real HTTP/STOMP checks against the isolated demo stack; no service mocks.
// Run: node scripts/verify-demo.mjs [--restart-check]
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const privateDir = path.join(root, '.local-demo');
mkdirSync(privateDir, { recursive: true });
const env = Object.fromEntries(readFileSync(path.join(root, '.env.demo'), 'utf8')
  .split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(l => {
    const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1)];
  }));
const base = process.env.DEMO_URL || `http://127.0.0.1:${env.WEB_PORT || 18080}`;
if (!['127.0.0.1', 'localhost', '18.143.88.206'].includes(new URL(base).hostname)) {
  throw new Error('This script only permits the explicitly authorized demo targets.');
}
const results = [];
async function check(name, fn) {
  try { await fn(); results.push({ name, status: 'PASS' }); console.log(`PASS ${name}`); }
  catch (e) { results.push({ name, status: 'FAIL', reason: e.message }); console.log(`FAIL ${name}: ${e.message}`); }
}
async function api(route, token, method = 'GET', body, expected) {
  const form = body instanceof FormData;
  const response = await fetch(base + '/api' + route, {
    method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(!form && body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? (form ? body : JSON.stringify(body)) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, expected || (method === 'POST' && ['/auth/register', '/post', '/chat/conversations'].includes(route) ? 201 : 200),
    `${method} ${route}: HTTP ${response.status}`);
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function eventually(fn) {
  let error;
  for (let n = 0; n < 25; n++) { try { return await fn(); } catch (e) { error = e; await wait(200); } }
  throw error;
}
function stomp(token) {
  const ws = new WebSocket(base.replace(/^http/, 'ws') + '/ws/websocket');
  const frames = [];
  let pending = '';
  ws.addEventListener('message', e => {
    pending += String(e.data);
    let i;
    while ((i = pending.indexOf('\0')) >= 0) {
      const frame = pending.slice(0, i).trimStart(); pending = pending.slice(i + 1);
      const split = frame.indexOf('\n\n');
      frames.push({ command: frame.split('\n')[0],
        headers: Object.fromEntries(frame.slice(frame.indexOf('\n') + 1, split).split('\n').filter(Boolean).map(l => {
          const j = l.indexOf(':'); return [l.slice(0, j), l.slice(j + 1)];
        })), body: frame.slice(split + 2) });
    }
  });
  ws.addEventListener('error', () => {});
  const send = (command, headers = {}, body = '') => ws.send(command + '\n' +
    Object.entries(headers).map(([k,v]) => `${k}:${v}`).join('\n') + '\n\n' + body + '\0');
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('WebSocket transport timeout')), 10000);
    ws.addEventListener('open', () => { clearTimeout(timer); send('CONNECT', {
      'accept-version': '1.2', host: new URL(base).host, 'heart-beat': '0,0',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }); resolve(); });
  });
  return { ws, frames, ready, send,
    connected: async () => { await ready; await eventually(() => assert(frames.some(f => f.command === 'CONNECTED'), 'STOMP CONNECTED missing')); },
    subscribe: async destination => { const id = randomBytes(4).toString('hex'); send('SUBSCRIBE', { id, destination });
      // Spring's simple broker does not implement receipts. Delivery assertions
      // below verify that subscriptions actually work.
      await wait(250); assert(!frames.some(f => f.command === 'ERROR'), 'SUBSCRIBE rejected'); },
    close: () => { try { ws.close(); } catch { /* closed */ } },
  };
}
function message(client, predicate) {
  return client.frames.filter(f => f.command === 'MESSAGE').map(f => { try { return JSON.parse(f.body); } catch { return {}; } }).find(predicate);
}

const statePath = path.join(privateDir, 'state.json');
let state;
if (process.argv.includes('--restart-check')) {
  state = JSON.parse(readFileSync(statePath, 'utf8'));
  await check('restart: auth/profile/post/comment/friendship/chat/notification persisted', async () => {
    const a = await api('/auth/login', null, 'POST', { email: state.a.email, password: state.password });
    const b = await api('/auth/login', null, 'POST', { email: state.b.email, password: state.password });
    assert.equal((await api('/profile/me', a.token)).bio, 'Local demo verified');
    const detail = await api('/post/' + state.postId, a.token);
    assert(detail.comments.some(c => c.content === 'Demo comment'));
    assert.equal(detail.likeCount, 1);
    assert((await api('/friends/list', a.token)).some(f => f.id === b.userId));
    assert((await api(`/chat/conversations/${state.conversationId}/messages`, a.token)).some(m => m.content === 'Demo persistent message'));
    assert((await api('/notification', a.token)).some(n => n.type === 'LIKE' && n.referenceId === state.postId));
    if (state.imagePostId) assert((await api('/post/' + state.imagePostId, a.token)).medias.length > 0);
    const ca = stomp(a.token); const cb = stomp(b.token);
    try {
      await ca.connected(); await cb.connected(); await cb.subscribe('/user/queue/messages');
      ca.send('SEND', { destination: '/app/chat.send', 'content-type': 'application/json' }, JSON.stringify({ receiverId: b.userId, content: 'After restart' }));
      await eventually(() => assert(message(cb, m => m.content === 'After restart'), 'post-restart personal queue missing'));
    } finally { ca.close(); cb.close(); }
  });
} else {
  const suffix = Date.now().toString(36);
  const password = randomBytes(18).toString('hex') + '!aA9';
  state = { password };
  await check('auth: register/login/refresh + admin role enforcement', async () => {
    for (const key of ['a', 'b', 'c']) state[key] = await api('/auth/register', null, 'POST', {
      username: `demo_${key}_${suffix}`, email: `demo_${key}_${suffix}@example.test`, password, displayName: `Demo ${key}`,
    });
    const login = await api('/auth/login', null, 'POST', { email: state.a.email, password });
    state.a = { ...login };
    const refreshed = await api('/auth/refresh', null, 'POST', { refreshToken: login.refreshToken });
    state.a.token = refreshed.accessToken;
    state.admin = await api('/auth/login', null, 'POST', { email: 'admin@interacthub.com', password: env.ADMIN_PASSWORD });
    await api('/admin/moderation/reported-posts', state.a.token, 'GET', null, 403);
    await api('/profile/me', null, 'GET', null, 401);
  });
  if (state.a && state.b && state.c) {
    const a = state.a.token, b = state.b.token;
    await check('profile: read/update', async () => {
      const p = await api('/profile/me', a, 'PUT', { displayName: 'Demo Alice', bio: 'Local demo verified' });
      assert.equal(p.bio, 'Local demo verified');
      assert.equal((await api('/profile/' + state.a.userId, b)).displayName, 'Demo Alice');
    });
    await check('post: create text + feed + detail', async () => {
      const body = new FormData(); body.append('content', 'Local demo #verification');
      const p = await api('/post', a, 'POST', body); state.postId = p.id;
      assert((await api('/post/feed', b)).data.some(p => p.id === state.postId));
      assert.equal((await api('/post/' + state.postId, a)).content, 'Local demo #verification');
    });
    await check('home: trending hashtags from real Redis', async () => {
      const tags = await api('/hashtag/trending', a);
      assert(tags.includes('verification'));
    });
    const cloudReady = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].every(k => env[k]?.trim());
    if (cloudReady) await check('image: real Cloudinary upload/read', async () => {
      const form = new FormData(); form.append('content', 'Real image verification');
      const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jhHkAAAAASUVORK5CYII=', 'base64');
      form.append('files', new Blob([png], { type: 'image/png' }), 'demo.png');
      const p = await api('/post', a, 'POST', form); assert(p.medias[0].url.startsWith('https://'));
      state.imagePostId = p.id;
      const image = await fetch(p.medias[0].url, { signal: AbortSignal.timeout(15000) }); assert(image.ok);
    }); else {
      const reason = 'Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET';
      results.push({ name: 'image: real Cloudinary upload/read', status: 'BLOCKED', reason }); console.log(`BLOCKED ${reason}`);
    }
    await check('friend: request/accept/list', async () => {
      await api('/friends/request/' + state.b.userId, a, 'POST');
      assert((await api('/friends/requests', b)).some(f => f.id === state.a.userId));
      await api('/friends/accept/' + state.a.userId, b, 'POST');
      assert((await api('/friends/list', a)).some(f => f.id === state.b.userId));
    });
    await check('WebSocket: missing/invalid JWT rejected', async () => {
      for (const token of [null, 'invalid']) {
        const c = stomp(token);
        try { await c.ready; await eventually(() => assert(c.frames.some(f => f.command === 'ERROR'), 'unauthenticated STOMP was not rejected'));
          assert(!c.frames.some(f => f.command === 'CONNECTED')); } finally { c.close(); }
      }
    });
    await check('chat: private queues, history, typing/read and notifications via real Redis', async () => {
      const conv = await api('/chat/conversations', a, 'POST', { otherUserId: state.b.userId }, 200);
      state.conversationId = conv.id;
      const ca = stomp(a), cb = stomp(b);
      try {
        await ca.connected(); await cb.connected();
        await ca.subscribe('/user/queue/notifications'); await cb.subscribe('/user/queue/messages');
        await cb.subscribe('/topic/conversation/' + conv.id + '/typing');
        await ca.subscribe('/topic/conversation/' + conv.id + '/read');
        ca.send('SEND', { destination: '/app/chat.send', 'content-type': 'application/json' }, JSON.stringify({ receiverId: state.b.userId, content: 'Demo persistent message' }));
        await eventually(() => assert(message(cb, m => m.content === 'Demo persistent message'), 'private chat queue missing'));
        ca.send('SEND', { destination: '/app/chat.typing', 'content-type': 'application/json' }, JSON.stringify({ conversationId: conv.id }));
        await eventually(() => assert(message(cb, m => m.typing === true), 'typing missing'));
        cb.send('SEND', { destination: '/app/chat.read', 'content-type': 'application/json' }, JSON.stringify({ conversationId: conv.id }));
        await eventually(() => assert(message(ca, m => m.readByUserId === state.b.userId), 'read signal missing'));
        assert((await api(`/chat/conversations/${conv.id}/messages`, a)).some(m => m.content === 'Demo persistent message'));
        await api('/interaction/like', b, 'POST', { postId: state.postId, userId: state.b.userId });
        await eventually(() => assert(message(ca, n => n.type === 'LIKE' && n.referenceId === state.postId), 'Redis stream LIKE notification missing'));
        await api('/comments', b, 'POST', { postId: state.postId, content: 'Demo comment' }, 201);
        await eventually(() => assert(message(ca, n => n.type === 'COMMENT'), 'COMMENT notification missing'));
        assert((await api('/notification', a)).some(n => n.type === 'LIKE'));
      } finally { ca.close(); cb.close(); }
    });
    if (state.conversationId) {
      await check('WebSocket authorization: outsider cannot subscribe, type or forge broker messages', async () => {
        for (const [cmd, dest, body] of [
          ['SUBSCRIBE', '/topic/conversation/' + state.conversationId, ''],
          ['SEND', '/app/chat.typing', JSON.stringify({ conversationId: state.conversationId })],
          ['SEND', '/topic/conversation/' + state.conversationId, '{}'],
          ['SUBSCRIBE', '/queue/messages', ''],
        ]) {
          const c = stomp(state.c.token);
          try { await c.connected(); c.send(cmd, { id: 'forbidden', destination: dest, 'content-type': 'application/json' }, body);
            await eventually(() => assert(c.frames.some(f => f.command === 'ERROR'), 'unauthorized ' + cmd + ' accepted')); } finally { c.close(); }
        }
        await api(`/chat/conversations/${state.conversationId}/messages`, state.c.token, 'GET', null, 401);
      });
    }
    await check('report/admin: list/detail/clear/delete + blacklist threshold', async () => {
      const form = new FormData(); form.append('content', 'Disposable moderation demo');
      const p = await api('/post', a, 'POST', form);
      for (let n = 0; n < 5; n++) await api(`/post/${p.id}/report`, b, 'POST', { reason: 'Demo report' });
      const reports = await api('/admin/moderation/reported-posts', state.admin.token);
      const row = reports.find(r => r.postId === p.id); assert(row); assert.equal(row.reportCount, 5); assert.equal(row.blacklisted ?? row.isBlacklisted, true);
      assert(!(await api('/post/feed', a)).data.some(x => x.id === p.id));
      assert.equal((await api(`/admin/moderation/posts/${p.id}/reports`, state.admin.token)).length, 5);
      await api(`/admin/moderation/posts/${p.id}/reports`, state.admin.token, 'DELETE');
      assert((await api('/post/feed', a)).data.some(x => x.id === p.id));
      await api(`/post/${p.id}/report`, b, 'POST', { reason: 'Demo deletion' });
      await api(`/admin/moderation/posts/${p.id}/approve`, state.admin.token, 'POST');
      await api('/post/' + p.id, a, 'GET', null, 404);
    });
    await check('logout: HTTP and new STOMP connection reject revoked token', async () => {
      const token = state.c.token; await api('/auth/logout', token, 'POST');
      await api('/profile/me', token, 'GET', null, 401);
      const c = stomp(token);
      try { await c.ready; await eventually(() => assert(c.frames.some(f => f.command === 'ERROR'), 'revoked STOMP token accepted')); } finally { c.close(); }
    });
    writeFileSync(statePath, JSON.stringify(state), { mode: 0o600 });
  }
}
const output = process.argv.includes('--restart-check') ? 'restart-results.json' : 'verification-results.json';
writeFileSync(path.join(privateDir, output), JSON.stringify({ time: new Date().toISOString(), base, results }, null, 2));
if (results.some(r => r.status === 'FAIL')) process.exitCode = 1;
