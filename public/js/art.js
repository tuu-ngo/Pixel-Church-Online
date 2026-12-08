'use strict';
/* =====================================================================
   ĐỒ HỌA PIXEL: tất cả vẽ bằng code (fillRect), không cần file ảnh
   ===================================================================== */
const TILE = 16;
const T = { GRASS: 0, PATH: 1, WALL: 2, FLOOR: 3, CARPET: 4, MARBLE: 5, STEP: 6, ASPHALT: 7, WOOD: 8, FENCE: 9, DOOR: 10, ROCK: 11, FLOWER: 12, DIRT: 13, TWALL: 14 };
const SOLID = new Set([T.WALL, T.FENCE, T.ROCK, T.TWALL]);
const OUTLINE = '#1a1420';

function hash(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function rect(g, c, x, y, w = 1, h = 1) { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); }

/* ------------------------------------------------------------------ TILES */
function drawTile(g, map, tx, ty) {
  const t = map.get(tx, ty), x = tx * TILE, y = ty * TILE, r = hash(tx, ty);
  const isW = (a, b) => { const v = map.get(a, b); return v === T.WALL || v === T.TWALL; };
  switch (t) {
    case T.GRASS: case T.FLOWER: {
      rect(g, '#4f8a3c', x, y, 16, 16);
      for (let i = 0; i < 6; i++) { const a = hash(tx, ty, i), b = hash(ty, tx, i + 9); rect(g, a > .5 ? '#5f9c48' : '#447a33', x + (a * 15 | 0), y + (b * 15 | 0), 1, 2); }
      if (t === T.FLOWER) {
        const cols = ['#ffd84a', '#ff6b8a', '#ffffff', '#c78bff', '#ff9a3c'];
        for (let i = 0; i < 4; i++) { const a = hash(tx, ty, i + 3), b = hash(tx + 1, ty, i); const fx = x + 2 + (a * 11 | 0), fy = y + 2 + (b * 11 | 0); rect(g, '#2f6a28', fx, fy + 1, 1, 2); rect(g, cols[(a * 99 | 0) % 5], fx - 1, fy - 1, 3, 2); }
      } else if (r > .93) { rect(g, '#f6f2a0', x + 6, y + 7, 2, 2); }
      break;
    }
    case T.PATH: {
      rect(g, '#b9ae99', x, y, 16, 16);
      const off = (ty % 2) * 4;
      rect(g, '#a49983', x, y + 7, 16, 1); rect(g, '#a49983', x, y + 15, 16, 1);
      rect(g, '#a49983', x + ((8 + off) % 16), y, 1, 7); rect(g, '#a49983', x + ((off) % 16), y + 8, 1, 7);
      rect(g, '#c8bea9', x + 1, y + 1, 5, 1); if (r > .7) rect(g, '#9c917c', x + 10, y + 11, 2, 1);
      break;
    }
    case T.DIRT: rect(g, '#8a6a4a', x, y, 16, 16); if (r > .5) rect(g, '#7a5c3e', x + 4, y + 9, 3, 1); break;
    case T.FLOOR: {
      const c = (tx + ty) % 2 ? '#d9d0c1' : '#cbc0ae'; rect(g, c, x, y, 16, 16);
      rect(g, '#bfb39f', x, y + 15, 16, 1); rect(g, '#bfb39f', x + 15, y, 1, 16); rect(g, '#e4dccf', x + 1, y + 1, 6, 1);
      break;
    }
    case T.CARPET: {
      rect(g, '#9d2428', x, y, 16, 16); rect(g, '#8a1d22', x, y + (r * 14 | 0), 16, 1);
      if (map.get(tx - 1, ty) !== T.CARPET) { rect(g, '#d7b14a', x, y, 2, 16); }
      if (map.get(tx + 1, ty) !== T.CARPET) { rect(g, '#d7b14a', x + 14, y, 2, 16); }
      break;
    }
    case T.MARBLE: case T.STEP: {
      rect(g, '#ece6dc', x, y, 16, 16); rect(g, '#ddd4c6', x, y + 15, 16, 1); rect(g, '#ddd4c6', x + 15, y, 1, 16);
      if (r > .6) { rect(g, '#d3cabb', x + 3, y + 5, 5, 1); rect(g, '#d3cabb', x + 7, y + 6, 4, 1); }
      if (t === T.STEP) { rect(g, '#cfc5b4', x, y + 11, 16, 2); rect(g, '#b4a994', x, y + 13, 16, 3); }
      break;
    }
    case T.ASPHALT: {
      rect(g, '#55565d', x, y, 16, 16);
      for (let i = 0; i < 5; i++) rect(g, hash(tx, ty, i) > .5 ? '#5f6068' : '#4b4c52', x + (hash(ty, tx, i) * 15 | 0), y + (hash(tx, ty, i + 7) * 15 | 0), 1, 1);
      if (tx % 2 === 0) rect(g, '#d8d8d0', x, y + 1, 1, 10);
      break;
    }
    case T.WOOD: {
      rect(g, '#b07a4a', x, y, 16, 16);
      for (let i = 0; i < 4; i++) rect(g, '#9a673c', x, y + i * 4 + 3, 16, 1);
      rect(g, '#9a673c', x + ((ty * 7) % 16), y, 1, 16); rect(g, '#c08a58', x + 2, y + 1, 5, 1);
      break;
    }
    case T.DOOR: {
      const below = map.get(tx, ty + 1), base = map.get(tx, ty - 1);
      const flo = base === T.CARPET ? '#9d2428' : base === T.WOOD ? '#b07a4a' : base === T.FLOOR ? '#cbc0ae' : '#b9ae99';
      rect(g, flo, x, y, 16, 16); rect(g, '#5b4030', x, y, 16, 2); rect(g, '#7a5a40', x, y + 13, 16, 3);
      if (below === T.WALL) { /* nothing */ }
      break;
    }
    case T.FENCE: {
      rect(g, '#4f8a3c', x, y, 16, 16);
      const vert = map.get(tx, ty - 1) === T.FENCE || map.get(tx, ty + 1) === T.FENCE;
      const horz = map.get(tx - 1, ty) === T.FENCE || map.get(tx + 1, ty) === T.FENCE;
      if (horz) { rect(g, '#2b2b33', x, y + 4, 16, 2); rect(g, '#2b2b33', x, y + 11, 16, 2); for (let i = 1; i < 16; i += 4) { rect(g, '#3a3a46', x + i, y + 1, 2, 14); rect(g, '#d7b14a', x + i, y, 2, 2); } }
      if (vert) { rect(g, '#2b2b33', x + 6, y, 4, 16); rect(g, '#3a3a46', x + 7, y, 1, 16); }
      if (!horz && !vert) rect(g, '#2b2b33', x + 5, y + 2, 6, 12);
      break;
    }
    case T.ROCK: {
      rect(g, '#4f8a3c', x, y, 16, 16);
      rect(g, '#6d6f78', x, y + 2, 16, 14); rect(g, '#80838c', x + 2, y + 3, 7, 5); rect(g, '#8e919b', x + 3, y + 3, 3, 2);
      rect(g, '#5a5c64', x + 9, y + 9, 6, 5); rect(g, '#747780', x + 1, y + 10, 6, 4); rect(g, '#4b4d55', x, y + 15, 16, 1);
      if (r > .6) rect(g, '#5f8f4a', x + 11, y + 3, 3, 2);
      break;
    }
    case T.WALL: case T.TWALL: {
      const top = t === T.TWALL ? '#e7c9b8' : '#efe3c8', face = t === T.TWALL ? '#cf9f86' : '#d9c39b', dark = t === T.TWALL ? '#9c6e58' : '#a88f68';
      const openBelow = !isW(tx, ty + 1);
      rect(g, top, x, y, 16, 16);
      if (openBelow) {
        rect(g, face, x, y + 5, 16, 11); rect(g, dark, x, y + 15, 16, 1); rect(g, dark, x, y + 10, 16, 1);
        rect(g, dark, x + ((tx % 2) ? 4 : 11), y + 5, 1, 5); rect(g, dark, x + ((tx % 2) ? 11 : 4), y + 10, 1, 5);
        rect(g, '#fff6e0', x, y + 4, 16, 1);
      }
      if (!isW(tx, ty - 1)) rect(g, OUTLINE, x, y, 16, 1);
      if (!isW(tx - 1, ty)) rect(g, OUTLINE, x, y, 1, openBelow ? 5 : 16);
      if (!isW(tx + 1, ty)) rect(g, OUTLINE, x + 15, y, 1, openBelow ? 5 : 16);
      break;
    }
    default: rect(g, '#f0f', x, y, 16, 16);
  }
}

/* ------------------------------------------------------------------ PROPS
   Mỗi hàm vẽ nhận (g, p, t) với p.x,p.y = góc trên-trái (px), t = thời gian (s) */
const DRAW = {
  pewBase(g, p) {                                       // bục quỳ + mặt ghế (vẽ dưới nhân vật)
    const { x, y, w } = p;
    rect(g, '#5a3a22', x, y - 3, w, 3); rect(g, '#6e4a2c', x, y - 3, w, 1);
    rect(g, '#7a4f2c', x, y + 3, w, 7); rect(g, '#93623a', x, y + 3, w, 1);
  },
  pewBack(g, p) {                                       // lưng ghế (vẽ đè lên người ngồi)
    const { x, y, w } = p;
    rect(g, '#5e3b1f', x, y + 10, w, 5); rect(g, '#6f4626', x, y + 10, w, 1);
    rect(g, OUTLINE, x, y + 15, w, 1); rect(g, '#4a2e18', x - 1, y + 3, 2, 12); rect(g, '#4a2e18', x + w - 1, y + 3, 2, 12);
  },
  altar(g, p, t, S) {
    const { x, y, w } = p;
    rect(g, OUTLINE, x - 1, y - 1, w + 2, 26); rect(g, '#f7f3ea', x, y, w, 24); rect(g, '#e4dccb', x, y + 18, w, 6);
    rect(g, S.lit.hex === '#f4efe6' ? '#d7b14a' : S.lit.hex, x + w / 2 - 12, y + 4, 24, 16);      // khăn màu phụng vụ
    rect(g, '#d7b14a', x + w / 2 - 1, y + 6, 2, 12); rect(g, '#d7b14a', x + w / 2 - 5, y + 9, 10, 2); // thánh giá
    for (const cx of [x + 6, x + w - 8]) { rect(g, '#d7b14a', cx, y - 6, 2, 8); rect(g, '#fff', cx, y - 12, 2, 6); flame(g, cx + 1, y - 13, t); }
    if (S.massPhase && S.massPhase.book) { rect(g, '#7a2a2a', x + 8, y + 2, 10, 7); rect(g, '#fff', x + 9, y + 3, 8, 5); }
    if (S.massPhase && S.massPhase.chalice) { rect(g, '#e8c45a', x + w / 2 + 6, y + 1, 4, 5); rect(g, '#e8c45a', x + w / 2 + 7, y + 6, 2, 3); rect(g, '#f7f3ea', x + w / 2 - 10, y + 2, 5, 5); }
  },
  tabernacle(g, p, t) {
    const { x, y } = p;
    rect(g, OUTLINE, x - 1, y - 1, 26, 22); rect(g, '#b8902e', x, y, 24, 20); rect(g, '#e8c45a', x + 2, y + 2, 20, 16);
    rect(g, '#b8902e', x + 11, y + 4, 2, 12); rect(g, '#b8902e', x + 7, y + 7, 10, 2); rect(g, '#fff3b0', x + 3, y + 3, 4, 1);
  },
  lamp(g, p, t) { // đèn chầu đỏ
    const { x, y } = p; rect(g, '#7a5a30', x + 3, y - 10, 1, 10); rect(g, OUTLINE, x, y - 1, 8, 9); rect(g, '#c8352e', x + 1, y, 6, 7);
    rect(g, '#ff7b6b', x + 2, y + 1, 2, 3 + (Math.sin(t * 6) > 0 ? 1 : 0));
  },
  crucifix(g, p) {
    const { x, y } = p;
    rect(g, OUTLINE, x + 9, y - 1, 8, 50); rect(g, OUTLINE, x - 1, y + 9, 28, 8);
    rect(g, '#6e4626', x + 10, y, 6, 48); rect(g, '#6e4626', x, y + 10, 26, 6);
    rect(g, '#f0d6b4', x + 11, y + 8, 4, 22); rect(g, '#f0d6b4', x + 2, y + 11, 22, 2); rect(g, '#f0d6b4', x + 11, y + 5, 4, 4);
    rect(g, '#f7f3ea', x + 11, y + 18, 4, 4); rect(g, '#5a3a20', x + 11, y + 4, 4, 1);
    rect(g, '#f7f3ea', x + 8, y + 1, 10, 3); rect(g, OUTLINE, x + 10, y + 2, 6, 1);
  },
  ambo(g, p) {
    const { x, y } = p; rect(g, OUTLINE, x - 1, y - 1, 22, 18); rect(g, '#8a5a32', x, y, 20, 16); rect(g, '#a8733f', x + 1, y + 1, 18, 4);
    rect(g, '#d7b14a', x + 8, y + 7, 4, 6); rect(g, '#f7f3ea', x + 4, y + 1, 12, 3);
  },
  chair(g, p) { const { x, y } = p; rect(g, OUTLINE, x - 1, y - 1, 18, 20); rect(g, '#7a1f24', x, y, 16, 18); rect(g, '#d7b14a', x, y, 16, 2); rect(g, '#9d2a30', x + 2, y + 4, 12, 10); },
  organ(g, p) {
    const { x, y } = p; rect(g, OUTLINE, x - 1, y - 9, 42, 26); rect(g, '#6e4626', x, y, 40, 16);
    for (let i = 0; i < 9; i++) rect(g, '#d6d0c4', x + 2 + i * 4, y - 8 - (i % 3) * 2 + 2, 3, 10 + (i % 3) * 2);
    rect(g, '#f7f3ea', x + 4, y + 8, 32, 4); for (let i = 0; i < 8; i++) rect(g, '#1a1420', x + 6 + i * 4, y + 8, 1, 2);
  },
  bench(g, p) { const { x, y, w } = p; rect(g, OUTLINE, x - 1, y + 3, w + 2, 9); rect(g, '#8a5a32', x, y + 4, w, 5); rect(g, '#a8733f', x, y + 4, w, 1); rect(g, '#5e3b1f', x + 1, y + 9, 2, 3); rect(g, '#5e3b1f', x + w - 3, y + 9, 2, 3); },
  statue(g, p, t) { // p.kind: mary | joseph | heart
    const { x, y } = p, k = p.kind;
    rect(g, OUTLINE, x - 1, y + 20, 18, 12); rect(g, '#bdb6aa', x, y + 21, 16, 10); rect(g, '#d8d2c6', x, y + 21, 16, 2);
    const robe = k === 'mary' ? '#f7f3ea' : k === 'joseph' ? '#8a6a4a' : '#f2ead8', mantle = k === 'mary' ? '#5c8fd6' : k === 'joseph' ? '#6e8a4a' : '#c8352e';
    rect(g, OUTLINE, x + 3, y - 1, 10, 23); rect(g, robe, x + 4, y + 6, 8, 15); rect(g, mantle, x + 4, y + 6, 2, 15); rect(g, mantle, x + 10, y + 6, 2, 15);
    rect(g, '#f0d6b4', x + 5, y + 1, 6, 6); rect(g, k === 'mary' ? '#5c8fd6' : '#5a3a20', x + 4, y, 8, 3);
    if (k === 'mary') { rect(g, '#5c8fd6', x + 4, y, 2, 8); rect(g, '#5c8fd6', x + 10, y, 2, 8); rect(g, '#ffd84a', x + 3, y - 3, 10, 1); }
    if (k === 'heart') { rect(g, '#ff3b3b', x + 7, y + 9, 2, 2); rect(g, '#ffd84a', x + 7, y + 8, 2, 1); }
    if (k === 'joseph') { rect(g, '#ffffff', x + 11, y + 4, 2, 6); rect(g, '#3f7a3a', x + 12, y + 10, 1, 8); }
    rect(g, '#f0d6b4', x + 7, y + 12, 2, 2);
  },
  candles(g, p, t, S) { // giá nến khấn
    const { x, y, w } = p; rect(g, OUTLINE, x - 1, y - 1, w + 2, 12); rect(g, '#2c2430', x, y, w, 10); rect(g, '#d7b14a', x, y, w, 1);
    const lit = S.candles[p.id] || []; const n = Math.floor(w / 4);
    for (let i = 0; i < n; i++) {
      const cx = x + 1 + i * 4, on = lit[i] && lit[i] > S.clock; rect(g, on ? '#c8352e' : '#5a4a50', cx, y + 2, 3, 4);
      if (on) { rect(g, '#f7f3ea', cx + 1, y - 2, 1, 4); flame(g, cx + 1, y - 3, t + i); }
    }
  },
  font(g, p) { const { x, y } = p; rect(g, OUTLINE, x + 1, y + 1, 14, 14); rect(g, '#d8d2c6', x + 2, y + 2, 12, 12); rect(g, '#7fb8e6', x + 4, y + 4, 8, 6); rect(g, '#b4dcff', x + 5, y + 5, 3, 2); rect(g, '#a29a8c', x + 6, y + 12, 4, 3); },
  box(g, p) { const { x, y } = p; rect(g, OUTLINE, x + 1, y + 1, 14, 15); rect(g, '#7a4f2c', x + 2, y + 2, 12, 13); rect(g, '#1a1420', x + 5, y + 4, 6, 1); rect(g, '#d7b14a', x + 6, y + 8, 4, 4); },
  confessional(g, p, t, S) {
    const { x, y } = p; rect(g, OUTLINE, x - 1, y - 1, 50, 34); rect(g, '#6e4626', x, y, 48, 32); rect(g, '#5a3a20', x + 16, y, 16, 32);
    rect(g, '#8a1d22', x + 2, y + 6, 12, 24); rect(g, '#8a1d22', x + 34, y + 6, 12, 24); rect(g, '#3b2414', x + 18, y + 8, 12, 24);
    rect(g, '#d7b14a', x + 23, y + 2, 2, 5); rect(g, '#d7b14a', x + 21, y + 3, 6, 1);
    const on = S.confessionOpen && p.main; rect(g, on ? '#5be08a' : '#ff5a5a', x + 20, y + 30, 8, 2);
  },
  station(g, p) { // khung tranh Đàng Thánh Giá trên tường
    const { x, y } = p; rect(g, OUTLINE, x, y, 10, 10); rect(g, '#d7b14a', x + 1, y + 1, 8, 8); rect(g, '#6e4626', x + 2, y + 2, 6, 6);
    rect(g, '#f7f3ea', x + 4, y + 2, 2, 6); rect(g, '#f7f3ea', x + 3, y + 4, 4, 1);
  },
  glass(g, p, t) { // cửa sổ kính màu
    const { x, y, h } = p, cols = ['#5c8fd6', '#c8352e', '#ffd84a', '#5be08a', '#c78bff'];
    rect(g, OUTLINE, x, y, 6, h); for (let i = 0; i < h - 2; i += 3) rect(g, cols[(i / 3 + (p.seed || 0)) % 5 | 0], x + 1, y + 1 + i, 4, 2);
  },
  tree(g, p, t) {
    const { x, y } = p, sway = Math.sin(t * 1.3 + x) > .7 ? 1 : 0;
    rect(g, '#00000033', x + 2, y + 26, 28, 6);
    rect(g, OUTLINE, x + 12, y + 16, 8, 14); rect(g, '#6e4626', x + 13, y + 16, 6, 14);
    rect(g, OUTLINE, x + 1 + sway, y - 1, 30, 22); rect(g, '#2f6a28', x + 2 + sway, y, 28, 20); rect(g, '#3f8a34', x + 4 + sway, y + 1, 22, 12); rect(g, '#58a84a', x + 8 + sway, y + 3, 8, 4);
    rect(g, OUTLINE, x + 6 + sway, y - 7, 20, 8); rect(g, '#3f8a34', x + 7 + sway, y - 6, 18, 7); rect(g, '#58a84a', x + 10 + sway, y - 5, 6, 2);
  },
  bike(g, p) {
    const { x, y } = p, c = p.color || '#c8352e';
    rect(g, OUTLINE, x + 1, y, 10, 22); rect(g, '#2b2b33', x + 4, y + 1, 4, 5); rect(g, '#2b2b33', x + 4, y + 16, 4, 5);
    rect(g, c, x + 2, y + 6, 8, 10); rect(g, '#1a1420', x + 3, y + 8, 6, 5); rect(g, '#d8d8d0', x + 2, y + 3, 8, 1); rect(g, '#ffd84a', x + 5, y + 1, 2, 1);
  },
  sign(g, p) { // bảng thông báo
    const { x, y, w } = p; rect(g, '#5e3b1f', x + 2, y + 10, 2, 8); rect(g, '#5e3b1f', x + w - 4, y + 10, 2, 8);
    rect(g, OUTLINE, x - 1, y - 1, w + 2, 14); rect(g, '#7a4f2c', x, y, w, 12); rect(g, '#efe3c8', x + 2, y + 2, w - 4, 8);
    for (let i = 0; i < 3; i++) rect(g, '#8a7a6a', x + 4, y + 3 + i * 2, w - 8 - (i * 5 % 9), 1); rect(g, '#c8352e', x + w - 7, y + 2, 3, 3);
  },
  desk(g, p) { const { x, y, w } = p; rect(g, OUTLINE, x - 1, y - 1, w + 2, 14); rect(g, '#8a5a32', x, y, w, 12); rect(g, '#a8733f', x, y, w, 3); if (p.paper) { rect(g, '#f7f3ea', x + 3, y + 1, 6, 2); rect(g, '#5c8fd6', x + w - 9, y, 5, 2); } },
  board(g, p) { const { x, y, w } = p; rect(g, OUTLINE, x - 1, y - 1, w + 2, 14); rect(g, '#2f4a3a', x, y, w, 12); rect(g, '#8a5a32', x, y + 11, w, 2); rect(g, '#f7f3ea', x + 4, y + 3, 14, 1); rect(g, '#f7f3ea', x + 4, y + 6, 22, 1); rect(g, '#ffd84a', x + 30, y + 4, 6, 1); },
  piano(g, p) { const { x, y } = p; rect(g, OUTLINE, x - 1, y - 1, 34, 18); rect(g, '#1a1420', x, y, 32, 16); rect(g, '#f7f3ea', x + 2, y + 10, 28, 4); for (let i = 0; i < 7; i++) rect(g, '#1a1420', x + 4 + i * 4, y + 10, 1, 2); },
  cabinet(g, p) { const { x, y } = p; rect(g, OUTLINE, x - 1, y - 7, 18, 23); rect(g, '#7a6a5a', x, y - 6, 16, 21); rect(g, '#9a8a7a', x + 1, y - 5, 14, 5); rect(g, '#9a8a7a', x + 1, y + 2, 14, 5); rect(g, '#d7b14a', x + 7, y - 3, 2, 1); rect(g, '#d7b14a', x + 7, y + 4, 2, 1); },
  stall(g, p, t) { // quầy đồ đạo đức
    const { x, y, w } = p; rect(g, OUTLINE, x - 1, y - 13, w + 2, 30);
    for (let i = 0; i < w; i += 8) rect(g, (i / 8) % 2 ? '#f7f3ea' : '#5c8fd6', x + i, y - 12, 8, 6);
    rect(g, '#7a4f2c', x + 1, y - 6, 2, 8); rect(g, '#7a4f2c', x + w - 3, y - 6, 2, 8);
    rect(g, '#8a5a32', x, y + 2, w, 14); rect(g, '#a8733f', x, y + 2, w, 3);
    for (let i = 0; i < 5; i++) rect(g, ['#f7f3ea', '#c8352e', '#d7b14a', '#5c8fd6', '#5be08a'][i], x + 4 + i * 11, y + 3, 6, 2);
  },
  gate(g, p) {
    const { x, y, w } = p; rect(g, OUTLINE, x - 1, y - 33, 18, 50); rect(g, OUTLINE, x + w - 17, y - 33, 18, 50);
    rect(g, '#efe3c8', x, y - 32, 16, 48); rect(g, '#efe3c8', x + w - 16, y - 32, 16, 48); rect(g, '#d9c39b', x, y + 6, 16, 10); rect(g, '#d9c39b', x + w - 16, y + 6, 16, 10);
    rect(g, OUTLINE, x - 1, y - 41, w + 2, 14); rect(g, '#7a1f24', x, y - 40, w, 12); rect(g, '#d7b14a', x, y - 40, w, 1); rect(g, '#d7b14a', x, y - 29, w, 1);
    rect(g, '#d7b14a', x + w / 2 - 1, y - 52, 2, 12); rect(g, '#d7b14a', x + w / 2 - 4, y - 48, 8, 2);
    g.fillStyle = '#ffd84a'; g.font = '8px monospace'; g.textAlign = 'center'; g.fillText('GIÁO XỨ BÌNH AN', x + w / 2, y - 31); g.textAlign = 'left';
  },
  facade(g, p) { // vòm cửa chính + thánh giá trên tường mặt tiền
    const { x, y, w } = p; rect(g, '#d9c39b', x - 6, y - 8, w + 12, 6); rect(g, '#efe3c8', x - 6, y - 10, w + 12, 2);
    rect(g, OUTLINE, x + w / 2 - 2, y - 30, 4, 22); rect(g, OUTLINE, x + w / 2 - 8, y - 24, 16, 4); rect(g, '#d7b14a', x + w / 2 - 1, y - 29, 2, 20); rect(g, '#d7b14a', x + w / 2 - 7, y - 23, 14, 2);
  },
  tower(g, p, t, S) { // tháp chuông nhìn từ trên
    const { x, y } = p; const sw = S.bellSwing ? Math.sin(t * 10) * 3 : 0;
    rect(g, OUTLINE, x - 1, y - 1, 34, 34); rect(g, '#3a3450', x, y, 32, 32); rect(g, '#4a4360', x + 2, y + 2, 28, 28);
    rect(g, OUTLINE, x + 8 + sw, y + 7, 16, 16); rect(g, '#d7a63a', x + 9 + sw, y + 8, 14, 14); rect(g, '#f2cf6a', x + 11 + sw, y + 10, 5, 5); rect(g, '#9a7428', x + 14 + sw, y + 14, 4, 4);
  },
  rope(g, p, t, S) { const { x, y } = p; const sw = S.bellSwing ? Math.sin(t * 10) * 2 : 0; rect(g, '#c8a878', x + 7 + sw, y - 14, 2, 26); rect(g, '#c8352e', x + 6 + sw, y + 10, 4, 4); },
  nativity(g, p, t, S) {
    const { x, y } = p;
    rect(g, OUTLINE, x - 1, y - 1, 82, 58); rect(g, '#5e3b1f', x, y, 80, 56); rect(g, '#3a2414', x + 4, y + 8, 72, 44);
    rect(g, '#d8b45a', x + 4, y + 40, 72, 12); for (let i = 0; i < 9; i++) rect(g, '#c79a3a', x + 6 + i * 8, y + 42 + (i % 2) * 3, 5, 1);
    rect(g, '#8a5a32', x - 2, y - 2, 84, 6); rect(g, '#a8733f', x + 36, y - 6, 8, 6);
    // ngôi sao
    const tw = Math.sin(t * 3) > 0; rect(g, '#ffd84a', x + 38, y - 18, 4, 4); if (tw) { rect(g, '#fff6c0', x + 39, y - 22, 2, 12); rect(g, '#fff6c0', x + 34, y - 17, 12, 2); }
    // Đức Mẹ & Thánh Giuse
    fig(g, x + 22, y + 26, '#5c8fd6', '#f7f3ea'); fig(g, x + 50, y + 26, '#6e8a4a', '#8a6a4a');
    // máng cỏ
    rect(g, OUTLINE, x + 33, y + 36, 14, 8); rect(g, '#8a5a32', x + 34, y + 37, 12, 6); rect(g, '#e8c45a', x + 34, y + 36, 12, 2);
    if (S.lit.season === 'christmas') { rect(g, '#f7f3ea', x + 37, y + 33, 6, 4); rect(g, '#f0d6b4', x + 38, y + 32, 3, 3); rect(g, '#fff6c0', x + 36, y + 30, 8, 1); }
    // chiên, bò
    rect(g, OUTLINE, x + 8, y + 42, 10, 7); rect(g, '#f7f3ea', x + 9, y + 43, 8, 5); rect(g, OUTLINE, x + 62, y + 40, 12, 9); rect(g, '#8a6a4a', x + 63, y + 41, 10, 7);
  },
  grottoStatue(g, p, t) {
    const { x, y } = p; rect(g, '#3a3c44', x - 6, y - 6, 28, 38);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI; rect(g, '#ffd84a66', x + 8 + Math.cos(a + t * .3) * 14, y + 10 - Math.sin(a) * 14, 1, 1); }
    DRAW.statue(g, { x, y, kind: 'mary' }, t);
    rect(g, '#ff6b8a', x - 2, y + 28, 3, 3); rect(g, '#ffffff', x + 16, y + 28, 3, 3);
  },
  kneeler(g, p) { const { x, y, w } = p; rect(g, OUTLINE, x - 1, y + 7, w + 2, 6); rect(g, '#5a3a22', x, y + 8, w, 4); rect(g, '#8a1d22', x, y + 8, w, 2); },
  lamppost(g, p, t, S) { const { x, y } = p; rect(g, OUTLINE, x + 6, y - 22, 4, 36); rect(g, '#2b2b33', x + 7, y - 21, 2, 34); rect(g, OUTLINE, x + 3, y - 27, 10, 7); rect(g, S.night > .3 ? '#fff3b0' : '#d8d2c6', x + 4, y - 26, 8, 5); },
  booth(g, p) { const { x, y } = p; rect(g, OUTLINE, x - 1, y - 9, 34, 26); rect(g, '#5c8fd6', x, y - 8, 32, 24); rect(g, '#9fd2ee', x + 3, y - 4, 26, 8); rect(g, '#f7f3ea', x + 6, y + 8, 20, 6); rect(g, '#c8352e', x + 9, y + 10, 14, 2); },
  flowerpot(g, p) { const { x, y } = p; rect(g, OUTLINE, x + 3, y + 6, 10, 9); rect(g, '#b5653a', x + 4, y + 7, 8, 7); rect(g, '#3f8a34', x + 2, y + 1, 12, 6); rect(g, '#ff6b8a', x + 4, y, 2, 2); rect(g, '#ffd84a', x + 9, y + 1, 2, 2); rect(g, '#ffffff', x + 6, y + 3, 2, 2); },
  leaf(g, p) { const { x, y } = p; rect(g, p.c || '#c79a3a', x, y, 3, 2); rect(g, '#8a6a30', x + 1, y + 1, 1, 1); },
  basket(g, p) { const { x, y } = p; rect(g, OUTLINE, x, y, 10, 6); rect(g, '#c79a5a', x + 1, y + 1, 8, 4); rect(g, '#8a6a30', x + 4, y - 6, 2, 6); },
  table(g, p) { const { x, y, w } = p; rect(g, OUTLINE, x - 1, y - 1, w + 2, 12); rect(g, '#c08a58', x, y, w, 10); rect(g, '#d8a070', x, y, w, 2); rect(g, '#8a5a32', x + 1, y + 10, 2, 4); rect(g, '#8a5a32', x + w - 3, y + 10, 2, 4); },
};
function fig(g, x, y, mantle, robe) { rect(g, OUTLINE, x - 1, y - 1, 10, 18); rect(g, robe, x, y + 5, 8, 11); rect(g, mantle, x, y, 8, 6); rect(g, '#f0d6b4', x + 2, y + 2, 4, 4); rect(g, mantle, x, y + 5, 2, 11); }
function flame(g, x, y, t) { const f = Math.sin(t * 13 + x) > 0; rect(g, '#ffb02e', x - 1, y - 1, 2, 2); rect(g, '#fff3b0', x - (f ? 1 : 0), y - 3, 1, 2); }

/* ------------------------------------------------------------------ NHÂN VẬT
   look: {skin, hair, hairStyle, top, bottom, kind: normal|aodai|priest|nun|server|choir|old|kid, vest} */
const SKINS = ['#f2d3b0', '#e8bf98', '#d6a67c', '#b98260', '#8e5c3e'];
const HAIRS = ['#1a1420', '#2e2018', '#4a3020', '#6e4a2c', '#a0a0a8'];
const TOPS = ['#f7f3ea', '#5c8fd6', '#c8352e', '#3f9a4a', '#ffd84a', '#c78bff', '#ff9a3c', '#3a3450', '#9fd2ee', '#e88fb4'];
const BOTTOMS = ['#2b2b33', '#3a3450', '#5a4a3a', '#1f2f4a', '#6e6e78', '#f7f3ea'];
const SPRITE_W = 14, SPRITE_H = 22;
const spriteCache = new Map();

function lookKey(l) { return [l.kind, l.skin, l.hair, l.hairStyle, l.top, l.bottom, l.vest || ''].join('|'); }

function getSprite(look, dir, frame, pose) {
  const key = lookKey(look) + dir + frame + pose;
  let c = spriteCache.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = SPRITE_W; c.height = SPRITE_H;
  const g = c.getContext('2d'); const P = (col, x, y, w = 1, h = 1) => rect(g, col, x, y, w, h);
  const k = look.kind || 'normal', small = k === 'kid';
  const oy = (pose === 'sit' ? 3 : pose === 'kneel' ? 5 : 0) + (small ? 4 : 0);
  const skin = look.skin, hair = look.hair;
  const robe = k === 'priest' ? '#f7f3ea' : k === 'nun' ? '#e8e4dc' : k === 'server' ? '#9d2428' : k === 'choir' ? '#3a5aa0' : null;
  const top = robe || look.top, bot = k === 'aodai' ? '#f7f3ea' : look.bottom;
  const side = dir === 'left' || dir === 'right', flip = dir === 'left';
  const L = (x) => flip ? SPRITE_W - 1 - x : x;            // lật ngang cho hướng trái
  const PX = (col, x, y, w = 1, h = 1) => { if (flip) P(col, SPRITE_W - x - w, y, w, h); else P(col, x, y, w, h); };
  // chân
  if (pose === 'stand' || pose === 'walk') {
    const a = pose === 'walk' && frame === 1 ? -1 : 0, b = pose === 'walk' && frame === 2 ? -1 : 0;
    const legH = small ? 3 : 5, ly = 15 + (small ? 4 : 0);
    if (side) { PX(bot, 5 + (frame === 1 ? -1 : frame === 2 ? 1 : 0), ly, 2, legH + a); PX(bot, 7 + (frame === 1 ? 1 : frame === 2 ? -1 : 0), ly, 2, legH + b); PX('#2b2b33', 5 + (frame === 1 ? -1 : frame === 2 ? 1 : 0), ly + legH - 1 + a, 3, 1); }
    else { P(bot, 4, ly, 2, legH + a); P(bot, 8, ly, 2, legH + b); P('#2b2b33', 4, ly + legH - 1 + a, 2, 1); P('#2b2b33', 8, ly + legH - 1 + b, 2, 1); }
  }
  // thân
  const by = 9 + oy, bh = small ? 4 : 6;
  if (side) PX(top, 4, by, 6, bh); else P(top, 3, by, 8, bh);
  // áo dài / áo dòng phủ xuống
  if ((k === 'aodai' || robe) && pose !== 'sit' && pose !== 'kneel') {
    const len = k === 'aodai' ? 5 : 6;
    if (side) PX(top, 4, by + bh, 6, len); else P(top, 3, by + bh, 8, len);
    if (k === 'aodai' && !side) P(bot, 6, by + bh + 1, 2, len - 1);
  }
  if (k === 'priest') { // áo lễ (casula) màu phụng vụ
    const cc = look.vest || '#3f9a4a';
    if (side) PX(cc, 4, by, 5, bh + (pose === 'sit' || pose === 'kneel' ? 0 : 4)); else { P(cc, 3, by, 8, bh + (pose === 'sit' || pose === 'kneel' ? 0 : 4)); if (dir === 'down') { P('#d7b14a', 6, by + 1, 2, 6); P('#d7b14a', 5, by + 2, 4, 1); } else P('#d7b14a', 6, by + 1, 2, 7); }
  }
  if (k === 'server' && !side) P('#f7f3ea', 3, by, 8, 3);
  if (k === 'old' && !side) P('#6e4a2c', 3, by + bh - 1, 8, 1);
  // tay
  const praying = pose === 'kneel' || look.pray;
  if (side) { PX(skin, 6, by + 2, 2, 3); }
  else if (praying && dir === 'down') { P(top, 2, by + 1, 1, 3); P(top, 11, by + 1, 1, 3); P(skin, 6, by + 1, 2, 3); }
  else { P(top, 2, by + 1, 1, bh - 2); P(top, 11, by + 1, 1, bh - 2); P(skin, 2, by + bh - 1, 1, 1); P(skin, 11, by + bh - 1, 1, 1); }
  // đầu
  const hy = 1 + oy;
  P(skin, 3, hy + 1, 8, 7); P(skin, 6, hy + 8, 2, 1);
  const hs = look.hairStyle;
  if (k === 'nun') { P('#5c6a8a', 2, hy, 10, 3); P('#5c6a8a', 2, hy, 2, 9); P('#5c6a8a', 10, hy, 2, 9); P('#f7f3ea', 3, hy + 2, 8, 1); if (dir === 'up') P('#5c6a8a', 3, hy, 8, 8); }
  else if (dir === 'up') { P(hair, 3, hy, 8, 7); if (hs === 1) P(hair, 3, hy + 7, 8, 4); if (hs === 2) P(hair, 5, hy + 7, 4, 2); }
  else {
    if (hs !== 3) { P(hair, 3, hy, 8, 2); if (!side) { P(hair, 3, hy + 2, 1, 2); P(hair, 10, hy + 2, 1, 2); } else { PX(hair, 3, hy + 2, 3, 4); } }
    else P(hair, 3, hy, 8, 1);
    if (hs === 1) { if (side) PX(hair, 3, hy + 2, 2, 8); else { P(hair, 2, hy + 1, 1, 8); P(hair, 11, hy + 1, 1, 8); } }
    if (hs === 2) { if (side) PX(hair, 2, hy + 1, 2, 3); else P(hair, 5, hy - 1, 4, 2); }
    // mắt
    const eyeC = (pose === 'kneel' || look.pray) ? skin : '#1a1420';
    if (dir === 'down') { P(eyeC === skin ? '#7a5040' : eyeC, 5, hy + 4, 1, eyeC === skin ? 1 : 2); P(eyeC === skin ? '#7a5040' : eyeC, 8, hy + 4, 1, eyeC === skin ? 1 : 2); P('#e8a090', 4, hy + 6, 1, 1); P('#e8a090', 9, hy + 6, 1, 1); }
    else PX('#1a1420', 8, hy + 4, 1, 2);
  }
  if (k === 'old' && dir !== 'up') { P('#a0a0a8', 3, hy, 8, 2); }
  // viền
  outline(g);
  spriteCache.set(key, c); return c;
}
function outline(g) {
  const W = SPRITE_W, H = SPRITE_H, im = g.getImageData(0, 0, W, H), d = im.data, out = new Uint8ClampedArray(d);
  const a = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (a(x, y)) continue;
    if (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1)) { const i = (y * W + x) * 4; out[i] = 26; out[i + 1] = 20; out[i + 2] = 32; out[i + 3] = 255; }
  }
  im.data.set(out); g.putImageData(im, 0, 0);
}
function randomLook(rng, kind) {
  const pick = a => a[(rng() * a.length) | 0];
  const female = rng() < .55;
  let k = kind || (female && rng() < .3 ? 'aodai' : 'normal');
  return { kind: k, skin: pick(SKINS), hair: k === 'old' ? '#a0a0a8' : pick(HAIRS.slice(0, 4)), hairStyle: k === 'old' ? 2 : female ? (rng() < .6 ? 1 : 2) : (rng() < .1 ? 3 : 0), top: pick(TOPS), bottom: pick(BOTTOMS) };
}
function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
