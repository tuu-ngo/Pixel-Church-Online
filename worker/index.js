/* =====================================================================
   Máy chủ multiplayer "Christmas Day" — Cloudflare Worker + Durable Object
   Mọi người chơi chung một Durable Object duy nhất (phòng "GIAOXU"). Phòng chỉ chuyển tiếp vị trí,
   biểu cảm, tin nhắn, nến và chuông; giữ đồng hồ chung t0 để mọi người dự cùng một Thánh Lễ.
   ===================================================================== */
const MAX_PLAYERS = 80;
const ROOM = 'GIAOXU';   // giữ tên cũ để dùng lại đồng hồ và nến đã lưu
const RELAY = new Set(['st', 'emo', 'chat', 'peace', 'candle', 'bell', 'bye']);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    // /ws (bản mới) hoặc /ws/<mã> (bản cũ còn trong cache) đều vào chung một phòng
    if (/^\/ws(\/[A-Za-z0-9_-]{0,16})?$/.test(url.pathname)) {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
      const id = env.ROOMS.idFromName(ROOM);
      return env.ROOMS.get(id).fetch(req);
    }
    if (url.pathname === '/health') return new Response('ok');
    return env.ASSETS.fetch(req);   // trang tĩnh trong thư mục public/
  },
};

export class Room {
  constructor(state) {
    this.state = state;
    this.t0 = null; this.candles = {};
    state.blockConcurrencyWhile(async () => {
      this.t0 = (await state.storage.get('t0')) || null;
      this.candles = (await state.storage.get('candles')) || {};
    });
  }
  async fetch(req) {
    if (!this.t0) { this.t0 = Date.now(); await this.state.storage.put('t0', this.t0); }
    if (this.state.getWebSockets().length >= MAX_PLAYERS) return new Response('Giáo xứ đã đầy', { status: 503 });
    const pair = new WebSocketPair();
    this.state.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ id: null, name: 'Khách', look: null, last: null, chatT: 0 });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  others(ws) { return this.state.getWebSockets().filter(s => s !== ws); }
  broadcast(ws, msg) { const s = JSON.stringify(msg); for (const o of this.others(ws)) { try { o.send(s); } catch (e) { } } }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 2048) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const a = ws.deserializeAttachment() || {};
    if (m.t === 'hello') {
      a.id = String(m.id || crypto.randomUUID()).slice(0, 12);
      a.name = String(m.name || 'Khách').slice(0, 16); a.look = m.look && typeof m.look === 'object' ? m.look : null;
      ws.serializeAttachment(a);
      const players = this.others(ws).map(o => o.deserializeAttachment()).filter(p => p && p.id).map(p => Object.assign({ id: p.id, name: p.name, look: p.look }, p.last || {}));
      ws.send(JSON.stringify({ t: 'welcome', t0: this.t0, now: Date.now(), players, candles: this.candles }));
      this.broadcast(ws, { t: 'hello', id: a.id, name: a.name, look: a.look });
      return;
    }
    if (!a.id || !RELAY.has(m.t)) return;
    m.id = a.id;
    if (m.t === 'st') { a.last = { x: +m.x || 0, y: +m.y || 0, dir: m.dir, pose: m.pose, area: m.area }; ws.serializeAttachment(a); }
    if (m.t === 'chat') {
      const now = Date.now(); if (now - (a.chatT || 0) < 700) return; a.chatT = now; ws.serializeAttachment(a);
      m.text = String(m.text || '').slice(0, 120); m.name = a.name;
    }
    if (m.t === 'candle') {
      const prop = String(m.prop || '').slice(0, 16), slot = m.slot | 0;
      if (!/^candles[A-Z0-9]+$/.test(prop) || slot < 0 || slot > 11) return;
      (this.candles[prop] = this.candles[prop] || [])[slot] = +m.until || 0;
      await this.state.storage.put('candles', this.candles);
    }
    this.broadcast(ws, m);
  }
  async webSocketClose(ws) { this.leave(ws); }
  async webSocketError(ws) { this.leave(ws); }
  leave(ws) { const a = ws.deserializeAttachment(); if (a && a.id) this.broadcast(ws, { t: 'leave', id: a.id }); }
}
