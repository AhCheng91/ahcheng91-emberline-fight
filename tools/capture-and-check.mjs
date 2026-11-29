// Standard-library-only browser verification and direct, unedited dossier JPEG captures via Chrome CDP.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const port = 8157, cdp = 9337, base = `http://127.0.0.1:${port}`;
const profile = `/data/tmp/opencode/emberline-chrome-${process.pid}`;
const server = spawn(process.execPath, ['serve.ts', '--port', String(port)], { cwd: root, stdio: 'ignore' });
const browser = spawn('chromium', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', `--user-data-dir=${profile}`, `--remote-debugging-port=${cdp}`, '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let socket, nextId = 0;
const pending = new Map(), errors = [], requests = new Set();
async function endpoint() {
  for (let i = 0; i < 120; i++) {
    try { const list = await (await fetch(`http://127.0.0.1:${cdp}/json/list`)).json(); if (list[0]?.webSocketDebuggerUrl) return list[0].webSocketDebuggerUrl; } catch {}
    await sleep(100);
  }
  throw new Error('Chromium did not expose a debugging target');
}
function send(method, params = {}) {
  const id = ++nextId; socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text); return r.result?.value;
}
async function waitFor(expression) {
  for (let i = 0; i < 120; i++) { try { if (await evaluate(expression)) return; } catch {} await sleep(100); }
  throw new Error(`Browser condition timed out: ${expression}`);
}
async function press(code, key, virtual) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, windowsVirtualKeyCode: virtual });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, windowsVirtualKeyCode: virtual });
}
try {
  socket = new WebSocket(await endpoint());
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  socket.onmessage = e => {
    const message = JSON.parse(e.data);
    if (message.id) { const p = pending.get(message.id); if (p) { pending.delete(message.id); message.error ? p.reject(new Error(message.error.message)) : p.resolve(message.result); } }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args.map(a => a.value || a.description).join(' '));
    if (message.method === 'Network.requestWillBeSent') requests.add(message.params.request.url);
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  for (const [i, shot] of ['cover', 'select', 'range', 'ko'].entries()) {
    await send('Page.navigate', { url: `${base}/?shot=${shot}&seed=7` }); await waitFor(`location.search === '?shot=${shot}&seed=7' && window.__shotReady === true`);
    const info = await evaluate('window.__shotInfo()'); assert.ok(info.frame > 60); assert.deepEqual(info.errors, []); assert.ok(info.frameMs < 300, `${shot}: ${info.frameMs} ms`);
    const capture = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92, fromSurface: true });
    const bytes = Buffer.from(capture.data, 'base64'); assert.ok(bytes.length >= 60 * 1024); assert.ok(bytes.length <= 256 * 1024);
    const name = `0${i + 1}-${shot}.jpg`; writeFileSync(resolve(root, 'screenshots', name), bytes);
    console.log(`${name}: ${statSync(resolve(root, 'screenshots', name)).size} bytes ${JSON.stringify(info)}`);
  }
  for (const file of ['1-start.jpg', '2-play.jpg', '3-end.jpg']) rmSync(resolve(root, 'screenshots', file), { force: true });

  await send('Page.navigate', { url: base }); await waitFor('location.search === "" && window.__gameInfo && window.__gameInfo().screen === "title"');
  await press('Enter', 'Enter', 13); await waitFor('window.__gameInfo().screen === "select"');
  await press('Enter', 'Enter', 13); await waitFor('window.__gameInfo().phase === "fight"');
  await press('KeyG', 'g', 71); await waitFor('window.__gameInfo().fighters[1].health < 110');
  assert.equal((await evaluate('window.__gameInfo()')).fighters[1].health, 97);
  await press('KeyP', 'p', 80); await waitFor('window.__gameInfo().screen === "paused"');
  const paused = await evaluate('window.__gameInfo().frame'); await sleep(450); assert.equal(await evaluate('window.__gameInfo().frame'), paused);
  await press('KeyP', 'p', 80); await waitFor('window.__gameInfo().screen === "fight"'); await sleep(2000);
  await press('KeyJ', 'j', 74); await waitFor('window.__gameInfo().recentEvents.some(e => e.type === "whoosh" && e.owner === 1)');
  await press('KeyT', 't', 84); await waitFor('window.__gameInfo().training === true');
  await press('KeyR', 'r', 82); await waitFor('window.__gameInfo().fighters[1].health === 110');
  assert.deepEqual(await evaluate('window.__gameInfo().score'), [0, 0]);
  assert.deepEqual(errors, []);
  const external = [...requests].filter(url => !url.startsWith(base) && !url.startsWith('data:') && url !== 'about:blank');
  assert.deepEqual(external, []);
  console.log(`Browser gameplay: Enter / G heavy / P pause+resume / J alternate / T guide / R rematch clean; ${requests.size} distinct same-origin/data requests, no external requests.`);
} finally {
  socket?.close(); browser.kill(); server.kill(); await sleep(300); rmSync(profile, { recursive: true, force: true });
}
