'use strict';
/* =====================================================================
   MẠNG: solo | local (nhiều tab cùng máy, BroadcastChannel) | online (WebSocket)
   Mọi người chơi online ở chung một phòng duy nhất (không chia mã giáo xứ), dùng chung
   đồng hồ t0 nên cùng dự một Thánh Lễ và thấy nhau.
   ===================================================================== */
const Net = (() => {
  const peers = new Map();       // id -> {name, look, x, y, rx, ry, dir, pose, area, seen, bubble, bubbleT}
  let boards = {}, mode = 'solo', me = null, bc = null, ws = null, t0 = null, offset = 0, handlers = {}, retry = 0, wantOnline = false, status = 'offline';
  const id = Math.random().toString(36).slice(2, 10);

  function emit(type, data) { (handlers[type] || []).forEach(f => f(data)); }
  function on(type, f) { (handlers[type] = handlers[type] || []).push(f); }

  function send(msg) {
    msg.id = id;
    if (mode === 'local' && bc) bc.postMessage(msg);
    else if (mode === 'online' && ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
  }
  function handle(m) {
    if (!m || m.id === id) return;
    switch (m.t) {
      case 'welcome':          // từ server
        t0 = m.t0; offset = m.now - Date.now(); status = 'online';
        boards = m.boards || {}; if (m.name && me) me.serverName = m.name;
        peers.clear(); (m.players || []).forEach(p => { const q = upsert(p); setState(q, p); });
        emit('welcome', m); break;
      case 'hello':
        upsert(m);
        if (mode === 'local') { if (m.t0 && (!t0 || m.t0 < t0)) { t0 = m.t0; emit('clock', t0); } if (!m.reply) send({ t: 'hello', reply: true, name: me.name, look: me.look, t0 }); }
        emit('join', peers.get(m.id)); break;
      case 'leave': case 'bye': { const p = peers.get(m.id); peers.delete(m.id); emit('leave', p); break; }
      case 'st': { const p = upsert(m); setState(p, m); break; }
      case 'look': { const p = peers.get(m.id); if (p && m.look) p.look = sanitizeLook(m.look); break; }
      case 'snow': emit('snow', m); break;
      case 'snowhit': if (m.to === id) emit('snowhit', peers.get(m.id)); break;
      case 'gift': if (m.to === id) emit('gift', { p: peers.get(m.id), item: m.item, coins: m.coins | 0 }); break;
      case 'lb': boards[m.g] = m.top || []; emit('lb', m); break;
      case 'emo': { const p = peers.get(m.id); if (p) { p.bubble = m.e; p.bubbleT = 3; } emit('emo', { p, e: m.e }); break; }
      case 'chat': { const p = peers.get(m.id); const text = String(m.text || '').slice(0, 120); if (p) { p.bubble = text; p.bubbleT = 5; } emit('chat', { p, text, name: p ? p.name : m.name }); break; }
      case 'peace': if (m.to === id) emit('peace', peers.get(m.id)); break;
      case 'candle': emit('candle', m); break;
      case 'bell': emit('bell', m); break;
    }
  }
  function setState(p, m) {
    if (m.x === undefined) return;
    p.rx = m.x; p.ry = m.y; p.dir = m.dir; p.pose = m.pose; p.area = m.area; p.mv = m.mv;
    p.h = typeof m.h === 'string' ? m.h : null; p.rd = typeof m.rd === 'string' ? m.rd : null; p.g = typeof m.g === 'string' ? m.g : null;
  }
  function upsert(m) {
    let p = peers.get(m.id);
    if (!p) { p = { id: m.id, name: 'Khách', look: null, x: m.x || 0, y: m.y || 0, rx: m.x || 0, ry: m.y || 0, dir: 'down', pose: 'stand', seen: 0, bubble: '', bubbleT: 0, frame: 0, animT: 0 }; peers.set(m.id, p); }
    if (m.name) p.name = String(m.name).slice(0, 16);
    if (m.look) p.look = sanitizeLook(m.look);
    if (m.x !== undefined && !p.seen) { p.x = m.x; p.y = m.y; }
    p.seen = performance.now();
    return p;
  }
  function sanitizeLook(l) {   // giữ mọi trường tuỳ chỉnh (LOOK_KEYS), chỉ nhận màu hex, số nguyên nhỏ, true/false
    const ok = c => typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c);
    const kinds = ['normal', 'aodai', 'old', 'kid'];
    const out = {};
    for (const k of LOOK_KEYS) {
      const v = l[k];
      if (typeof v === 'boolean' || ok(v)) out[k] = v;
      else if (Number.isInteger(v) && v >= 0 && v <= 31) out[k] = v;
    }
    out.kind = kinds.includes(l.kind) ? l.kind : 'normal';
    if (!ok(out.skin)) out.skin = SKINS[0];
    if (!ok(out.hair)) out.hair = HAIRS[0];
    if (!ok(out.top)) out.top = TOPS[0];
    if (!ok(out.bottom)) out.bottom = BOTTOMS[0];
    return out;
  }

  function connectLocal() {
    if (!('BroadcastChannel' in window)) { mode = 'solo'; return; }
    bc = new BroadcastChannel('giaoxu-GIAOXU'); bc.onmessage = e => handle(e.data);
    status = 'local'; send({ t: 'hello', name: me.name, look: me.look, t0 });
  }
  function wsURL() {
    const custom = (window.CHURCH_SERVER || localStorage.getItem('church.server') || '').trim();
    const base = custom || ((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    return base.replace(/^http/, 'ws').replace(/\/$/, '') + '/ws';
  }
  function connectOnline() {
    status = 'connecting';
    try { ws = new WebSocket(wsURL()); } catch (e) { fallback(); return; }
    ws.onopen = () => { retry = 0; ws.send(JSON.stringify({ t: 'hello', id, name: me.name, look: me.look })); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } handle(m); };
    ws.onclose = () => {
      status = 'offline'; peers.clear(); emit('status', status);
      if (!wantOnline) return;
      if (++retry > 4 && !t0) { fallback(); return; }
      setTimeout(() => wantOnline && connectOnline(), Math.min(8000, 800 * retry));
    };
    ws.onerror = () => { };
  }
  function fallback() { // không có server → chơi nhiều tab trên cùng máy
    wantOnline = false; mode = 'local'; emit('fallback'); connectLocal();
  }
  return {
    id, peers, on, send,
    get mode() { return mode; }, get status() { return status; }, get me() { return me; },
    get t0() { return t0; }, set t0(v) { t0 = v; }, get boards() { return boards; },
    serverNow() { return Date.now() + offset; },
    connect(m, profile, localT0) {
      mode = m; me = profile; t0 = localT0 || null;
      if (m === 'local') connectLocal();
      else if (m === 'online') { if (location.protocol === 'file:') { fallback(); return; } wantOnline = true; connectOnline(); }
    },
    state(s) { send(Object.assign({ t: 'st' }, s)); },
    hello() { send({ t: 'hello', name: me.name, look: me.look, t0 }); },
    look(l) { if (!me) return; me.look = l; send({ t: 'look', look: l }); },
    send(m) { if (mode !== 'solo') send(m); },
    score(g, s) { if (mode === 'online') send({ t: 'score', g, s }); },
    leave() { wantOnline = false; send({ t: 'bye' }); if (ws) ws.close(); if (bc) bc.close(); },
    tick(dt) {
      const now = performance.now();
      for (const [k, p] of peers) {
        if (mode === 'local' && now - p.seen > 6000) { peers.delete(k); emit('leave', p); continue; }
        const dx = p.rx - p.x, dy = p.ry - p.y, d = Math.hypot(dx, dy);
        if (d > 80) { p.x = p.rx; p.y = p.ry; } else { const k2 = Math.min(1, dt * 10); p.x += dx * k2; p.y += dy * k2; }
        p.animT += dt; if (p.mv && p.animT > .075) { p.animT = 0; p.frame = (p.frame + 1) % 8; } if (!p.mv) p.frame = 0;
        if (p.bubbleT > 0) p.bubbleT -= dt;
      }
    },
  };
})();
