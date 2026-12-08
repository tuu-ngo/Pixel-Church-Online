/* Máy chủ chạy thử trên máy / mạng LAN: phục vụ thư mục public/ và WebSocket /ws/<mã giáo xứ>.
   Cùng giao thức với Cloudflare Worker (worker/index.js).
   Chạy: npm install && npm run dev   →  http://localhost:8787 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = +process.env.PORT || 8787;
const ROOT = path.join(__dirname, '..', 'public');
const MAX_PLAYERS = 40;
const RELAY = new Set(['st', 'emo', 'chat', 'peace', 'candle', 'bell', 'bye']);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/health') { res.end('ok'); return; }
  let file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

const rooms = new Map();   // mã → { t0, candles, clients:Set }
function room(code) {
  let r = rooms.get(code);
  if (!r) { r = { t0: Date.now(), candles: {}, clients: new Set() }; rooms.set(code, r); }
  return r;
}
const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
server.on('upgrade', (req, sock, head) => {
  const m = new URL(req.url, 'http://x').pathname.match(/^\/ws\/([A-Za-z0-9_-]{1,16})$/);
  if (!m) { sock.destroy(); return; }
  const r = room(m[1].toUpperCase());
  if (r.clients.size >= MAX_PLAYERS) { sock.destroy(); return; }
  wss.handleUpgrade(req, sock, head, ws => attach(ws, r));
});
function attach(ws, r) {
  ws.meta = { id: null, name: 'Khách', look: null, last: null, chatT: 0 };
  r.clients.add(ws);
  const others = () => [...r.clients].filter(c => c !== ws && c.readyState === 1);
  const broadcast = msg => { const s = JSON.stringify(msg); for (const o of others()) o.send(s); };
  ws.on('message', raw => {
    let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
    const a = ws.meta;
    if (m.t === 'hello') {
      a.id = String(m.id || Math.random().toString(36).slice(2)).slice(0, 12);
      a.name = String(m.name || 'Khách').slice(0, 16); a.look = m.look && typeof m.look === 'object' ? m.look : null;
      const players = others().map(o => o.meta).filter(p => p.id).map(p => Object.assign({ id: p.id, name: p.name, look: p.look }, p.last || {}));
      ws.send(JSON.stringify({ t: 'welcome', t0: r.t0, now: Date.now(), players, candles: r.candles }));
      broadcast({ t: 'hello', id: a.id, name: a.name, look: a.look });
      return;
    }
    if (!a.id || !RELAY.has(m.t)) return;
    m.id = a.id;
    if (m.t === 'st') a.last = { x: +m.x || 0, y: +m.y || 0, dir: m.dir, pose: m.pose, area: m.area };
    if (m.t === 'chat') { const now = Date.now(); if (now - a.chatT < 700) return; a.chatT = now; m.text = String(m.text || '').slice(0, 120); m.name = a.name; }
    if (m.t === 'candle') {
      const prop = String(m.prop || '').slice(0, 16), slot = m.slot | 0;
      if (!/^candles[A-Z0-9]+$/.test(prop) || slot < 0 || slot > 11) return;
      (r.candles[prop] = r.candles[prop] || [])[slot] = +m.until || 0;
    }
    broadcast(m);
  });
  ws.on('close', () => { r.clients.delete(ws); if (ws.meta.id) broadcast({ t: 'leave', id: ws.meta.id }); });
}
server.listen(PORT, () => console.log('Đi Lễ đang chạy: http://localhost:' + PORT));
