// Capture a screenshot from the already-open game tab (no navigation).
// Usage: node cap.mjs <url-substring> <out.jpg>
import { writeFileSync } from 'node:fs';

const [match, out] = process.argv.slice(2);
if (!match || !out) {
  console.error('usage: node cap.mjs <url-substring> <out.jpg>');
  process.exit(2);
}
const list = await (await fetch('http://localhost:9222/json/list')).json();
const target = list.find((t) => t.type === 'page' && t.url.includes(match));
if (!target) {
  console.error('no page target matching', match);
  process.exit(2);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const errors = [];
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
await new Promise((resolve) => {
  ws.onopen = resolve;
  setTimeout(resolve, 5000);
});
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg.result ?? msg.error);
    pending.delete(msg.id);
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    errors.push('EXCEPTION: ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 600));
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    errors.push('CONSOLE.ERROR: ' + msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 500));
  }
};
await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

let ready = false;
for (let i = 0; i < 40; i++) {
  await new Promise((r) => setTimeout(r, 500));
  const res = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
  if (res?.result?.value === true) {
    ready = true;
    break;
  }
}
console.log('shotReady:', ready);
if (!ready) {
  const res = await send('Runtime.evaluate', { expression: 'document.title + " :: " + (document.body ? document.body.innerText.slice(0, 200) : "no body")', returnByValue: true });
  console.log('page says:', res?.result?.value);
}
await new Promise((r) => setTimeout(r, 400));
const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
if (shot?.data) {
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log('saved', out);
} else {
  console.error('no screenshot data:', JSON.stringify(shot).slice(0, 300));
}
console.log('errors:', errors.length ? errors.join('\n') : 'none');
process.exit(0);
