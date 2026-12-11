'use strict';
/* =====================================================================
   KHU TRÒ CHƠI (phía đông chợ Giáng Sinh)
   10 mini-game chơi miễn phí, thưởng đồng vàng theo điểm (ARCADE trong data.js).
   Khung chung: đếm ngược, điểm, đồng hồ, mạng, chữ nổi, hạt, rung màn hình, màn kết quả.
   Mỗi trò là { limit?, init(st), tick(st, dt), draw(st, g), key?(st, k), tap?(st, x, y), coins(st) }.
   Màn vẽ logic 240×135 (canvas 960×540, phóng 4 lần).
   ===================================================================== */
const AW = 240, AH = 135;
const AX = { L: ['arrowleft', 'a'], R: ['arrowright', 'd'], U: ['arrowup', 'w'], D: ['arrowdown', 's'], JUMP: [' ', 'arrowup', 'w', 'e', 'enter'] };
const isHeld = (st, list) => list.some(k => st.held[k]);
const rr = (a, b) => a + Math.random() * (b - a);
const pickA = a => a[Math.random() * a.length | 0];
const aclamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- tiện ích vẽ ---------- */
const LIGHT_SH = 'rgba(255,255,255,.75)';   // bóng chữ cho nền sáng
function atx(g, s, x, y, c = '#f4efe6', size = 10, al = 'center', sh = 'rgba(13,11,18,.85)') {
  g.font = size + 'px VT323, monospace'; g.textAlign = al;
  g.fillStyle = sh; g.fillText(s, x + 1, y + 1); g.fillStyle = c; g.fillText(s, x, y); g.textAlign = 'left';
}
const _mixC = new Map();
function amix(a, b, t) {
  const key = a + b + t.toFixed(2); let v = _mixC.get(key); if (v) return v;
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b);
  v = 'rgb(' + A.map((q, i) => Math.round(q + (B[i] - q) * t)).join(',') + ')'; _mixC.set(key, v); return v;
}
function asky(g, c1, c2, y0 = 0, y1 = AH) { const n = 12, h = (y1 - y0) / n; for (let i = 0; i < n; i++) { g.fillStyle = amix(c1, c2, i / (n - 1)); g.fillRect(0, Math.floor(y0 + i * h), AW, Math.ceil(h) + 1); } }
function acoin(g, x, y, r = 3) { disc(g, '#8a6420', x, y, r); disc(g, '#ffd84a', x, y, r - 1); rect(g, '#fff3b0', x - 1, y - r + 1, 1, 2); }
function aicon(g, id, x, y, s = 1) { g.drawImage(itemIcon(id), Math.round(x - 6 * s), Math.round(y - 6 * s), 12 * s, 12 * s); }
function aheart(g, x, y, on) { const c = on ? '#ff5a6a' : '#4a3a50'; rect(g, c, x, y, 2, 2); rect(g, c, x + 3, y, 2, 2); rect(g, c, x - 1, y + 1, 7, 2); rect(g, c, x, y + 3, 5, 1); rect(g, c, x + 1, y + 4, 3, 1); rect(g, c, x + 2, y + 5, 1, 1); }
function asnow(st, g, dt, n = 36, vy = 12) {
  if (!st.snow) st.snow = Array.from({ length: n }, () => ({ x: Math.random() * AW, y: Math.random() * AH, s: Math.random() < .3 ? 2 : 1, p: Math.random() * 6 }));
  g.fillStyle = 'rgba(244,248,252,.85)';
  for (const f of st.snow) { f.y += (vy + f.s * 6) * dt; f.x += Math.sin(st.t * 1.3 + f.p) * 6 * dt; if (f.y > AH) { f.y = -2; f.x = Math.random() * AW; } g.fillRect(f.x | 0, f.y | 0, f.s, f.s); }
}
function apop(st, x, y, s, c = '#ffd84a') { st.pops.push({ x, y, s, c, t: .9 }); }
function aburst(st, x, y, c, n = 10) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = rr(20, 70); st.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, t: rr(.3, .7), c }); } }
function aend(st, msg) { if (st.over) return; st.over = true; st.endMsg = msg; SFX.chime(); }
/* điều khiển ngang: phím trái/phải hoặc kéo chuột/ngón tay */
function axisX(st, cur, speed, dt) {
  const kd = (isHeld(st, AX.R) ? 1 : 0) - (isHeld(st, AX.L) ? 1 : 0);
  if (kd) { st.usePtr = false; return cur + kd * speed * dt; }
  if (st.ptr.moved) { st.usePtr = true; st.ptr.moved = false; }
  if (st.usePtr) return cur + aclamp(st.ptr.x - cur, -speed * 1.5 * dt, speed * 1.5 * dt);
  return cur;
}

/* ---------- khung chung ---------- */
/* main.js bọc trong IIFE nên truyền vào những gì khung chung cần: { MG, modal, toast, save, setBubble, esc, $, P (getter), hud() } */
function installArcade(E) {
const { MG, modal, toast, save, setBubble, esc, $ } = E;
function arcadeOpen(def) {
  const best = (E.P.arcade && E.P.arcade[def.id]) || 0, got = (E.P.daily && E.P.daily.arcade) || 0;
  modal.show('🎮 ' + def.name, '<p>' + esc(def.desc) + '</p><p class="dim">Điều khiển: ' + def.hint + '</p>' +
    '<p>Kỷ lục của bạn: <b>' + best + '</b> điểm · thưởng tới <b>' + fmtMoney(def.max) + '</b> mỗi lượt.</p>' +
    (got >= ARCADE_CAP ? '<p class="dim">Hôm nay bạn đã nhận đủ ' + fmtMoney(ARCADE_CAP) + ' ở khu trò chơi. Chơi tiếp vẫn được, nhưng thưởng chỉ còn 1/3.</p>' : '<p class="dim">Hôm nay đã nhận ' + got + '/' + ARCADE_CAP + ' đồng vàng thưởng đủ.</p>'),
    [{ label: '▶ Chơi ngay (miễn phí)', fn: () => arcadePlay(def) }, { label: 'Để sau' }]);
}
function arcadePlay(def) {
  const G = ARC_GAMES[def.id];
  MG.open('arcade'); MG.gameId = def.id; MG.held = {}; MG.ptr = { x: AW / 2, y: AH / 2, down: false, moved: false };
  const oc = $('ovCv'), g = oc.getContext('2d'); oc.width = 960; oc.height = 540; g.setTransform(4, 0, 0, 4, 0, 0); g.imageSmoothingEnabled = false;
  $('ovTitle').textContent = def.name; $('ovSub').textContent = def.desc;
  $('ovHint').innerHTML = def.hint + ' · <span class="key">Esc</span> dừng'; $('ovText').textContent = '';
  const st = { t: 0, score: 0, ready: 1.8, over: false, endT: 0, fx: [], pops: [], shake: 0, def, held: MG.held, ptr: MG.ptr, limit: G.limit || 0 };
  G.init(st);
  MG.onKey = k => { if (st.ready > 0 || st.over) return; if (G.key) G.key(st, k); };
  MG.onTap = (x, y) => { if (st.ready > 0 || st.over) return; if (G.tap) G.tap(st, x, y); else if (G.key) G.key(st, ' '); };
  MG.finish = aborted => {
    MG.close(); MG.tick = null;
    if (aborted) { toast('Bạn dừng trò chơi giữa chừng.'); return; }
    arcadeResult(def, st, G.coins(st));
  };
  MG.tick = dt => {
    dt = Math.min(dt, .05);
    if (st.ready > 0) st.ready -= dt;
    else if (!st.over) { st.t += dt; G.tick(st, dt); if (st.limit && st.t >= st.limit) aend(st, 'Hết giờ!'); }
    else st.endT += dt;
    if (st.shake > 0) st.shake -= dt;
    const sx = st.shake > 0 ? rr(-2, 2) : 0, sy = st.shake > 0 ? rr(-2, 2) : 0;
    g.setTransform(4, 0, 0, 4, sx * 4, sy * 4);
    G.draw(st, g, dt);
    g.setTransform(4, 0, 0, 4, 0, 0);
    arcHud(st, g, dt);
    if (st.over && st.endT > 1.6) MG.finish(false);
  };
}
function arcHud(st, g, dt) {
  for (let i = st.fx.length - 1; i >= 0; i--) { const f = st.fx[i]; f.t -= dt; if (f.t <= 0) { st.fx.splice(i, 1); continue; } f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 120 * dt; rect(g, f.c, f.x, f.y, 2, 2); }
  for (let i = st.pops.length - 1; i >= 0; i--) { const p = st.pops[i]; p.t -= dt; if (p.t <= 0) { st.pops.splice(i, 1); continue; } p.y -= 18 * dt; atx(g, p.s, p.x, p.y, p.c, 10); }
  g.fillStyle = 'rgba(13,11,18,.62)'; g.fillRect(0, 0, AW, 12);
  atx(g, 'Điểm ' + st.score, 4, 9, '#ffd84a', 10, 'left');
  if (st.limit) { const left = Math.max(0, Math.ceil(st.limit - st.t)); atx(g, 'Còn ' + left + 's', AW - 4, 9, left <= 5 ? '#ff8a8a' : '#cfe8ff', 10, 'right'); }
  if (st.lives !== undefined) for (let i = 0; i < st.maxLives; i++) aheart(g, AW / 2 + 22 + i * 9, 3, i < st.lives);
  if (st.info) atx(g, st.info, st.lives !== undefined ? AW / 2 - 16 : AW / 2, 9, '#d8d2e6');
  if (st.ready > 0) {
    g.fillStyle = 'rgba(13,11,18,.45)'; g.fillRect(0, 50, AW, 34);
    atx(g, st.ready > .6 ? 'Sẵn sàng…' : 'Bắt đầu!', AW / 2, 72, '#ffd84a', 20);
  }
  if (st.over) {
    g.fillStyle = 'rgba(13,11,18,.6)'; g.fillRect(0, 46, AW, 42);
    atx(g, st.endMsg || 'Xong!', AW / 2, 66, '#ffd84a', 18); atx(g, st.score + ' điểm', AW / 2, 80, '#f4efe6', 12);
  }
}
function arcadeResult(def, st, coins) {
  E.P.arcade = E.P.arcade || {};
  const prev = E.P.arcade[def.id] || 0, rec = st.score > prev && st.score > 0;
  if (rec) E.P.arcade[def.id] = st.score;
  if (st.score > 0) Net.score(def.id, st.score);
  coins = aclamp(Math.floor(coins), 0, def.max);
  const got = E.P.daily.arcade || 0;
  const full = Math.max(0, Math.min(coins, ARCADE_CAP - got)), pay = full + Math.ceil((coins - full) / 3);
  E.P.money += pay; E.P.daily.arcade = got + pay; E.P.daily.arcadeN = (E.P.daily.arcadeN || 0) + 1;
  if (pay) SFX.coin(); if (rec) setBubble('🏆 Kỷ lục mới!', 3);
  save(); E.hud();
  modal.show('🎮 ' + def.name, '<p style="font-size:1.3em">' + st.score + ' điểm' + (rec ? ' · <b>🏆 kỷ lục mới!</b>' : ' · kỷ lục ' + Math.max(prev, st.score)) + '</p>' +
    '<p>Phần thưởng: <b>🪙 +' + pay + ' đồng vàng</b>' + (pay < coins ? ' <span class="dim">(quá mức thưởng hôm nay nên còn 1/3)</span>' : '') + '</p>' +
    '<p class="dim">Bạn đang có ' + fmtMoney(E.P.money) + '. Ra chợ tiêu thôi!</p>',
    [{ label: '↻ Chơi lại', fn: () => arcadePlay(def) }, { label: 'Thôi, đi chơi chợ' }]);
}
function arcadeBoardDialog() {
  const A = E.P.arcade || {}, got = (E.P.daily && E.P.daily.arcade) || 0, B = Net.boards || {}, online = Net.mode === 'online' && Net.status === 'online';
  const me = (Net.me && Net.me.serverName) || E.P.name;
  const top = d => { const L = B[d.id] || []; if (!L.length) return '<span class="dim">chưa có ai</span>'; const i = L.findIndex(e => e.n === me); return esc(L[0].n) + ' <b>' + L[0].s + '</b>' + (i > 0 ? ' <span class="dim">· bạn hạng ' + (i + 1) + '</span>' : i === 0 ? ' 👑' : ''); };
  const rows = ARCADE.map(d => '<tr data-g="' + d.id + '" style="cursor:pointer"><td>' + esc(d.name) + '</td><td style="text-align:right"><b>' + (A[d.id] || 0) + '</b></td>' + (online ? '<td style="text-align:right">' + top(d) + '</td>' : '') + '</tr>').join('');
  modal.show('🏆 Bảng kỷ lục khu trò chơi', (online ? '<p>Kỷ lục của bạn và người đứng đầu cả giáo xứ. Bấm vào một trò để xem top 10.</p>' : '<p>Kỷ lục của bạn ở từng trò (chơi online để thi với cả giáo xứ):</p>') +
    '<table style="width:100%"><tr class="dim"><td>Trò</td><td style="text-align:right">Bạn</td>' + (online ? '<td style="text-align:right">Giáo xứ</td>' : '') + '</tr>' + rows + '</table>' +
    '<p class="dim">Hôm nay đã nhận ' + got + ' đồng vàng từ khu trò chơi (thưởng đủ tới ' + ARCADE_CAP + ', sau đó còn 1/3).</p>', [{ label: 'Đóng' }]);
  if (online) document.querySelectorAll('#mBody tr[data-g]').forEach(tr => tr.onclick = () => topDialog(ARCADE.find(d => d.id === tr.dataset.g)));
}
function topDialog(d) {
  const L = (Net.boards || {})[d.id] || [], me = (Net.me && Net.me.serverName) || E.P.name;
  modal.show('🏆 ' + d.name + ' — top 10 giáo xứ', L.length ? '<table style="width:100%">' + L.map((e, i) => '<tr' + (e.n === me ? ' style="color:var(--accent)"' : '') + '><td>' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : (i + 1) + '.') + ' ' + esc(e.n) + '</td><td style="text-align:right"><b>' + e.s + '</b></td></tr>').join('') + '</table>' : '<p>Chưa có ai ghi điểm. Hãy là người đầu tiên!</p>', [{ label: '← Bảng kỷ lục', fn: () => arcadeBoardDialog() }, { label: 'Đóng' }]);
}
/* chuột / chạm trên khung trò chơi */
(function () {
  const cv = $('ovCv');
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * AW, (e.clientY - r.top) / r.height * AH]; };
  cv.addEventListener('pointerdown', e => { if (!MG.ptr) return; const [x, y] = pos(e); Object.assign(MG.ptr, { x, y, down: true, moved: true }); if (MG.onTap) MG.onTap(x, y); e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (!MG.ptr) return; const [x, y] = pos(e); MG.ptr.x = x; MG.ptr.y = y; MG.ptr.moved = true; });
  addEventListener('pointerup', () => { if (MG.ptr) MG.ptr.down = false; });
  const close0 = MG.close;
  MG.close = function () { this.gameId = null; this.held = null; this.ptr = null; this.onTap = null; close0.call(this); };
})();
return { open: arcadeOpen, board: arcadeBoardDialog, play: arcadePlay };
}

/* =====================================================================
   CÁC TRÒ CHƠI
   ===================================================================== */
const ARC_GAMES = {};

/* 1. Bắt quà: hứng quà rơi bằng giỏ, tránh than */
ARC_GAMES.catch = {
  limit: 40,
  init(st) { st.bx = AW / 2; st.items = []; st.spawn = .5; st.sleighX = -30; },
  tick(st, dt) {
    st.bx = aclamp(axisX(st, st.bx, 170, dt), 14, AW - 14);
    st.sleighX += 70 * dt; if (st.sleighX > AW + 40) st.sleighX = -40;
    st.spawn -= dt;
    if (st.spawn <= 0) {
      st.spawn = Math.max(.3, .85 - st.t * .012);
      const r = Math.random(), kind = r < .12 ? 'star' : r < .34 ? 'coal' : 'gift';
      st.items.push({ kind, id: kind === 'gift' ? pickA(['gift', 'teddy', 'cane', 'orn', 'jbell', 'stocking', 'gingerman']) : kind, x: rr(12, AW - 12), y: 10, vy: rr(36, 52) + st.t * 1.3 + (kind === 'star' ? 18 : 0), w: rr(-2, 2) });
    }
    for (let i = st.items.length - 1; i >= 0; i--) {
      const it = st.items[i]; it.y += it.vy * dt; it.x += Math.sin(st.t * 3 + it.w) * it.w * dt * 6;
      if (it.y >= 108 && it.y <= 120 && Math.abs(it.x - st.bx) < 15) {
        st.items.splice(i, 1);
        if (it.kind === 'coal') { st.score = Math.max(0, st.score - 2); st.shake = .25; apop(st, it.x, 104, '-2', '#ff8a8a'); SFX.tone(140, .2, { type: 'square', vol: .04 }); }
        else { const v = it.kind === 'star' ? 3 : 1; st.score += v; apop(st, it.x, 104, '+' + v); aburst(st, it.x, 110, it.kind === 'star' ? '#ffd84a' : '#ff9ac0', 6); SFX.tone(it.kind === 'star' ? 880 : 620 + Math.random() * 120, .1, { type: 'triangle', vol: .05 }); }
      } else if (it.y > AH + 8) st.items.splice(i, 1);
    }
  },
  draw(st, g, dt) {
    asky(g, '#101a3a', '#3a3a6a', 0, 124);
    disc(g, '#f4efd0', 206, 26, 9); disc(g, '#101a3a', 210, 23, 8);
    for (let i = 0; i < 9; i++) { const hx = i * 30 - 6, hh = 18 + (i * 7 % 13); rect(g, '#1a1830', hx, 124 - hh, 26, hh); rect(g, '#ffd27a', hx + 6, 124 - hh + 6, 3, 3); rect(g, '#ffd27a', hx + 16, 124 - hh + 6, 3, 3); }
    // xe tuần lộc bay ngang trên trời
    const sx = st.sleighX, sy = 22 + Math.sin(st.t * 2) * 3;
    rect(g, '#8a5a32', sx + 18, sy + 2, 6, 3); rect(g, '#8a5a32', sx + 26, sy + 2, 6, 3); rect(g, '#e83a3a', sx + 31, sy + 1, 1, 1);
    rect(g, '#c8352e', sx, sy, 14, 5); rect(g, '#ffd84a', sx, sy + 5, 15, 1); rect(g, '#e83a3a', sx + 4, sy - 3, 4, 3);
    asnow(st, g, dt, 30, 10);
    rect(g, '#e6eef4', 0, 124, AW, 11); rect(g, '#ffffff', 0, 124, AW, 2);
    for (const it of st.items) {
      if (it.kind === 'coal') { disc(g, '#1a1420', it.x, it.y, 5); disc(g, '#3a3440', it.x - 1, it.y - 1, 2); }
      else if (it.kind === 'star') { starPx(g, it.x, it.y, 6, '#c8a020'); starPx(g, it.x, it.y, 5, '#ffd84a', '#fff3b0'); }
      else aicon(g, it.id, it.x, it.y);
    }
    // giỏ mây
    const x = Math.round(st.bx);
    rect(g, '#5a3a20', x - 15, 110, 30, 12); rect(g, '#a8733f', x - 14, 111, 28, 10);
    for (let i = -12; i < 14; i += 4) rect(g, '#8a5a32', x + i, 111, 2, 10);
    rect(g, '#c8352e', x - 15, 109, 30, 2); rect(g, '#3f9a4a', x - 3, 108, 6, 2);
  },
  coins: st => st.score / 4,
};

/* 2. Gõ người tuyết: 3×3 ụ tuyết, người tuyết nhô lên, đừng gõ ông Noel */
const WHACK_KEYS = ['q', 'w', 'e', 'a', 's', 'd', 'z', 'x', 'c'], WHACK_NUM = ['7', '8', '9', '4', '5', '6', '1', '2', '3'];
ARC_GAMES.whack = {
  limit: 35,
  init(st) { st.holes = Array.from({ length: 9 }, (_, i) => ({ x: 64 + (i % 3) * 56, y: 50 + (i / 3 | 0) * 33, kind: null, up: 0, h: 0, bonk: 0 })); st.spawn = .4; },
  hit(st, i) {
    const h = st.holes[i]; if (!h) return;
    if (h.kind && h.h > .35) {
      if (h.kind === 'santa') { st.score = Math.max(0, st.score - 3); st.shake = .3; apop(st, h.x, h.y - 18, 'Ối! -3', '#ff8a8a'); SFX.tone(160, .25, { type: 'square', vol: .05 }); }
      else { const v = h.kind === 'gold' ? 3 : 1; st.score += v; apop(st, h.x, h.y - 18, '+' + v); aburst(st, h.x, h.y - 8, h.kind === 'gold' ? '#ffd84a' : '#f4f8fc', 8); SFX.tone(700 + Math.random() * 200, .08, { type: 'square', vol: .04 }); }
      h.kind = null; h.up = 0; h.bonk = .25;
    } else { h.bonk = .15; SFX.tone(240, .05, { type: 'triangle', vol: .02 }); }
  },
  key(st, k) { let i = WHACK_KEYS.indexOf(k); if (i < 0) i = WHACK_NUM.indexOf(k); if (i >= 0) this.hit(st, i); },
  tap(st, x, y) { let best = -1, bd = 22; st.holes.forEach((h, i) => { const d = Math.hypot(h.x - x, h.y - 8 - y); if (d < bd) { bd = d; best = i; } }); if (best >= 0) this.hit(st, best); },
  tick(st, dt) {
    st.spawn -= dt;
    if (st.spawn <= 0) {
      st.spawn = Math.max(.32, .8 - st.t * .012);
      const free = st.holes.filter(h => !h.kind && h.h <= 0);
      if (free.length) { const h = pickA(free), r = Math.random(); h.kind = r < .16 ? 'santa' : r < .26 ? 'gold' : 'snow'; h.up = Math.max(.6, 1.25 - st.t * .016) * (h.kind === 'gold' ? .7 : 1); }
    }
    for (const h of st.holes) {
      if (h.bonk > 0) h.bonk -= dt;
      if (h.kind) { h.up -= dt; h.h = Math.min(1, h.h + dt * 7); if (h.up <= 0) h.kind = null; }
      else h.h = Math.max(0, h.h - dt * 7);
    }
  },
  draw(st, g) {
    asky(g, '#9fc8e8', '#e8f2fa', 0, AH);
    for (let i = 0; i < 6; i++) disc(g, '#ffffff', 20 + i * 44, 18 + (i % 2) * 4, 8, 1.6);
    st.holes.forEach((h, i) => {
      // nhân vật nhô lên (vẽ trước, ụ tuyết che phần dưới)
      const show = h.h, yy = h.y - show * 13;
      if (show > 0) {
        g.save(); g.beginPath(); g.rect(h.x - 18, h.y - 32, 36, 32); g.clip();
        if (h.kind === 'santa' || (!h.kind && h.prev === 'santa')) {
          disc(g, '#c8352e', h.x, yy + 8, 8); disc(g, '#f0d6b4', h.x, yy - 2, 5); disc(g, '#ffffff', h.x, yy + 3, 5);
          rect(g, '#c8352e', h.x - 5, yy - 9, 10, 4); rect(g, '#ffffff', h.x - 6, yy - 6, 12, 2); rect(g, '#ffffff', h.x + 4, yy - 11, 2, 2);
          rect(g, '#1a1420', h.x - 3, yy - 3, 1, 1); rect(g, '#1a1420', h.x + 2, yy - 3, 1, 1);
        } else {
          const gold = h.kind === 'gold';
          disc(g, gold ? '#e8c45a' : '#d8e4f0', h.x, yy + 8, 8); disc(g, gold ? '#ffe680' : '#ffffff', h.x - 1, yy + 7, 7);
          disc(g, gold ? '#e8c45a' : '#d8e4f0', h.x, yy - 3, 6); disc(g, gold ? '#ffe680' : '#ffffff', h.x - 1, yy - 4, 5);
          rect(g, '#1a1420', h.x - 5, yy - 11, 10, 2); rect(g, '#2b2b33', h.x - 3, yy - 15, 6, 4);
          rect(g, '#1a1420', h.x - 3, yy - 5, 1, 1); rect(g, '#1a1420', h.x + 2, yy - 5, 1, 1); rect(g, '#ff8a2a', h.x, yy - 3, 3, 1);
          rect(g, '#c8352e', h.x - 6, yy + 1, 12, 2);
        }
        g.restore();
      }
      if (h.kind) h.prev = h.kind;
      // ụ tuyết
      disc(g, '#3a4658', h.x, h.y - 1, 3, 3.6);   // miệng hố
      disc(g, '#b8c8d8', h.x, h.y + 4, 6, 3); disc(g, '#e6eef4', h.x, h.y + 3, 5, 3); rect(g, '#ffffff', h.x - 10, h.y + 1, 20, 1);
      if (h.bonk > 0) { starPx(g, h.x + 9, h.y - 22, 3, '#ffd84a'); }
      atx(g, WHACK_KEYS[i].toUpperCase(), h.x, h.y + 15, '#4a5a70', 9, 'center', LIGHT_SH);
    });
  },
  coins: st => st.score / 2,
};

/* 3. Lật thẻ trí nhớ 4×4 */
ARC_GAMES.memory = {
  limit: 60,
  init(st) {
    const pool = ['gift', 'teddy', 'jbell', 'orn', 'cane', 'stocking', 'star', 'snowmanplush', 'gingerman', 'cocoa', 'angel', 'reindeer'].sort(() => Math.random() - .5).slice(0, 8);
    st.cards = pool.concat(pool).sort(() => Math.random() - .5).map(id => ({ id, open: false, done: false, flip: 0 }));
    st.cur = 0; st.sel = []; st.wait = 0; st.pairs = 0; st.miss = 0;
  },
  pos: i => [63 + (i % 4) * 38, 24 + (i / 4 | 0) * 28],
  flip(st, i) {
    const c = st.cards[i]; if (!c || c.open || c.done || st.wait > 0 || st.sel.length >= 2) return;
    c.open = true; st.sel.push(i); SFX.tone(520, .06, { type: 'triangle', vol: .04 });
    if (st.sel.length === 2) {
      const [a, b] = st.sel.map(j => st.cards[j]);
      if (a.id === b.id) {
        a.done = b.done = true; st.sel = []; st.pairs++; st.score += 10; const [x, y] = this.pos(i); apop(st, x + 12, y, '+10'); aburst(st, x + 12, y + 12, '#ffd84a', 8); SFX.chime();
        if (st.pairs === 8) { const bonus = Math.ceil(st.limit - st.t); st.score += bonus; st.timeLeft = bonus; aend(st, 'Hoàn thành! +' + bonus); }
      } else { st.wait = .75; st.miss++; }
    }
  },
  key(st, k) {
    if (AX.L.includes(k)) st.cur = (st.cur + 15) % 16; else if (AX.R.includes(k)) st.cur = (st.cur + 1) % 16;
    else if (AX.U.includes(k)) st.cur = (st.cur + 12) % 16; else if (AX.D.includes(k)) st.cur = (st.cur + 4) % 16;
    else if (k === ' ' || k === 'enter' || k === 'e') this.flip(st, st.cur);
  },
  tap(st, x, y) { for (let i = 0; i < 16; i++) { const [cx, cy] = this.pos(i); if (x >= cx && x < cx + 24 && y >= cy && y < cy + 26) { st.cur = i; this.flip(st, i); } } },
  tick(st, dt) {
    if (st.wait > 0) { st.wait -= dt; if (st.wait <= 0) { st.sel.forEach(j => st.cards[j].open = false); st.sel = []; } }
    for (const c of st.cards) c.flip += ((c.open || c.done ? 1 : 0) - c.flip) * Math.min(1, dt * 12);
    st.info = 'Cặp ' + st.pairs + '/8';
  },
  draw(st, g) {
    asky(g, '#3a1e2e', '#5a2a3a', 0, AH);
    for (let i = 0; i < 14; i++) rect(g, 'rgba(255,220,160,.12)', (i * 37) % AW, 14 + (i * 23) % 120, 2, 2);
    st.cards.forEach((c, i) => {
      const [x, y] = this.pos(i), f = c.flip, w = Math.max(1, Math.round(24 * Math.abs(Math.cos(f * Math.PI)))), ox = x + (24 - w) / 2, face = f > .5;
      rect(g, '#1a1420', ox - 1, y - 1, w + 2, 28);
      if (face) { rect(g, c.done ? '#fff3c8' : '#f7f3ea', ox, y, w, 26); if (w > 14) aicon(g, c.id, x + 12, y + 13); if (c.done) rect(g, '#ffd84a', ox, y + 24, w, 2); }
      else { rect(g, '#a8262c', ox, y, w, 26); rect(g, '#c8352e', ox + 1, y + 1, Math.max(0, w - 2), 24); if (w > 10) { starPx(g, x + 12, y + 13, 4, '#ffd84a', '#fff3b0'); rect(g, '#e8c45a', ox + 2, y + 2, Math.max(0, w - 4), 1); rect(g, '#e8c45a', ox + 2, y + 23, Math.max(0, w - 4), 1); } }
      if (i === st.cur) { g.strokeStyle = '#5be08a'; g.lineWidth = 1; g.strokeRect(x - 2.5, y - 2.5, 29, 31); }
    });
  },
  coins: st => st.pairs + (st.timeLeft ? st.timeLeft / 5 : 0),
};

/* 4. Ném tuyết: người bánh gừng nhô lên sau hàng rào, chim cổ đỏ bay ngang */
ARC_GAMES.snowball = {
  limit: 35,
  init(st) { st.cx = AW / 2; st.cy = 70; st.slots = [36, 78, 120, 162, 204].map(x => ({ x, kind: null, up: 0, h: 0 })); st.balls = []; st.reload = 0; st.spawn = .4; st.bird = null; st.birdT = 6; },
  throw(st) {
    if (st.reload > 0) return; st.reload = .28;
    st.balls.push({ sx: AW / 2, sy: AH + 4, tx: st.cx, ty: st.cy, t: 0 }); SFX.tone(380, .06, { type: 'triangle', vol: .04 });
  },
  key(st, k) { if (k === ' ' || k === 'e' || k === 'enter') this.throw(st); },
  tap(st, x, y) { st.cx = x; st.cy = y; st.usePtr = true; this.throw(st); },
  tick(st, dt) {
    const kx = (isHeld(st, AX.R) ? 1 : 0) - (isHeld(st, AX.L) ? 1 : 0), ky = (isHeld(st, AX.D) ? 1 : 0) - (isHeld(st, AX.U) ? 1 : 0);
    if (kx || ky) { st.usePtr = false; st.cx += kx * 150 * dt; st.cy += ky * 150 * dt; }
    else { if (st.ptr.moved) { st.usePtr = true; st.ptr.moved = false; } if (st.usePtr) { st.cx = st.ptr.x; st.cy = st.ptr.y; } }
    st.cx = aclamp(st.cx, 6, AW - 6); st.cy = aclamp(st.cy, 18, 120);
    if (st.reload > 0) st.reload -= dt;
    st.spawn -= dt;
    if (st.spawn <= 0) {
      st.spawn = Math.max(.35, .9 - st.t * .014);
      const free = st.slots.filter(s => !s.kind && s.h <= 0);
      if (free.length) { const s = pickA(free); s.kind = Math.random() < .2 ? 'gold' : 'ginger'; s.up = Math.max(.7, 1.5 - st.t * .02) * (s.kind === 'gold' ? .7 : 1); }
    }
    for (const s of st.slots) { if (s.kind) { s.up -= dt; s.h = Math.min(1, s.h + dt * 6); if (s.up <= 0) s.kind = null; } else s.h = Math.max(0, s.h - dt * 6); }
    st.birdT -= dt;
    if (!st.bird && st.birdT <= 0) { const dir = Math.random() < .5 ? 1 : -1; st.bird = { x: dir > 0 ? -10 : AW + 10, y: rr(26, 44), vx: dir * rr(60, 85) }; st.birdT = rr(5, 9); }
    if (st.bird) { st.bird.x += st.bird.vx * dt; if (st.bird.x < -14 || st.bird.x > AW + 14) st.bird = null; }
    for (let i = st.balls.length - 1; i >= 0; i--) {
      const b = st.balls[i]; b.t += dt * 4;
      if (b.t >= 1) {
        st.balls.splice(i, 1); let hit = false;
        if (st.bird && Math.hypot(st.bird.x - b.tx, st.bird.y - b.ty) < 9) { st.score += 3; apop(st, st.bird.x, st.bird.y - 6, '+3'); aburst(st, st.bird.x, st.bird.y, '#ff5a5a', 8); st.bird = null; hit = true; }
        else for (const s of st.slots) if (s.kind && s.h > .5 && Math.abs(s.x - b.tx) < 11 && b.ty > 66 && b.ty < 96) { const v = s.kind === 'gold' ? 2 : 1; st.score += v; apop(st, s.x, 66, '+' + v); aburst(st, s.x, 80, '#f4f8fc', 8); s.kind = null; hit = true; break; }
        if (hit) SFX.tone(760, .08, { type: 'square', vol: .04 }); else { aburst(st, b.tx, b.ty, '#e6eef4', 5); SFX.tone(200, .05, { type: 'triangle', vol: .02 }); }
      }
    }
  },
  draw(st, g) {
    asky(g, '#1e2e5a', '#6a7aa8', 0, 100);
    for (let i = 0; i < 6; i++) { const hx = i * 44 - 4; rect(g, '#2a2a48', hx, 54, 38, 46); rect(g, '#3a3a5a', hx - 2, 50, 42, 5); rect(g, '#ffd27a', hx + 8, 64, 5, 6); rect(g, '#ffd27a', hx + 24, 64, 5, 6); rect(g, '#f4f8fc', hx - 2, 49, 42, 2); }
    if (st.bird) { const b = st.bird; g.save(); g.translate(b.x, b.y); if (b.vx < 0) g.scale(-1, 1); disc(g, '#6e4426', 0, 0, 4); disc(g, '#e83a3a', 1, 1, 2); rect(g, '#1a1420', 2, -2, 1, 1); rect(g, '#ffb02a', 4, -1, 2, 1); rect(g, '#5a3a20', -3, -4 + (Math.sin(st.t * 20) > 0 ? 0 : 3), 4, 2); g.restore(); }
    // người bánh gừng nhô lên sau hàng rào
    for (const s of st.slots) if (s.h > 0) { g.save(); g.beginPath(); g.rect(s.x - 14, 50, 28, 46); g.clip(); aicon(g, s.kind === 'gold' || s.prev === 'gold' ? 'star' : 'gingerman', s.x, 96 - s.h * 22, 2); g.restore(); if (s.kind) s.prev = s.kind; }
    // hàng rào gỗ phủ tuyết
    rect(g, '#5a3a20', 0, 92, AW, 4); for (let x = 2; x < AW; x += 12) { rect(g, '#8a5a32', x, 86, 8, 18); rect(g, '#a8733f', x, 86, 2, 18); rect(g, '#f4f8fc', x, 85, 8, 2); }
    rect(g, '#e6eef4', 0, 104, AW, 31); rect(g, '#ffffff', 0, 104, AW, 2);
    for (const b of st.balls) { const x = b.sx + (b.tx - b.sx) * b.t, y = b.sy + (b.ty - b.sy) * b.t - Math.sin(b.t * Math.PI) * 18, r = Math.max(1, 4 - b.t * 2.5); disc(g, '#c8d4e4', x, y, r); disc(g, '#ffffff', x - .5, y - .5, Math.max(0, r - 1)); }
    // tâm ngắm
    const cx = Math.round(st.cx), cy = Math.round(st.cy), cc = st.reload > 0 ? '#9a93ab' : '#ff5a5a';
    rect(g, cc, cx - 6, cy, 4, 1); rect(g, cc, cx + 3, cy, 4, 1); rect(g, cc, cx, cy - 6, 1, 4); rect(g, cc, cx, cy + 3, 1, 4); rect(g, '#ffffff', cx, cy, 1, 1);
  },
  coins: st => st.score / 2,
};

/* 5. Tuần lộc vượt rào: chạy vô tận, nhảy qua chướng ngại, ăn đồng vàng */
ARC_GAMES.runner = {
  limit: 60,
  init(st) { st.y = 0; st.vy = 0; st.onG = true; st.hold = 0; st.speed = 95; st.dist = 0; st.obs = []; st.coinsA = []; st.gap = 1.2; st.lives = 3; st.maxLives = 3; st.inv = 0; st.bonus = 0; },
  jump(st) { if (!st.onG) return; st.vy = -175; st.onG = false; st.hold = 0; SFX.tone(520, .08, { type: 'triangle', vol: .04 }); },
  key(st, k) { if (AX.JUMP.includes(k)) this.jump(st); },
  tap(st) { this.jump(st); },
  tick(st, dt) {
    st.speed = Math.min(230, 95 + st.t * 2.6); st.dist += st.speed * dt;
    const holding = isHeld(st, AX.JUMP) || st.ptr.down;
    if (!st.onG) { st.hold += dt; const grav = holding && st.vy < 0 && st.hold < .26 ? 260 : 620; st.vy += grav * dt; st.y += st.vy * dt; if (st.y >= 0) { st.y = 0; st.vy = 0; st.onG = true; } }
    st.gap -= dt;
    if (st.gap <= 0) {
      const r = Math.random(), kind = r < .45 ? 'snowman' : r < .8 ? 'fence' : 'double';
      st.obs.push({ x: AW + 10, kind, w: kind === 'fence' ? 18 : kind === 'double' ? 22 : 11, h: kind === 'fence' ? 12 : 17 });
      if (Math.random() < .6) { const n = 3, cy = rr(-46, -30); for (let i = 0; i < n; i++) st.coinsA.push({ x: AW + 40 + i * 12, y: cy }); }
      st.gap = rr(.9, 1.6) * Math.max(.6, 110 / st.speed) + .25;
    }
    const mv = st.speed * dt;
    for (const o of st.obs) o.x -= mv; st.obs = st.obs.filter(o => o.x > -30);
    for (const c of st.coinsA) c.x -= mv; st.coinsA = st.coinsA.filter(c => c.x > -10 && !c.got);
    if (st.inv > 0) st.inv -= dt;
    const px = 40, top = st.y - 16;
    for (const o of st.obs) if (st.inv <= 0 && o.x < px + 8 && o.x + o.w > px - 8 && st.y > -o.h + 2) {
      st.lives--; st.inv = 1.1; st.shake = .3; SFX.tone(150, .25, { type: 'square', vol: .05 }); apop(st, px, 80, 'Ối!', '#ff8a8a');
      if (st.lives <= 0) aend(st, 'Tuần lộc mệt rồi!');
    }
    for (const c of st.coinsA) if (Math.abs(c.x - px) < 9 && c.y > top - 4 && c.y < st.y + 2) { c.got = true; st.bonus += 5; apop(st, c.x, 106 + c.y - 10, '+5'); SFX.tone(990, .06, { type: 'square', vol: .03 }); }
    st.score = Math.floor(st.dist / 40) + st.bonus;
  },
  draw(st, g) {
    asky(g, '#2a3a6a', '#c8a0b8', 0, 110);
    const sc = st.dist;
    for (let i = 0; i < 5; i++) { const mx = ((i * 70 - sc * .1) % 350 + 350) % 350 - 60; g.fillStyle = '#5a6a98'; g.beginPath(); g.moveTo(mx, 110); g.lineTo(mx + 40, 62); g.lineTo(mx + 80, 110); g.fill(); g.fillStyle = '#e6eef4'; g.beginPath(); g.moveTo(mx + 30, 74); g.lineTo(mx + 40, 62); g.lineTo(mx + 50, 74); g.fill(); }
    for (let i = 0; i < 9; i++) { const tx0 = ((i * 34 - sc * .35) % 300 + 300) % 300 - 30; g.fillStyle = '#2c4a3a'; g.beginPath(); g.moveTo(tx0, 110); g.lineTo(tx0 + 7, 88); g.lineTo(tx0 + 14, 110); g.fill(); }
    rect(g, '#e6eef4', 0, 110, AW, 25); rect(g, '#ffffff', 0, 110, AW, 2);
    for (let i = 0; i < 12; i++) rect(g, '#c8d4e4', ((i * 23 - sc) % AW + AW) % AW, 118 + (i % 3) * 5, 6, 1);
    const G0 = 110;
    for (const o of st.obs) {
      if (o.kind === 'fence') { rect(g, '#8a5a32', o.x, G0 - 12, 3, 12); rect(g, '#8a5a32', o.x + 15, G0 - 12, 3, 12); rect(g, '#a8733f', o.x, G0 - 10, 18, 3); rect(g, '#a8733f', o.x, G0 - 5, 18, 3); rect(g, '#f4f8fc', o.x, G0 - 11, 18, 1); }
      else { const n = o.kind === 'double' ? 2 : 1; for (let k = 0; k < n; k++) { const x = o.x + 5 + k * 11; disc(g, '#ffffff', x, G0 - 5, 5); disc(g, '#ffffff', x, G0 - 13, 4); rect(g, '#1a1420', x - 2, G0 - 14, 1, 1); rect(g, '#1a1420', x + 1, G0 - 14, 1, 1); rect(g, '#ff8a2a', x, G0 - 13, 2, 1); rect(g, '#c8352e', x - 3, G0 - 10, 7, 1); } }
    }
    for (const c of st.coinsA) acoin(g, c.x, G0 + c.y);
    // tuần lộc
    if (!(st.inv > 0 && Math.sin(st.t * 30) > 0)) {
      const x = 40, y = G0 + Math.round(st.y), ph = st.onG ? Math.sin(st.dist * .12) : .6;
      const legs = [[-6, ph], [-3, -ph], [3, ph], [6, -ph]];
      for (const [lx, p] of legs) rect(g, '#5a3a20', x + lx + Math.round(p * 1.5), y - 5, 2, 5);
      rect(g, '#8a5a32', x - 8, y - 11, 17, 7); rect(g, '#a8733f', x - 8, y - 11, 17, 2); rect(g, '#f4e8d0', x - 5, y - 6, 10, 1);
      rect(g, '#8a5a32', x + 7, y - 16, 4, 7); rect(g, '#8a5a32', x + 9, y - 18, 6, 5); rect(g, '#1a1420', x + 12, y - 17, 1, 1); rect(g, '#ff3a3a', x + 15, y - 16, 2, 2);
      rect(g, '#d8b880', x + 8, y - 23, 1, 5); rect(g, '#d8b880', x + 6, y - 23, 3, 1); rect(g, '#d8b880', x + 12, y - 23, 1, 5); rect(g, '#d8b880', x + 12, y - 23, 3, 1);
      rect(g, '#c8352e', x + 6, y - 12, 4, 2); rect(g, '#ffd84a', x + 7, y - 10, 2, 2);
      rect(g, '#f4e8d0', x - 10, y - 11, 2, 2);
    }
    st.info = Math.floor(st.dist / 40) + ' m';
  },
  coins: st => st.score / 18,
};

/* 6. Xếp tháp hộp quà */
const STACK_C = ['#c8352e', '#3f9a4a', '#2f7ab0', '#e8a030', '#7a4fc0', '#d84a8a'];
ARC_GAMES.stack = {
  init(st) { st.layers = [{ x: 85, w: 70 }]; st.cur = { x: 0, w: 70, dir: 1 }; st.cut = []; st.cam = 0; st.perf = 0; st.speed = 75; },
  drop(st) {
    const top = st.layers[st.layers.length - 1], c = st.cur;
    let off = c.x - top.x;
    if (Math.abs(off) <= 2) { off = 0; c.x = top.x; st.perf++; st.score += 2; apop(st, 120, 40, 'Khít! +2'); SFX.chime(); }
    const l = Math.max(c.x, top.x), r = Math.min(c.x + c.w, top.x + top.w), w = r - l;
    if (w <= 0) { st.cut.push({ x: c.x, w: c.w, y: st.layers.length, vy: 0, dy: 0, c: STACK_C[st.layers.length % 6] }); aend(st, 'Đổ tháp rồi!'); st.shake = .3; return; }
    if (off) { const cx = off > 0 ? r : c.x, cw = c.w - w; st.cut.push({ x: cx, w: cw, y: st.layers.length, vy: 0, dy: 0, c: STACK_C[st.layers.length % 6] }); SFX.tone(420 + st.layers.length * 12, .08, { type: 'triangle', vol: .04 }); }
    st.layers.push({ x: l, w }); st.score += 1;
    st.speed = Math.min(170, 75 + st.layers.length * 5);
    st.cur = { x: st.layers.length % 2 ? -w : AW, w, dir: st.layers.length % 2 ? 1 : -1 };
  },
  key(st, k) { if (k === ' ' || k === 'enter' || k === 'e' || k === 'arrowdown') this.drop(st); },
  tap(st) { this.drop(st); },
  tick(st, dt) {
    const c = st.cur; c.x += c.dir * st.speed * dt;
    if (c.x > AW - c.w + 20) { c.x = AW - c.w + 20; c.dir = -1; } if (c.x < -20) { c.x = -20; c.dir = 1; }
    const want = Math.max(0, (st.layers.length - 9) * 9); st.cam += (want - st.cam) * Math.min(1, dt * 5);
    for (const p of st.cut) { p.vy += 300 * dt; p.dy += p.vy * dt; }
    st.cut = st.cut.filter(p => p.dy < 200);
    st.info = 'Tầng ' + (st.layers.length - 1);
  },
  draw(st, g) {
    asky(g, '#1a2448', '#4a3a6a', 0, AH);
    for (let i = 0; i < 20; i++) rect(g, '#f4efe6', (i * 53) % AW, (i * 29 + st.cam * .3) % 110 + 12, 1, 1);
    const base = 128 + st.cam, yOf = i => base - i * 9;
    rect(g, '#e6eef4', 0, base + 1, AW, 20);
    const box = (x, w, y, c) => { const R2 = R(c); rect(g, '#1a1420', x - 1, y - 1, w + 2, 10); rect(g, R2.b, x, y, w, 8); rect(g, R2.h, x, y, w, 1); rect(g, R2.s, x, y + 7, w, 1); if (w > 6) { rect(g, '#ffd84a', x + Math.floor(w / 2) - 1, y, 2, 8); } };
    st.layers.forEach((l, i) => box(l.x, l.w, yOf(i), i === 0 ? '#8a5a32' : STACK_C[i % 6]));
    for (const p of st.cut) box(p.x, p.w, yOf(p.y) + p.dy, p.c);
    if (!st.over) { const n = st.layers.length; box(st.cur.x, st.cur.w, yOf(n), STACK_C[n % 6]); rect(g, 'rgba(255,255,255,.18)', st.cur.x, yOf(n) + 9, st.cur.w, base - yOf(n) - 9); }
  },
  coins: st => st.score * .8,
};

/* 7. Chuông nhớ nhạc: nhắc lại chuỗi chuông dài dần */
const BELL_C = ['#e83a3a', '#3f9a4a', '#2f7ab0', '#e8b030'], BELL_F = [523.25, 659.25, 783.99, 1046.5], BELL_K = [['d', '1', 'arrowleft'], ['f', '2', 'arrowup'], ['j', '3', 'arrowdown'], ['k', '4', 'arrowright']];
ARC_GAMES.simon = {
  init(st) { st.seq = [Math.random() * 4 | 0]; st.phase = 'show'; st.i = 0; st.pt = .6; st.lit = -1; st.litT = 0; st.idle = 0; },
  ring(st, b) { st.lit = b; st.litT = .3; SFX.tone(BELL_F[b], .45, { type: 'triangle', vol: .07 }); SFX.tone(BELL_F[b] * 2, .25, { type: 'sine', vol: .02 }); },
  press(st, b) {
    if (st.phase !== 'input') return;
    this.ring(st, b); st.idle = 0;
    if (b !== st.seq[st.i]) { st.shake = .3; SFX.tone(130, .4, { type: 'square', vol: .05 }); aend(st, 'Sai nốt rồi!'); return; }
    st.i++;
    if (st.i >= st.seq.length) { st.score = st.seq.length; apop(st, 120, 34, 'Đúng ' + st.seq.length + ' nốt!'); st.seq.push(Math.random() * 4 | 0); st.phase = 'show'; st.i = 0; st.pt = 1; }
  },
  key(st, k) { const b = BELL_K.findIndex(a => a.includes(k)); if (b >= 0) this.press(st, b); },
  tap(st, x, y) { const b = aclamp(Math.floor(x / 60), 0, 3); this.press(st, b); },
  tick(st, dt) {
    if (st.litT > 0) { st.litT -= dt; if (st.litT <= 0) st.lit = -1; }
    if (st.phase === 'show') {
      st.pt -= dt;
      if (st.pt <= 0) { if (st.i < st.seq.length) { this.ring(st, st.seq[st.i]); st.i++; st.pt = Math.max(.32, .6 - st.seq.length * .02); } else { st.phase = 'input'; st.i = 0; st.idle = 0; } }
      st.info = 'Nghe kỹ…';
    } else { st.idle += dt; if (st.idle > 6) aend(st, 'Quên mất rồi…'); st.info = 'Đến lượt bạn: ' + st.i + '/' + st.seq.length; }
  },
  draw(st, g) {
    asky(g, '#2a1e3a', '#4a2e3a', 0, AH);
    rect(g, '#5e3b1f', 10, 30, 220, 4); rect(g, '#8a5a32', 10, 30, 220, 1);
    for (let b = 0; b < 4; b++) {
      const cx = 30 + b * 60, on = st.lit === b, sw = on ? Math.sin(st.t * 30) * 3 : 0, c = R(BELL_C[b]);
      g.save(); g.translate(cx, 34); g.rotate(sw * .05);
      rect(g, '#5a3a20', -1, 0, 2, 10);
      g.fillStyle = '#1a1420'; g.beginPath(); g.moveTo(-9, 12); g.lineTo(9, 12); g.lineTo(17, 46); g.lineTo(-17, 46); g.fill();
      g.fillStyle = on ? c.h : c.b; g.beginPath(); g.moveTo(-8, 13); g.lineTo(8, 13); g.lineTo(15, 45); g.lineTo(-15, 45); g.fill();
      disc(g, on ? c.h : c.b, 0, 14, 8); rect(g, c.s, -17, 44, 34, 4); rect(g, '#fff3c8', -5, 18, 2, 18);
      disc(g, '#3a2418', sw * 2, 50, 3);
      g.restore();
      if (on) { g.fillStyle = 'rgba(255,240,180,.25)'; g.fillRect(cx - 24, 28, 48, 60); }
      atx(g, BELL_K[b][0].toUpperCase(), cx, 104, st.phase === 'input' ? '#ffd84a' : '#6a6280', 14);
    }
  },
  coins: st => st.score * 1.2,
};

/* 8. Câu cá trên băng: chờ phao chìm, giật cần, giữ dây căng trong vùng xanh */
const FISH_T = [{ n: 'Cá nhỏ', v: 1, w: 55, p: .9, c: '#9fb8c8' }, { n: 'Cá vừa', v: 2, w: 28, p: 1.3, c: '#7aa0b8' }, { n: 'Cá to', v: 4, w: 13, p: 1.8, c: '#5a8098' }, { n: 'Cá vàng', v: 6, w: 4, p: 2.2, c: '#ffd84a' }];
ARC_GAMES.fish = {
  limit: 60,
  init(st) { st.phase = 'wait'; st.wt = rr(1.5, 3.5); st.tension = .4; st.prog = 0; st.fish = null; st.caught = []; st.msg = ''; st.msgT = 0; },
  say(st, m) { st.msg = m; st.msgT = 1.4; },
  key(st, k) {
    if (k !== ' ' && k !== 'enter' && k !== 'e') return;
    if (st.phase === 'wait') { st.wt = rr(2, 3.5); this.say(st, 'Vội quá, cá sợ bơi mất!'); SFX.tone(220, .1, { type: 'triangle', vol: .03 }); }
    else if (st.phase === 'bite') {
      let r = Math.random() * 100, f = FISH_T[0]; for (const t of FISH_T) { if (r < t.w) { f = t; break; } r -= t.w; }
      st.fish = f; st.phase = 'reel'; st.tension = .5; st.prog = .1; SFX.tone(660, .1, { type: 'square', vol: .04 });
    }
  },
  tap(st) { this.key(st, ' '); },
  tick(st, dt) {
    if (st.msgT > 0) st.msgT -= dt;
    if (st.phase === 'wait') { st.wt -= dt; if (st.wt <= 0) { st.phase = 'bite'; st.bt = Math.max(.45, .75 - st.caught.length * .04); SFX.tone(880, .06, { type: 'sine', vol: .05 }); } }
    else if (st.phase === 'bite') { st.bt -= dt; if (st.bt <= 0) { st.phase = 'wait'; st.wt = rr(1.5, 3.5); this.say(st, 'Cá ăn mồi mất rồi…'); } }
    else if (st.phase === 'reel') {
      const f = st.fish, holding = isHeld(st, [' ', 'enter', 'e']) || st.ptr.down;
      const pull = (Math.sin(st.t * 2.3 * f.p) + Math.sin(st.t * 5.1) * .5) * .35 * f.p;
      st.tension += ((holding ? .75 : -.65) + pull) * dt;
      st.tension = aclamp(st.tension, 0, 1.05);
      const inZone = st.tension > .35 && st.tension < .75;
      st.prog += (inZone ? .32 / f.p : st.tension <= .35 ? -.08 : 0) * dt;
      if (st.tension >= 1) { st.phase = 'wait'; st.wt = rr(1.5, 3); st.shake = .3; this.say(st, 'Đứt dây! ' + f.n + ' thoát mất'); SFX.tone(140, .3, { type: 'square', vol: .05 }); }
      else if (st.prog <= 0) { st.phase = 'wait'; st.wt = rr(1.5, 3); this.say(st, f.n + ' giãy thoát rồi'); }
      else if (st.prog >= 1) { st.caught.push(f); st.score += f.v; st.phase = 'wait'; st.wt = rr(1.5, 3.5); this.say(st, 'Câu được ' + f.n.toLowerCase() + '! +' + f.v); apop(st, 120, 50, '+' + f.v); aburst(st, 120, 70, f.c, 12); SFX.chime(); }
    }
    st.info = 'Đã câu ' + st.caught.length + ' con';
  },
  draw(st, g) {
    asky(g, '#8ab0d0', '#d8e8f4', 0, 50);
    for (let i = 0; i < 8; i++) { const x = i * 34; g.fillStyle = '#3a5a4a'; g.beginPath(); g.moveTo(x, 50); g.lineTo(x + 8, 30); g.lineTo(x + 16, 50); g.fill(); rect(g, '#f4f8fc', x + 6, 34, 4, 2); }
    rect(g, '#d8e8f4', 0, 50, AW, 85); for (let i = 0; i < 16; i++) rect(g, '#c0d4e4', (i * 47) % AW, 56 + (i * 13) % 70, 14, 1);
    // hố băng
    disc(g, '#8aa8c0', 120, 84, 18, 1.4); disc(g, '#1a3a5a', 120, 84, 15, 1.4); disc(g, '#2a5a7a', 118, 82, 10, 1.4);
    const bob = st.phase === 'bite' ? 3 + Math.sin(st.t * 40) : st.phase === 'reel' ? 4 : Math.sin(st.t * 3) * .8;
    g.strokeStyle = '#f4efe6'; g.lineWidth = .5; g.beginPath(); g.moveTo(40, 20); g.quadraticCurveTo(90, st.phase === 'reel' ? 40 + (1 - st.tension) * 30 : 50, 120, 82 + bob); g.stroke();
    rect(g, '#6e4426', 18, 20, 24, 2); rect(g, '#8a5a32', 18, 20, 24, 1);
    disc(g, '#e83a3a', 120, 82 + bob, 2); rect(g, '#ffffff', 119, 80 + bob, 2, 1);
    if (st.phase === 'bite') { atx(g, '!', 120, 66, '#ff5a5a', 20); for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(120, 85, 4 + i * 4 + (st.t * 20 % 4), 2 + i * 2, 0, 0, Math.PI * 2); g.stroke(); } }
    if (st.phase === 'reel') {
      const x0 = 200, y0 = 30, h = 90;
      rect(g, '#1a1420', x0 - 1, y0 - 1, 12, h + 2); rect(g, '#3a3450', x0, y0, 10, h);
      rect(g, '#3f9a4a', x0, y0 + h * (1 - .75), 10, h * .4);
      rect(g, '#ffd84a', x0 - 3, y0 + h * (1 - Math.min(1, st.tension)) - 1, 16, 2);
      rect(g, '#1a1420', 20, 124, 82, 6); rect(g, '#58a6ff', 21, 125, 80 * aclamp(st.prog, 0, 1), 4);
      atx(g, 'Kéo lên', 61, 121, '#2a4a6a', 9, 'center', LIGHT_SH); atx(g, 'Độ căng', 205, 26, '#2a4a6a', 9, 'center', LIGHT_SH);
      atx(g, st.tension > .75 ? 'Thả bớt!' : st.tension < .35 ? 'Giữ để kéo!' : 'Tốt lắm!', 120, 120, st.tension > .75 ? '#ff8a8a' : '#5be08a', 10);
    } else if (st.phase === 'wait') atx(g, 'Chờ phao chìm…', 120, 122, '#4a6a88', 10, 'center', LIGHT_SH);
    st.caught.slice(-8).forEach((f, i) => { const x = 10 + i * 12; rect(g, f.c, x, 40, 8, 4); rect(g, f.c, x + 8, 39, 2, 6); rect(g, '#1a1420', x + 1, 41, 1, 1); });
    if (st.msgT > 0) atx(g, st.msg, 120, 112, '#a8262c', 11, 'center', LIGHT_SH);
  },
  coins: st => st.score,
};

/* 9. Xe trượt né cây: nhìn từ trên xuống, dốc tuyết trôi lên */
ARC_GAMES.sled = {
  limit: 45,
  init(st) { st.x = AW / 2; st.speed = 80; st.objs = []; st.spawn = .3; st.lives = 3; st.maxLives = 3; st.inv = 0; st.trail = []; st.scroll = 0; },
  tick(st, dt) {
    const px = st.x; st.x = aclamp(axisX(st, st.x, 140, dt), 12, AW - 12); st.tilt = Math.sign(st.x - px);
    st.speed = Math.min(190, 80 + st.t * 2.6); const mv = st.speed * dt; st.scroll += mv;
    st.spawn -= dt;
    if (st.spawn <= 0) {
      st.spawn = Math.max(.16, .42 - st.t * .005);
      const r = Math.random(), kind = r < .5 ? 'tree' : r < .65 ? 'rock' : r < .92 ? 'coin' : 'gift';
      st.objs.push({ kind, x: rr(10, AW - 10), y: -12 });
    }
    for (const o of st.objs) o.y += mv; st.objs = st.objs.filter(o => o.y < AH + 16 && !o.got);
    st.trail.push([st.x, 100]); for (const p of st.trail) p[1] += mv; st.trail = st.trail.filter(p => p[1] < AH + 4);
    if (st.inv > 0) st.inv -= dt;
    for (const o of st.objs) {
      const d = Math.hypot(o.x - st.x, o.y - 100);
      if ((o.kind === 'tree' || o.kind === 'rock') && st.inv <= 0 && d < (o.kind === 'tree' ? 9 : 7)) { st.lives--; st.inv = 1.2; st.shake = .3; SFX.tone(150, .25, { type: 'square', vol: .05 }); if (st.lives <= 0) aend(st, 'Lật xe rồi!'); }
      else if ((o.kind === 'coin' || o.kind === 'gift') && d < 10) { o.got = true; const v = o.kind === 'gift' ? 3 : 1; st.score += v; apop(st, o.x, o.y - 8, '+' + v); SFX.tone(o.kind === 'gift' ? 880 : 990, .06, { type: 'square', vol: .03 }); }
    }
  },
  draw(st, g) {
    rect(g, '#eef4fa', 0, 0, AW, AH);
    for (let i = 0; i < 30; i++) rect(g, '#d8e4f0', (i * 37) % AW, ((i * 41 + st.scroll * .9) % (AH + 10)) - 5, 5, 1);
    for (const p of st.trail) { rect(g, '#c8d8e8', p[0] - 4, p[1], 1, 2); rect(g, '#c8d8e8', p[0] + 3, p[1], 1, 2); }
    const objs = st.objs.slice().sort((a, b) => a.y - b.y);
    for (const o of objs) {
      if (o.kind === 'tree') { rect(g, 'rgba(60,80,110,.18)', o.x - 6, o.y + 4, 12, 3); g.fillStyle = '#2c6230'; g.beginPath(); g.moveTo(o.x, o.y - 14); g.lineTo(o.x + 8, o.y + 2); g.lineTo(o.x - 8, o.y + 2); g.fill(); g.fillStyle = '#3f8a3a'; g.beginPath(); g.moveTo(o.x, o.y - 14); g.lineTo(o.x + 3, o.y - 4); g.lineTo(o.x - 5, o.y - 2); g.fill(); rect(g, '#ffffff', o.x - 2, o.y - 12, 3, 2); rect(g, '#5a3a20', o.x - 1, o.y + 2, 3, 3); }
      else if (o.kind === 'rock') { disc(g, '#6a6e78', o.x, o.y, 6, 1.2); disc(g, '#8a8e98', o.x - 1, o.y - 1, 4, 1.2); rect(g, '#ffffff', o.x - 3, o.y - 5, 5, 2); }
      else if (o.kind === 'coin') acoin(g, o.x, o.y, 4);
      else aicon(g, 'gift', o.x, o.y);
    }
    if (!(st.inv > 0 && Math.sin(st.t * 30) > 0)) {
      const x = Math.round(st.x), y = 100, tl = st.tilt || 0;
      rect(g, 'rgba(60,80,110,.2)', x - 6, y + 6, 12, 3);
      rect(g, '#5a3a20', x - 6, y - 6, 1, 13); rect(g, '#5a3a20', x + 5, y - 6, 1, 13);
      rect(g, '#c8352e', x - 5, y - 4, 10, 10); rect(g, '#e05a50', x - 5, y - 4, 10, 2);
      disc(g, '#3a5aa8', x + tl, y - 3, 4); disc(g, '#f0d6b4', x + tl, y - 7, 3); rect(g, '#e83a3a', x - 3 + tl, y - 11, 6, 3); rect(g, '#ffffff', x - 3 + tl, y - 9, 6, 1);
    }
  },
  coins: st => st.score / 2,
};

/* 10. Thả quà ống khói: xe tuần lộc bay qua mái nhà, thả quà rơi đúng ống khói */
ARC_GAMES.chimney = {
  init(st) { st.left = 12; st.gifts = []; st.houses = []; st.nextX = 60; st.speed = 55; st.hits = 0; for (let i = 0; i < 4; i++) this.addHouse(st); },
  addHouse(st) { const w = rr(46, 64) | 0, roof = rr(82, 104) | 0; st.houses.push({ x: st.nextX, w, roof, cx: rr(8, w - 18) | 0, done: false, c: pickA(['#5a3a4a', '#3a4a5a', '#4a3a2a', '#3a5a4a']) }); st.nextX += w + rr(10, 26); },
  drop(st) { if (st.left <= 0 || st.gifts.some(g0 => g0.y < 50)) return; st.left--; st.gifts.push({ x: 64, y: 38, vy: 10, id: pickA(['gift', 'teddy', 'cane', 'jbell']) }); SFX.tone(500, .06, { type: 'triangle', vol: .04 }); },
  key(st, k) { if (k === ' ' || k === 'enter' || k === 'e' || k === 'arrowdown') this.drop(st); },
  tap(st) { this.drop(st); },
  tick(st, dt) {
    st.speed = Math.min(85, 55 + st.t * .9); const mv = st.speed * dt;
    for (const h of st.houses) h.x -= mv; st.nextX -= mv;
    st.houses = st.houses.filter(h => h.x + h.w > -10); while (st.nextX < AW + 80) this.addHouse(st);
    for (let i = st.gifts.length - 1; i >= 0; i--) {
      const gf = st.gifts[i]; gf.vy += 260 * dt; gf.y += gf.vy * dt;
      const h = st.houses.find(h0 => gf.x >= h0.x && gf.x < h0.x + h0.w);
      if (h) {
        const cx = h.x + h.cx + 5, ctop = h.roof - 12;
        if (gf.y >= ctop && gf.y < ctop + 8 && Math.abs(gf.x - cx) <= 5 && !h.done) {
          const perfect = Math.abs(gf.x - cx) <= 2, v = perfect ? 3 : 2; st.score += v; st.hits++; h.done = true;
          apop(st, cx, ctop - 6, perfect ? 'Hoàn hảo! +3' : '+2'); aburst(st, cx, ctop, '#ffd84a', 10); SFX.chime(); st.gifts.splice(i, 1); continue;
        }
        if (gf.y >= h.roof) { apop(st, gf.x, h.roof - 8, 'Rơi lên mái', '#cfc6e0'); SFX.tone(200, .08, { type: 'triangle', vol: .03 }); st.gifts.splice(i, 1); continue; }
      }
      if (gf.y > AH + 8) st.gifts.splice(i, 1);
    }
    if (st.left <= 0 && !st.gifts.length) aend(st, 'Phát hết quà! ' + st.hits + '/12');
    st.info = 'Còn ' + st.left + ' hộp quà';
  },
  draw(st, g) {
    asky(g, '#0a1030', '#2a2a5a', 0, AH);
    disc(g, '#f4efd0', 200, 24, 10); disc(g, '#e8e0b8', 197, 22, 2);
    for (let i = 0; i < 22; i++) rect(g, (i % 3) ? '#cfd8ff' : '#ffffff', (i * 61) % AW, (i * 19) % 60 + 14, 1, 1);
    for (const h of st.houses) {
      const x = Math.round(h.x), cx = x + h.cx;
      rect(g, '#1a1420', x - 1, h.roof - 1, h.w + 2, AH - h.roof + 1); rect(g, h.c, x, h.roof, h.w, AH - h.roof);
      for (let wx = x + 6; wx < x + h.w - 8; wx += 14) { rect(g, '#ffd27a', wx, h.roof + 12, 6, 7); rect(g, '#c89a4a', wx + 3, h.roof + 12, 1, 7); }
      rect(g, '#f4f8fc', x - 2, h.roof - 2, h.w + 4, 3);
      rect(g, '#1a1420', cx - 1, h.roof - 13, 12, 12); rect(g, '#9a3a2a', cx, h.roof - 12, 10, 11); rect(g, '#7a2a20', cx, h.roof - 8, 10, 1); rect(g, '#7a2a20', cx, h.roof - 4, 10, 1); rect(g, '#f4f8fc', cx - 1, h.roof - 14, 12, 2);
      if (h.done) { starPx(g, cx + 5, h.roof - 20, 3, '#ffd84a', '#fff3b0'); } else { g.fillStyle = 'rgba(200,200,220,.3)'; g.fillRect(cx + 3 + Math.sin(st.t * 2 + x) * 2, h.roof - 22, 3, 6); }
    }
    // xe tuần lộc
    const sy = 30 + Math.sin(st.t * 2.2) * 2;
    for (let i = 0; i < 2; i++) { const rx = 80 + i * 12; rect(g, '#8a5a32', rx, sy + 1, 9, 4); rect(g, '#8a5a32', rx + 8, sy - 2, 3, 3); rect(g, '#d8b880', rx + 8, sy - 5, 1, 3); rect(g, '#5a3a20', rx + 1, sy + 5, 1, 2 + (Math.sin(st.t * 10 + i) > 0 ? 1 : 0)); rect(g, '#5a3a20', rx + 7, sy + 5, 1, 2); }
    rect(g, '#ff3a3a', 103, sy - 2, 1, 1); rect(g, '#c8a060', 70, sy + 3, 10, 1);
    rect(g, '#1a1420', 55, sy - 1, 18, 9); rect(g, '#c8352e', 56, sy, 16, 7); rect(g, '#ffd84a', 54, sy + 7, 20, 1);
    disc(g, '#c8352e', 62, sy - 3, 3); disc(g, '#ffffff', 62, sy - 1, 2); rect(g, '#f0d6b4', 61, sy - 5, 3, 2); rect(g, '#c8352e', 60, sy - 8, 5, 3);
    if (st.left > 0) { g.fillStyle = 'rgba(255,216,74,.18)'; g.fillRect(63, 40, 2, AH - 40); }
    for (const gf of st.gifts) aicon(g, gf.id, gf.x, gf.y);
  },
  coins: st => st.score * .6,
};
