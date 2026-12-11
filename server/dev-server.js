/* Máy chủ chạy thử trên máy / mạng LAN: phục vụ thư mục public/ và WebSocket /ws (một phòng chung cho mọi người).
   Cùng giao thức với Cloudflare Worker (worker/index.js); kiểm tra dữ liệu, lọc chat, bảng xếp hạng dùng chung: room-core.mjs.
   Chạy: npm install && npm run dev   →  http://localhost:8787 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = +process.env.PORT || 8787;
const ROOT = path.join(__dirname, '..', 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

import('./room-core.mjs').then(core => {
  const { MAX_PLAYERS, RELAY, cleanName, cleanChat, cleanState, allowState, cleanOther, submitScore } = core;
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

  const lobby = { t0: Date.now(), candles: {}, boards: {}, clients: new Set() };   // phòng chung duy nhất
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  server.on('upgrade', (req, sock, head) => {
    // /ws hoặc /ws/<mã> (bản cũ) đều vào chung một phòng
    if (!/^\/ws(\/[A-Za-z0-9_-]{0,16})?$/.test(new URL(req.url, 'http://x').pathname)) { sock.destroy(); return; }
    if (lobby.clients.size >= MAX_PLAYERS) { sock.destroy(); return; }
    wss.handleUpgrade(req, sock, head, ws => attach(ws, lobby));
  });
  function attach(ws, r) {
    ws.meta = { id: null, name: 'Khách', look: null, last: null };
    r.clients.add(ws);
    const others = () => [...r.clients].filter(c => c !== ws && c.readyState === 1);
    const broadcast = msg => { const s = JSON.stringify(msg); for (const o of others()) o.send(s); };
    const sendAll = msg => { const s = JSON.stringify(msg); for (const o of r.clients) if (o.readyState === 1) o.send(s); };
    ws.on('message', raw => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      const a = ws.meta;
      if (m.t === 'hello') {
        a.id = String(m.id || Math.random().toString(36).slice(2)).slice(0, 12);
        a.name = cleanName(m.name); a.look = m.look && typeof m.look === 'object' ? m.look : null;
        const players = others().map(o => o.meta).filter(p => p.id).map(p => Object.assign({ id: p.id, name: p.name, look: p.look }, p.last || {}));
        ws.send(JSON.stringify({ t: 'welcome', t0: r.t0, now: Date.now(), players, candles: r.candles, boards: r.boards, name: a.name }));
        broadcast({ t: 'hello', id: a.id, name: a.name, look: a.look });
        return;
      }
      if (!a.id || !RELAY.has(m.t)) return;
      if (m.t === 'st') {
        if (!allowState(a)) return;
        m = cleanState(m); a.last = { x: m.x, y: m.y, dir: m.dir, pose: m.pose, area: m.area, h: m.h, rd: m.rd, g: m.g };
      } else if (m.t === 'chat') {
        const text = cleanChat(m.text, a); if (text === null) return;
        m = { t: 'chat', text, name: a.name };
      } else if (m.t === 'look') {
        if (!m.look || typeof m.look !== 'object' || JSON.stringify(m.look).length > 1500) return;
        a.look = m.look; m = { t: 'look', look: m.look };
      } else if (m.t === 'candle') {
        const prop = String(m.prop || '').slice(0, 16), slot = m.slot | 0;
        if (!/^candles[A-Z0-9]+$/.test(prop) || slot < 0 || slot > 11) return;
        (r.candles[prop] = r.candles[prop] || [])[slot] = +m.until || 0;
      } else if (m.t === 'score') {
        if (submitScore(r.boards, String(m.g), a.name, m.s)) sendAll({ t: 'lb', g: String(m.g), top: r.boards[m.g] });
        return;
      } else {
        m = cleanOther(m, a); if (!m) return;
      }
      m.id = a.id;
      broadcast(m);
    });
    ws.on('close', () => { r.clients.delete(ws); if (ws.meta.id) broadcast({ t: 'leave', id: ws.meta.id }); });
  }
  server.listen(PORT, () => console.log('Christmas Day đang chạy: http://localhost:' + PORT));
});
