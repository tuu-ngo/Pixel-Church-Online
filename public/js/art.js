'use strict';
/* =====================================================================
   ĐỒ HỌA PIXEL: tất cả vẽ bằng code (fillRect), không cần file ảnh.
   Nguyên tắc: nguồn sáng trên-trái, mỗi chất liệu một dải 4 tông
   (sáng / gốc / bóng / tối), bóng ngả tím, viền tô bằng màu tối của vật.
   ===================================================================== */
const TILE = 16;
const T = { GRASS: 0, PATH: 1, WALL: 2, FLOOR: 3, CARPET: 4, MARBLE: 5, STEP: 6, ASPHALT: 7, WOOD: 8, FENCE: 9, DOOR: 10, ROCK: 11, FLOWER: 12, DIRT: 13, TWALL: 14 };
const SOLID = new Set([T.WALL, T.FENCE, T.ROCK, T.TWALL]);
const OUTLINE = '#1a1420';

function hash(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function rect(g, c, x, y, w = 1, h = 1) { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); }

/* ------------------------------------------------------------------ TILES */
const FLOWER_COLS = ['#ffd84a', '#ff6b8a', '#ffffff', '#c78bff', '#ff9a3c', '#ff4a5a'];
function grassBase(g, tx, ty, x, y) {
  const n = (hash(tx >> 1, ty >> 1, 5) + hash(tx >> 2, ty >> 2, 6)) / 2;
  const base = n < .38 ? '#4a8537' : n < .68 ? '#508c3c' : '#579442';
  rect(g, base, x, y, 16, 16);
  for (let i = 0; i < 4; i++) { const a = hash(tx, ty, i + 20), b = hash(ty, tx, i + 30); rect(g, a > .5 ? shade(base, .1) : shade(base, -.1), x + (a * 13 | 0), y + (b * 14 | 0), 3 + (i & 1), 2); }
  for (let i = 0; i < 7; i++) {
    const a = hash(tx, ty, i), b = hash(ty, tx, i + 9), bx = x + (a * 14 | 0) + 1, by = y + (b * 12 | 0) + 2;
    rect(g, '#3a6e2e', bx, by, 1, 2); rect(g, '#3a6e2e', bx + 1, by + 1, 1, 1); rect(g, '#71b058', bx, by - 1, 1, 1);
  }
  const r = hash(tx, ty, 77);
  if (r > .955) { rect(g, '#f6f2d0', x + 5, y + 9, 1, 1); rect(g, '#f6f2d0', x + 11, y + 4, 1, 1); rect(g, '#ffe680', x + 11, y + 5, 1, 1); }
  else if (r < .03) { rect(g, '#8e8a80', x + 7, y + 10, 3, 2); rect(g, '#b8b4a8', x + 7, y + 10, 2, 1); }
}
function drawTile(g, map, tx, ty) {
  const t = map.get(tx, ty), x = tx * TILE, y = ty * TILE, r = hash(tx, ty);
  const P = (c, a, b, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  const isW = (a, b) => { const v = map.get(a, b); return v === T.WALL || v === T.TWALL; };
  switch (t) {
    case T.GRASS: grassBase(g, tx, ty, x, y); break;
    case T.FLOWER: {
      grassBase(g, tx, ty, x, y);
      for (let i = 0; i < 5; i++) {
        const a = hash(tx, ty, i + 3), b = hash(tx + 1, ty, i), fx = 2 + (a * 11 | 0), fy = 3 + (b * 10 | 0);
        const c = FLOWER_COLS[(hash(tx, ty, i + 40) * FLOWER_COLS.length) | 0];
        P('#2f6a28', fx - 1, fy + 2, 3, 2); P('#3f8a34', fx, fy + 2, 1, 2);
        P(c, fx, fy - 1); P(c, fx - 1, fy); P(c, fx + 1, fy); P(shade(c, -.25), fx, fy + 1); P(c === '#ffffff' ? '#ffd84a' : '#fff6d0', fx, fy);
      }
      break;
    }
    case T.PATH: {
      P('#958a74', 0, 0, 16, 16);
      for (let row = 0; row < 4; row++) {
        const gy = ty * 4 + row, off = (gy % 2) * 4;
        for (let sx = -off; sx < 16; sx += 8) {
          const gid = Math.floor((x + sx + off) / 8), h = hash(gid, gy, 3);
          const c = h < .25 ? '#c2b7a1' : h < .5 ? '#b8ad96' : h < .75 ? '#cbc1ab' : '#b1a68e';
          const a0 = Math.max(sx + 1, 0), a1 = Math.min(sx + 8, 16); if (a1 <= a0) continue;
          P(c, a0, row * 4, a1 - a0, 3); P(shade(c, .22), a0, row * 4, a1 - a0, 1); if (sx + 1 >= 0) P(shade(c, .15), sx + 1, row * 4, 1, 3);
          P(shade(c, -.14), a0, row * 4 + 2, a1 - a0, 1);
          if (h > .9 && sx + 4 >= 0 && sx + 4 < 16) P('#7aa058', sx + 4, row * 4 + 3, 1, 1);
        }
      }
      break;
    }
    case T.DIRT: P('#8a6a4a', 0, 0, 16, 16); if (r > .5) P('#7a5c3e', 4, 9, 3, 1); break;
    case T.FLOOR: {
      const c = (tx + ty) % 2 ? '#d6cdbd' : '#cbc1ae'; P(c, 0, 0, 16, 16);
      P(shade(c, .3), 0, 0, 16, 1); P(shade(c, .2), 0, 1, 1, 15); P(shade(c, -.12), 1, 15, 15, 1); P(shade(c, -.12), 15, 1, 1, 14);
      for (let i = 0; i < 4; i++) P(shade(c, -.06), 2 + (hash(tx, ty, i) * 12 | 0), 2 + (hash(ty, tx, i) * 12 | 0), 2, 1);
      const dot = '#7a6c5c'; P(dot, 0, 0); P(dot, 15, 0); P(dot, 0, 15); P(dot, 15, 15);
      break;
    }
    case T.CARPET: {
      P('#9a2227', 0, 0, 16, 16);
      for (let i = 0; i < 6; i++) P(i & 1 ? '#a52a2f' : '#8c1d22', hash(tx, ty, i) * 15 | 0, hash(ty, tx, i) * 15 | 0, 2, 1);
      if (ty % 2 === 0) { P('#c79a3a', 7, 5, 2, 1); P('#c79a3a', 6, 6, 4, 2); P('#c79a3a', 7, 8, 2, 1); P('#7a1418', 7, 6, 2, 2); }
      if (map.get(tx - 1, ty) !== T.CARPET) { P('#6e161a', 0, 0, 1, 16); P('#d7b14a', 1, 0, 1, 16); P('#c79a3a', 3, 0, 1, 16); }
      if (map.get(tx + 1, ty) !== T.CARPET) { P('#6e161a', 15, 0, 1, 16); P('#d7b14a', 14, 0, 1, 16); P('#c79a3a', 12, 0, 1, 16); }
      break;
    }
    case T.MARBLE: case T.STEP: {
      const c = '#eee8dd'; P(c, 0, 0, 16, 16);
      let vx = hash(tx, ty, 1) * 16 | 0, vy = 0;
      if (r > .35) for (let i = 0; i < 18; i++) { P(i % 3 ? '#dcd2c2' : '#cfc4b2', vx, vy); vy++; if (hash(tx, ty, i + 50) > .5) vx += hash(tx, ty, i + 60) > .5 ? 1 : -1; if (vx < 0 || vx > 15 || vy > 15) break; }
      P('#f9f6f0', 0, 0, 16, 1); P('#f9f6f0', 0, 0, 1, 16); P('#d8cfbf', 0, 15, 16, 1); P('#d8cfbf', 15, 0, 1, 16);
      const gd = '#c9a85a'; for (const [a, b, dx, dy] of [[0, 0, 1, 1], [15, 0, -1, 1], [0, 15, 1, -1], [15, 15, -1, -1]]) { P(gd, a, b); P(gd, a + dx, b); P(gd, a, b + dy); }
      if (t === T.STEP) { P('#f8f4ec', 0, 9, 16, 1); P('#ddd3c3', 0, 10, 16, 2); P('#c7bca9', 0, 12, 16, 2); P('#a99d88', 0, 14, 16, 2); P('#d7b14a', 0, 9, 16, 1); }
      break;
    }
    case T.ASPHALT: {
      P('#55565d', 0, 0, 16, 16);
      for (let i = 0; i < 9; i++) P(hash(tx, ty, i) > .5 ? '#60616a' : '#4a4b52', hash(ty, tx, i) * 15 | 0, hash(tx, ty, i + 7) * 15 | 0, 1 + (i & 1), 1);
      if (r > .9) { P('#45464c', 3, 8, 6, 2); P('#3e3f45', 4, 9, 4, 1); }
      if (tx % 2 === 0) { P('#e4e4da', 0, 1, 1, 10); P('#b8b8b0', 0, 11, 1, 1); }
      break;
    }
    case T.WOOD: {
      for (let k = 0; k < 4; k++) {
        const pid = hash(tx >> 1, ty * 4 + k, 9), c = pid < .25 ? '#b07a4a' : pid < .5 ? '#a6703f' : pid < .75 ? '#b98452' : '#a8743f';
        P(c, 0, k * 4, 16, 4); P(shade(c, .18), 0, k * 4, 16, 1); P(shade(c, -.32), 0, k * 4 + 3, 16, 1);
        const sx = (hash(tx, ty * 4 + k, 4) * 16) | 0; if ((tx + k) % 2) P(shade(c, -.4), sx, k * 4, 1, 3);
        P(shade(c, -.12), (hash(tx, k, ty) * 12 | 0) + 1, k * 4 + 1, 3, 1); P(shade(c, -.12), (hash(k, tx, ty) * 10 | 0) + 4, k * 4 + 2, 4, 1);
      }
      break;
    }
    case T.DOOR: {
      const base = map.get(tx, ty - 1);
      const flo = base === T.CARPET ? '#9a2227' : base === T.WOOD ? '#b07a4a' : base === T.FLOOR ? '#cbc1ae' : '#b9ae99';
      P(flo, 0, 0, 16, 16);
      P('#a89c86', 0, 10, 16, 6); P('#c7bca9', 0, 10, 16, 1); P('#8a7e6a', 0, 15, 16, 1);
      P('#4a2e18', 0, 0, 2, 10); P('#6e4626', 1, 0, 1, 10); P('#4a2e18', 14, 0, 2, 10); P('#6e4626', 14, 0, 1, 10); P('#d7b14a', 1, 4); P('#d7b14a', 14, 4);
      break;
    }
    case T.FENCE: {
      grassBase(g, tx, ty, x, y);
      const vert = map.get(tx, ty - 1) === T.FENCE || map.get(tx, ty + 1) === T.FENCE;
      const horz = map.get(tx - 1, ty) === T.FENCE || map.get(tx + 1, ty) === T.FENCE;
      if (horz) {
        P('#00000030', 0, 14, 16, 2);
        P('#8e887e', 0, 11, 16, 3); P('#b6afa2', 0, 11, 16, 1); P('#6e695f', 0, 13, 16, 1);
        P('#24242c', 0, 3, 16, 1); P('#24242c', 0, 8, 16, 1);
        for (let i = 1; i < 16; i += 3) { P('#2e2e38', i, 1, 1, 10); P('#4a4a58', i, 2, 1, 2); P('#d7b14a', i, 0, 1, 1); }
        if (tx % 6 === 0) { P('#9a9286', 4, 0, 8, 14); P('#cfc6b6', 4, 0, 8, 2); P('#e8e0d0', 5, 0, 6, 1); P('#b6ad9e', 4, 2, 2, 11); P('#7e776c', 11, 2, 1, 11); }
      }
      if (vert) { P('#00000030', 10, 0, 2, 16); P('#8e887e', 5, 0, 6, 16); P('#b6afa2', 5, 0, 1, 16); P('#6e695f', 10, 0, 1, 16); for (let i = 1; i < 16; i += 4) { P('#2e2e38', 6, i, 4, 1); P('#d7b14a', 7, i, 2, 1); } }
      if (!horz && !vert) { P('#8e887e', 4, 2, 8, 12); P('#cfc6b6', 4, 2, 8, 2); }
      break;
    }
    case T.ROCK: {
      grassBase(g, tx, ty, x, y);
      P('#3e3f47', 0, 2, 16, 14);
      const bl = [[4, 6, 5], [11, 5, 4], [8, 12, 5], [2, 13, 3], [14, 12, 3]];
      for (let i = 0; i < bl.length; i++) {
        const [cx, cy, rr] = bl[i], c = i % 2 ? '#6a6c76' : '#767883';
        disc(g, shade(c, -.3), x + cx, y + cy + 1, rr); disc(g, c, x + cx, y + cy, rr - 1); disc(g, shade(c, .25), x + cx - 1, y + cy - 1, Math.max(1, rr - 3));
      }
      if (r > .4) { P('#4f7f3e', 1, 3, 3, 2); P('#6a9a4e', 2, 3, 1, 1); }
      if (r > .7) { P('#3f7a3a', 12, 8, 2, 3); P('#5f9a4a', 13, 8, 1, 1); P('#3f7a3a', 10, 10, 1, 2); }
      P('#2a2a32', 0, 15, 16, 1);
      break;
    }
    case T.WALL: case T.TWALL: {
      const tw = t === T.TWALL;
      const top = tw ? '#e4c6b4' : '#ebdfc6', face = tw ? '#c98f74' : '#d6c09a', dark = tw ? '#94604a' : '#a78e66';
      const openBelow = !isW(tx, ty + 1);
      P(top, 0, 0, 16, 16);
      for (let i = 0; i < 3; i++) P(shade(top, -.05), hash(tx, ty, i) * 14 | 0, hash(ty, tx, i) * 14 | 0, 2, 1);
      if (openBelow) {
        P(face, 0, 5, 16, 11);
        const courses = tw ? [5, 8, 11] : [5, 9];
        courses.forEach((cy, ci) => {
          const hgt = tw ? 3 : 4, off = (ci + tx) % 2 ? (tw ? 3 : 4) : 0, bw = tw ? 6 : 8;
          P(dark, 0, cy + hgt - 1, 16, 1);
          for (let bx = -off; bx < 16; bx += bw) { if (bx >= 0) P(dark, bx, cy, 1, hgt - 1); if (bx + 1 >= 0) P(shade(face, .2), bx + 1, cy, Math.min(bw - 2, 15 - bx), 1); }
        });
        P(shade(dark, -.15), 0, 13, 16, 3); P(shade(dark, .25), 0, 13, 16, 1);
        P('#fff6e0', 0, 4, 16, 1); P(shade(top, -.18), 0, 5, 16, 1);
      }
      if (!isW(tx, ty - 1)) { P(OUTLINE, 0, 0, 16, 1); P(shade(top, .3), 0, 1, 16, 1); }
      if (!isW(tx - 1, ty)) P(OUTLINE, 0, 0, 1, openBelow ? 5 : 16);
      if (!isW(tx + 1, ty)) P(OUTLINE, 15, 0, 1, openBelow ? 5 : 16);
      break;
    }
    default: P('#f0f', 0, 0, 16, 16);
  }
}

/* ------------------------------------------------------------------ PROPS
   Mỗi hàm vẽ nhận (g, p, t, S) với p.x,p.y = góc trên-trái (px), t = thời gian (s).
   Phần tĩnh được vẽ một lần vào canvas có viền (cachedSprite), phần động vẽ mỗi khung. */
function pp(g) { return (c, x, y, w = 1, h = 1) => { if (w > 0 && h > 0) { g.fillStyle = c; g.fillRect(x, y, w, h); } }; }
function sbox(g, c, x, y, w, h) { const r = R(c), P = pp(g); P(r.b, x, y, w, h); P(r.h, x, y, w, 1); P(r.h, x, y, 1, h); P(r.s, x, y + h - 1, w, 1); P(r.s, x + w - 1, y, 1, h); }
function softShadow(g, x, y, w, h) { g.fillStyle = 'rgba(24,14,36,.22)'; g.fillRect(x + 2, y, w - 4, h); g.fillRect(x, y + 1, w, h - 2); }
const WOOD = '#7a4f2c', WOOD_D = '#5a3a20', WOOD_L = '#9a6a40', CREAM = '#f7f3ea';
function litCol(S) { return S.lit.hex === '#f4efe6' ? '#e8c45a' : S.lit.hex; }

/* Tượng thánh (tĩnh), 20×36, tâm ở giữa */
function paintStatue(g, kind) {
  const P = pp(g), sk = R('#f3dcc2');
  // bệ
  sbox(g, '#d8d2c6', 1, 27, 18, 9); P('#eee9df', 0, 26, 20, 2); P('#b8b0a2', 0, 27, 20, 1); P('#c8c0b2', 4, 29, 12, 4); P('#d7b14a', 7, 30, 6, 2);
  if (kind === 'mary') {
    const M = R('#5c8fd6'), W = R('#f4f0e6');
    P(W.b, 6, 9, 8, 17); P(W.h, 6, 9, 1, 17); P(W.s, 6, 24, 8, 2); P(W.s, 9, 15, 1, 9); P(W.s, 11, 16, 1, 8);
    P(M.b, 4, 2, 12, 3); P(M.b, 3, 5, 3, 20); P(M.b, 14, 5, 3, 20); P(M.h, 3, 5, 1, 18); P(M.s, 16, 5, 1, 20); P(M.b, 2, 18, 2, 7); P(M.b, 16, 18, 2, 7); P(M.s, 2, 24, 16, 1);
    P('#f4f0e6', 6, 2, 8, 2); P(W.s, 6, 3, 8, 1);
    P(sk.b, 7, 4, 6, 5); P(sk.s, 12, 5, 1, 4); P(sk.s, 8, 8, 4, 1); P(sk.d, 8, 6, 1, 1); P(sk.d, 11, 6, 1, 1); P('#d88a8a', 9, 7, 2, 1);
    P(M.b, 7, 12, 6, 1); P('#d7b14a', 9, 12, 2, 1);
    P(sk.b, 4, 16, 2, 2); P(sk.b, 14, 16, 2, 2); P(sk.s, 4, 17, 2, 1); P(sk.s, 14, 17, 2, 1);
    P('#e8eef4', 5, 25, 10, 2); P('#c8d4e0', 5, 26, 10, 1); P('#5a8a4a', 7, 25, 6, 1);
  } else if (kind === 'joseph') {
    const M = R('#8a5a32'), Rb = R('#6e7a4a'), H = R('#5a3a20');
    P(Rb.b, 6, 9, 8, 17); P(Rb.h, 6, 9, 1, 17); P(Rb.s, 6, 24, 8, 2);
    P(M.b, 4, 9, 3, 16); P(M.b, 13, 9, 3, 16); P(M.h, 4, 9, 1, 16); P(M.s, 15, 9, 1, 16); P(M.s, 4, 24, 12, 1); P(M.b, 6, 9, 8, 2);
    P(H.b, 6, 1, 8, 3); P(H.b, 5, 3, 2, 4); P(H.b, 13, 3, 2, 4); P(H.h, 7, 1, 3, 1);
    P(sk.b, 7, 3, 6, 5); P(sk.s, 12, 4, 1, 3); P(sk.d, 8, 5, 1, 1); P(sk.d, 11, 5, 1, 1);
    P(H.b, 7, 7, 6, 2); P(H.s, 8, 8, 4, 1);
    // Chúa Hài Đồng trên tay trái
    P(CREAM, 10, 11, 5, 6); P('#d8d2c6', 10, 16, 5, 1); P(sk.b, 11, 9, 3, 3); P('#e8c45a', 10, 8, 5, 1); P(sk.b, 9, 13, 2, 2);
    // cành huệ
    P('#3f7a3a', 4, 6, 1, 12); P(CREAM, 3, 4, 3, 2); P(CREAM, 4, 3, 1, 1); P(CREAM, 2, 7, 2, 1); P('#ffd84a', 4, 5, 1, 1); P(sk.b, 4, 14, 2, 2);
  } else {    // Thánh Tâm
    const M = R('#c8352e'), W = R('#f4f0e6'), H = R('#5a3a20');
    P(W.b, 6, 9, 8, 17); P(W.h, 6, 9, 1, 17); P(W.s, 6, 24, 8, 2); P(W.s, 10, 18, 1, 6);
    P(M.b, 4, 9, 3, 16); P(M.h, 4, 9, 1, 16); P(M.b, 12, 15, 4, 10); P(M.s, 15, 15, 1, 10); P(M.b, 7, 18, 6, 2); P(M.s, 4, 24, 12, 1); P(M.b, 6, 9, 2, 3);
    P(H.b, 6, 1, 8, 3); P(H.b, 5, 3, 2, 7); P(H.b, 13, 3, 2, 7); P(H.h, 7, 1, 3, 1);
    P(sk.b, 7, 3, 6, 5); P(sk.s, 12, 4, 1, 3); P(sk.d, 8, 5, 1, 1); P(sk.d, 11, 5, 1, 1); P(H.b, 8, 8, 4, 1);
    P(sk.b, 2, 13, 2, 2); P(sk.b, 16, 13, 2, 2); P('#c8352e', 2, 14, 1, 1); P('#c8352e', 17, 14, 1, 1); P(W.b, 3, 11, 2, 2); P(W.b, 15, 11, 2, 2);
  }
}
function paintTree(g, v) {
  const P = pp(g), pal = [['#2c5e26', '#3b7a31', '#4f9640', '#6db352'], ['#25502a', '#326a35', '#448843', '#5fa65a'], ['#2c5e26', '#3b7a31', '#4f9640', '#6db352'], ['#2f5a2a', '#3f7434', '#558f44', '#75ac58']][v];
  // thân
  P('#4a2e18', 13, 22, 7, 12); P('#6e4626', 14, 22, 4, 12); P('#8a5a32', 14, 23, 1, 10); P('#4a2e18', 11, 32, 3, 2); P('#4a2e18', 19, 32, 3, 2);
  // tán
  const blobs = [[16, 14, 13], [8, 15, 8], [24, 15, 8], [11, 8, 8], [21, 8, 8], [16, 5, 7]];
  for (const [cx, cy, r] of blobs) disc(g, pal[0], cx, cy + 1, r);
  for (const [cx, cy, r] of blobs) disc(g, pal[1], cx, cy, r - 1);
  for (const [cx, cy, r] of blobs) disc(g, pal[2], cx - 2, cy - 2, Math.max(2, r - 4));
  for (const [cx, cy, r] of blobs) disc(g, pal[3], cx - 3, cy - 3, Math.max(1, r - 7));
  const rnd = mulberry(v * 99 + 7);
  for (let i = 0; i < 40; i++) { const a = rnd() * 32, b = rnd() * 26; const d = Math.hypot(a - 16, b - 12); if (d < 12) P(rnd() < .5 ? pal[0] : pal[3], a | 0, b | 0, 2, 1); }
  if (v === 2) for (let i = 0; i < 16; i++) { const a = 4 + rnd() * 24, b = 2 + rnd() * 20; P('#ff5a9a', a | 0, b | 0, 2, 2); P('#ffb0d0', a | 0, b | 0, 1, 1); }
  if (v === 3) for (let i = 0; i < 14; i++) { const a = 4 + rnd() * 24, b = 2 + rnd() * 20; P('#ffd84a', a | 0, b | 0, 2, 2); P('#fff3b0', a | 0, b | 0, 1, 1); }
}

const DRAW = {
  pewBase(g, p) {                                       // bục quỳ + mặt ghế (vẽ dưới nhân vật)
    blit(g, cachedSprite('pewBase' + p.w, p.w, 10, g2 => {
      const P = pp(g2), w = p.w;
      P('#4a2e18', 0, 0, w, 4); P('#8a1d22', 1, 0, w - 2, 2); P('#a8323a', 1, 0, w - 2, 1);
      P(WOOD, 0, 4, w, 6); P(WOOD_L, 0, 4, w, 1); P(WOOD_D, 0, 9, w, 1); P(shade(WOOD, -.15), 0, 7, w, 1);
    }), p.x, p.y + 1);
  },
  pewBack(g, p) {                                       // lưng ghế (vẽ đè lên người ngồi)
    blit(g, cachedSprite('pewBack' + p.w, p.w + 2, 12, g2 => {
      const P = pp(g2), w = p.w;
      P('#6a4224', 1, 3, w, 8); P('#8a5a32', 1, 2, w, 2); P('#a8733f', 1, 2, w, 1); P('#4a2e18', 1, 10, w, 1);
      for (let i = 8; i < w - 4; i += 16) { P('#5a3820', i, 5, 12, 4); P('#7a4f2c', i, 5, 12, 1); P('#4a2e18', i, 8, 12, 1); }
      P('#4a2e18', 0, 0, 3, 11); P('#7a4f2c', 1, 0, 1, 10); P('#4a2e18', w - 1, 0, 3, 11); P('#7a4f2c', w, 0, 1, 10);
    }), p.x - 1, p.y + 4);
  },
  altar(g, p, t, S) {
    const { x, y, w } = p, lc = litCol(S);
    blit(g, cachedSprite('altar' + lc, w, 28, g2 => {
      const P = pp(g2), M = R('#e8e0d2'), L = R(lc), Gd = R('#d7b14a');
      P(M.b, 0, 6, w, 22); P(M.h, 0, 6, w, 1); P(M.s, 0, 26, w, 2); P(M.s, w - 1, 6, 1, 22);
      for (const px of [2, w - 10]) { P(M.h, px, 8, 8, 18); P(M.s, px + 7, 8, 1, 18); P('#c9a85a', px + 2, 10, 4, 1); P('#c9a85a', px + 2, 23, 4, 1); }
      P(L.b, 13, 8, w - 26, 17); P(L.h, 13, 8, w - 26, 1); P(L.s, 13, 24, w - 26, 1);
      P(Gd.b, 13, 8, w - 26, 1); P(Gd.b, 13, 24, w - 26, 1); P(Gd.b, 13, 8, 1, 17); P(Gd.b, w - 14, 8, 1, 17);
      const cx = w / 2 | 0; P(Gd.b, cx - 1, 11, 2, 11); P(Gd.b, cx - 5, 14, 10, 2); P(Gd.h, cx - 1, 11, 1, 11);
      for (let i = 16; i < w - 16; i += 6) P(Gd.s, i, 22, 2, 1);
      P(CREAM, 0, 0, w, 7); P('#ffffff', 0, 0, w, 1); P('#e4dccb', 0, 6, w, 1);
      for (let i = 0; i < w; i += 3) P('#e4dccb', i, 7, 2, 1);
    }), x, y - 2);
    // nến, hoa
    for (const cx of [x + 5, x + w - 7]) { rect(g, OUTLINE, cx - 2, y - 3, 6, 3); rect(g, '#d7b14a', cx - 1, y - 3, 4, 2); rect(g, OUTLINE, cx - 1, y - 14, 4, 12); rect(g, '#d7b14a', cx, y - 13, 2, 11); rect(g, '#fff3b0', cx, y - 13, 1, 11); rect(g, OUTLINE, cx - 1, y - 21, 4, 8); rect(g, CREAM, cx, y - 20, 2, 7); rect(g, '#ffffff', cx, y - 20, 1, 7); flame(g, cx + 1, y - 21, t); }
    for (const fx of [x + 14, x + w - 20]) { rect(g, OUTLINE, fx, y - 6, 6, 6); rect(g, '#d7b14a', fx + 1, y - 5, 4, 4); rect(g, '#3f7a3a', fx + 1, y - 9, 4, 3); rect(g, '#ffffff', fx, y - 11, 2, 2); rect(g, '#ffffff', fx + 4, y - 10, 2, 2); rect(g, '#ffd84a', fx + 2, y - 12, 2, 2); }
    if (S.massPhase && S.massPhase.book) { rect(g, OUTLINE, x + 25, y - 3, 14, 8); rect(g, '#7a2a2a', x + 26, y - 2, 12, 6); rect(g, '#fff8e8', x + 27, y - 2, 10, 4); rect(g, '#d8d0c0', x + 32, y - 2, 1, 4); rect(g, '#c8352e', x + 31, y + 2, 1, 3); }
    if (S.massPhase && S.massPhase.chalice) {
      const cx = x + w / 2 + 8; rect(g, OUTLINE, cx - 1, y - 7, 7, 9); rect(g, '#e8c45a', cx, y - 6, 5, 3); rect(g, '#fff3b0', cx, y - 6, 1, 2); rect(g, '#c89a2a', cx + 2, y - 3, 1, 3); rect(g, '#e8c45a', cx, y, 5, 1);
      rect(g, OUTLINE, x + w / 2 - 14, y - 4, 8, 6); rect(g, '#e8c45a', x + w / 2 - 13, y - 3, 6, 4); rect(g, '#fffaf0', x + w / 2 - 12, y - 4, 4, 2);
    }
  },
  tabernacle(g, p, t) {
    const { x, y } = p;
    blit(g, cachedSprite('tabern', 24, 30, g2 => {
      const P = pp(g2), Gd = R('#d4a83a');
      P(Gd.b, 2, 10, 20, 20); P(Gd.h, 2, 10, 1, 20); P(Gd.s, 21, 10, 1, 20); P(Gd.s, 2, 28, 20, 2);
      P(Gd.b, 0, 8, 24, 3); P(Gd.h, 0, 8, 24, 1); P(Gd.s, 0, 10, 24, 1);
      disc(g2, Gd.s, 12, 8, 6); disc(g2, Gd.b, 12, 7, 5); disc(g2, Gd.h, 10, 5, 2);
      P(Gd.b, 11, -1 + 1, 2, 4); P(Gd.b, 9, 1, 6, 1);
      P(Gd.s, 6, 13, 12, 13); P('#f0d070', 7, 14, 10, 11); P(Gd.s, 11, 16, 2, 7); P(Gd.s, 9, 18, 6, 2); P('#fff3b0', 7, 14, 1, 11);
      P('#c8352e', 4, 14, 1, 1); P('#c8352e', 19, 14, 1, 1); P('#5c8fd6', 4, 22, 1, 1); P('#5c8fd6', 19, 22, 1, 1);
    }), x, y - 8);
    if (Math.sin(t * 2) > .6) { rect(g, '#fffbe0', x + 9, y - 2, 1, 1); rect(g, '#fffbe0', x + 18, y + 6, 1, 1); }
  },
  lamp(g, p, t) { // đèn chầu đỏ
    const { x, y } = p, fl = Math.sin(t * 6) > 0 ? 1 : 0;
    g.fillStyle = 'rgba(255,80,60,.12)'; g.fillRect(x - 3, y - 3, 14, 14); g.fillStyle = 'rgba(255,80,60,.1)'; g.fillRect(x - 1, y - 5, 10, 18);
    rect(g, '#9a7a40', x + 3, y - 12, 1, 10); rect(g, '#9a7a40', x + 1, y - 3, 1, 3); rect(g, '#9a7a40', x + 6, y - 3, 1, 3);
    rect(g, OUTLINE, x, y - 1, 8, 9); rect(g, '#d7b14a', x, y - 1, 8, 2); rect(g, '#a8231e', x + 1, y + 1, 6, 6); rect(g, '#e04a3a', x + 1, y + 1, 2, 5); rect(g, '#ffb08a', x + 3, y + 2, 2, 2 + fl); rect(g, '#d7b14a', x + 2, y + 7, 4, 2);
  },
  crucifix(g, p) {
    blit(g, cachedSprite('crucifix', 26, 50, g2 => {
      const P = pp(g2), Wd = R('#6e4626'), sk = R('#f0d0a8');
      P(Wd.b, 10, 0, 6, 50); P(Wd.h, 10, 0, 1, 50); P(Wd.s, 15, 0, 1, 50); P(Wd.b, 0, 10, 26, 6); P(Wd.h, 0, 10, 26, 1); P(Wd.s, 0, 15, 26, 1);
      for (let i = 3; i < 48; i += 7) P(Wd.s, 12, i, 2, 1);
      P(CREAM, 9, 2, 8, 4); P('#b8b0a2', 9, 5, 8, 1); P('#5a3a20', 10, 3, 6, 1);
      P(sk.b, 2, 12, 22, 2); P(sk.h, 2, 12, 22, 1); P(sk.b, 1, 12, 1, 2); P(sk.b, 24, 12, 1, 2);
      P(sk.b, 11, 9, 4, 5); P('#3a2414', 10, 8, 6, 2); P('#5a7a3a', 10, 8, 6, 1); P(sk.s, 14, 10, 1, 4);
      P(sk.b, 11, 14, 4, 9); P(sk.h, 11, 14, 1, 9); P(sk.s, 14, 14, 1, 9); P(sk.s, 12, 17, 2, 1); P(sk.s, 12, 19, 2, 1);
      P(CREAM, 10, 23, 6, 4); P('#d8d2c6', 13, 24, 3, 3);
      P(sk.b, 11, 27, 2, 9); P(sk.b, 13, 27, 2, 9); P(sk.s, 13, 27, 1, 9); P('#a8231e', 12, 35, 2, 1); P('#a8231e', 12, 16, 1, 1);
      P(Wd.d, 11, 37, 4, 2);
    }), p.x, p.y);
  },
  ambo(g, p, t, S) {
    const lc = litCol(S);
    blit(g, cachedSprite('ambo' + lc, 22, 18, g2 => {
      const P = pp(g2), W = R('#8a5a32'), L = R(lc);
      P(W.b, 0, 3, 22, 15); P(W.h, 0, 3, 1, 15); P(W.s, 21, 3, 1, 15); P(W.s, 0, 17, 22, 1);
      P('#a8733f', 0, 0, 22, 4); P('#c08a58', 1, 0, 20, 1); P(W.s, 0, 3, 22, 1);
      P(L.b, 5, 5, 12, 12); P(L.h, 5, 5, 12, 1); P('#d7b14a', 5, 5, 12, 1); P('#d7b14a', 5, 16, 12, 1);
      P('#d7b14a', 10, 7, 2, 7); P('#d7b14a', 8, 9, 6, 2);
      P('#fff8e8', 6, 0, 10, 2); P('#d8d0c0', 10, 0, 1, 2);
    }), p.x - 1, p.y - 2);
  },
  chair(g, p) {
    blit(g, cachedSprite('chair', 18, 22, g2 => {
      const P = pp(g2), W = R('#7a4f2c'), V = R('#8a1d22');
      P(W.b, 0, 2, 18, 20); P(W.h, 0, 2, 1, 20); P(W.s, 17, 2, 1, 20);
      P(W.b, 3, 0, 12, 3); P('#d7b14a', 8, -0, 2, 2);
      P(V.b, 3, 4, 12, 10); P(V.h, 3, 4, 12, 1); P(V.s, 14, 4, 1, 10); P('#d7b14a', 8, 7, 2, 4); P('#d7b14a', 7, 8, 4, 1);
      P(V.b, 2, 15, 14, 5); P(V.h, 2, 15, 14, 1); P(W.d, 0, 20, 18, 2);
    }), p.x - 1, p.y - 2);
  },
  organ(g, p) {
    blit(g, cachedSprite('organ', 42, 26, g2 => {
      const P = pp(g2), W = R('#6e4626');
      for (let i = 0; i < 9; i++) { const h = 12 + [0, 3, 6, 3, 8, 3, 6, 3, 0][i], px = 3 + i * 4; P('#a8a49c', px, 12 - h + 9, 3, h); P('#e8e4dc', px, 12 - h + 9, 1, h); P('#6e6a62', px + 2, 12 - h + 9, 1, h); P('#3a3640', px, 12 - h + 16, 3, 1); }
      P(W.b, 0, 10, 42, 16); P(W.h, 0, 10, 42, 1); P(W.s, 41, 10, 1, 16); P(W.s, 0, 24, 42, 2);
      P(CREAM, 4, 17, 34, 4); for (let i = 0; i < 9; i++) P('#1a1420', 6 + i * 4, 17, 2, 2); P('#d8d0c0', 4, 20, 34, 1);
      P('#d7b14a', 2, 11, 38, 1);
    }), p.x - 1, p.y - 10);
  },
  bench(g, p) {
    blit(g, cachedSprite('bench' + p.w, p.w, 10, g2 => {
      const P = pp(g2), w = p.w;
      P('#2b2b33', 2, 6, 2, 4); P('#2b2b33', w - 4, 6, 2, 4);
      P('#8a5a32', 0, 0, w, 3); P('#a8733f', 0, 0, w, 1); P('#6e4626', 0, 3, w, 1); P('#9a6a40', 0, 4, w, 2); P('#6e4626', 0, 6, w, 1);
    }), p.x, p.y + 3);
  },
  statue(g, p, t) { // p.kind: mary | joseph | heart
    const { x, y } = p, k = p.kind;
    softShadow(g, x - 3, y + 30, 22, 4);
    if (k === 'heart' || k === 'joseph') { const a = .25 + Math.sin(t * 2) * .1; g.fillStyle = 'rgba(255,220,120,' + a + ')'; g.fillRect(x + 2, y - 7, 12, 1); g.fillRect(x + 1, y - 6, 1, 3); g.fillRect(x + 14, y - 6, 1, 3); }
    blit(g, cachedSprite('statue_' + k, 20, 36, g2 => paintStatue(g2, k)), x - 2, y - 4);
    if (k === 'mary') for (let i = 0; i < 7; i++) { const a = Math.PI * (.1 + i * .8 / 6); rect(g, Math.sin(t * 3 + i) > -.3 ? '#ffe680' : '#c8a84a', x + 8 + Math.cos(a) * 9, y - 1 - Math.sin(a) * 6, 1, 1); }
    if (k === 'heart') {
      rect(g, '#ffd84a', x + 6, y + 6, 4, 1); rect(g, '#ff3b3b', x + 6, y + 7, 4, 3); rect(g, '#ff8a6a', x + 6, y + 7, 1, 1); rect(g, '#a8231e', x + 7, y + 10, 2, 1); rect(g, '#ffd84a', x + 7, y + 4 + (Math.sin(t * 8) > 0 ? 0 : 1), 2, 2);
      const a = .35 + Math.sin(t * 2.4) * .25; g.fillStyle = 'rgba(255,230,120,' + a + ')';
      g.fillRect(x + 3, y + 8, 2, 1); g.fillRect(x + 11, y + 8, 2, 1); g.fillRect(x + 8, y + 2, 1, 1); g.fillRect(x + 4, y + 5, 1, 1); g.fillRect(x + 12, y + 5, 1, 1);
    }
  },
  candles(g, p, t, S) { // giá nến khấn
    const { x, y, w } = p;
    blit(g, cachedSprite('cstand' + w, w, 14, g2 => {
      const P = pp(g2); P('#5a4a30', 2, 11, 2, 3); P('#5a4a30', w - 4, 11, 2, 3);
      P('#b8902e', 0, 0, w, 5); P('#e8c45a', 0, 0, w, 1); P('#8a6a20', 0, 4, w, 1);
      P('#b8902e', 2, 5, w - 4, 6); P('#e8c45a', 2, 5, w - 4, 1); P('#8a6a20', 2, 10, w - 4, 1);
    }), x, y);
    const lit = S.candles[p.id] || []; const n = Math.floor(w / 4);
    for (let i = 0; i < n; i++) {
      const cx = x + 1 + i * 4, cy = y + (i % 2 ? 5 : 0), on = lit[i] && lit[i] > S.clock;
      rect(g, '#2a1a1a', cx, cy - 2, 3, 3); rect(g, on ? '#d8352e' : '#6a4a50', cx, cy - 2, 3, 2); rect(g, on ? '#ff8a6a' : '#8a6a70', cx, cy - 2, 1, 1);
      if (on) { rect(g, '#f7f3ea', cx + 1, cy - 5, 1, 3); flame(g, cx + 1, cy - 6, t + i); g.fillStyle = 'rgba(255,190,90,.18)'; g.fillRect(cx - 1, cy - 9, 5, 7); }
    }
  },
  font(g, p, t) {
    const { x, y } = p;
    blit(g, cachedSprite('font', 14, 16, g2 => {
      const P = pp(g2), St = R('#d8d2c6');
      P(St.s, 5, 10, 4, 5); P(St.b, 3, 14, 8, 2); disc(g2, St.b, 7, 6, 6); disc(g2, St.h, 6, 5, 4); disc(g2, '#5a8ab8', 7, 6, 4); disc(g2, '#7fb8e6', 7, 5, 3);
    }), x + 1, y);
    if (Math.sin(t * 2 + x) > .4) rect(g, '#d8f0ff', x + 6, y + 4, 2, 1);
  },
  box(g, p) {
    blit(g, cachedSprite('dbox', 12, 14, g2 => { const P = pp(g2); sbox(g2, '#7a4f2c', 0, 0, 12, 14); P('#1a1420', 3, 2, 6, 1); P('#d7b14a', 5, 6, 2, 6); P('#d7b14a', 3, 8, 6, 2); P('#fff3b0', 5, 6, 1, 1); }), p.x + 2, p.y + 1);
  },
  confessional(g, p, t, S) {
    const { x, y } = p;
    blit(g, cachedSprite('confess', 48, 36, g2 => {
      const P = pp(g2), W = R('#6e4626'), C = R('#5a2a5a');
      P(W.b, 0, 4, 48, 32); P(W.h, 0, 4, 1, 32); P(W.s, 47, 4, 1, 32);
      P(W.b, 2, 0, 44, 5); P('#8a5a32', 2, 0, 44, 1); P(W.s, 2, 4, 44, 1);
      P(W.b, 20, -0, 8, 4); P('#d7b14a', 23, 0, 2, 5); P('#d7b14a', 21, 1, 6, 1);
      for (const cx of [2, 34]) { P(C.b, cx, 9, 12, 24); P(C.h, cx, 9, 12, 1); for (let i = cx + 2; i < cx + 12; i += 3) P(C.s, i, 10, 1, 23); P('#d7b14a', cx, 9, 12, 1); disc(g2, W.b, cx + 6, 9, 3); }
      P(W.s, 16, 6, 16, 30); P('#3b2414', 18, 10, 12, 26); P(W.b, 18, 10, 12, 2); disc(g2, '#3b2414', 24, 10, 6, 1); P('#5a3a20', 19, 16, 10, 1);
      P(W.d, 0, 34, 48, 2);
    }), x, y - 4);
    const on = S.confessionOpen && p.main; rect(g, OUTLINE, x + 19, y + 29, 10, 4); rect(g, on ? '#5be08a' : '#ff5a5a', x + 20, y + 30, 8, 2);
    if (on) { g.fillStyle = 'rgba(91,224,138,.18)'; g.fillRect(x + 17, y + 27, 14, 8); }
  },
  station(g, p) { // khung tranh Đàng Thánh Giá trên tường
    const { x, y } = p;
    blit(g, cachedSprite('station', 10, 11, g2 => {
      const P = pp(g2); P('#b8902e', 0, 0, 10, 11); P('#e8c45a', 0, 0, 10, 1); P('#e8c45a', 0, 0, 1, 11); P('#e8e0d2', 1, 1, 8, 9);
      P('#8a5a32', 6, 2, 1, 7); P('#8a5a32', 4, 3, 5, 1); P('#7a6a8a', 3, 5, 2, 4); P('#f0d6b4', 3, 4, 2, 1); P('#d7b14a', 4, -0, 2, 1);
    }), x, y);
  },
  glass(g, p, t) { // cửa sổ kính màu
    const { x, y, h } = p, cols = ['#5c8fd6', '#c8352e', '#ffd84a', '#5be08a', '#c78bff', '#ff9a3c'];
    blit(g, cachedSprite('glass' + h + '_' + (p.seed || 0), 6, h, g2 => {
      const P = pp(g2); P('#3a3040', 0, 0, 6, h);
      for (let i = 0; i < h - 2; i += 3) for (let j = 0; j < 2; j++) { const c = cols[(i / 3 + j * 2 + (p.seed || 0)) % 6 | 0]; P(c, 1 + j * 2, 1 + i, 2, 2); P(shade(c, .35), 1 + j * 2, 1 + i, 1, 1); }
      P('#3a3040', 0, 0, 1, 1); P('#3a3040', 5, 0, 1, 1); P('#ffe680', 2, 1, 2, 1);
    }), x, y);
  },
  tree(g, p, t) {
    const { x, y } = p, v = (hash(p.x, p.y, 3) * 4) | 0, sway = Math.sin(t * 1.1 + x * .07) > .75 ? 1 : 0;
    g.fillStyle = 'rgba(20,40,20,.28)'; g.fillRect(x + 2, y + 25, 30, 5); g.fillRect(x + 5, y + 24, 24, 7);
    blit(g, cachedSprite('tree' + v, 33, 34, g2 => paintTree(g2, v)), x + sway, y - 6);
  },
  bike(g, p) {
    const { x, y } = p, c = p.color || '#c8352e';
    blit(g, cachedSprite('bike' + c, 10, 22, g2 => {
      const P = pp(g2), C = R(c);
      P('#24242c', 3, 0, 4, 6); P('#3a3a46', 4, 1, 2, 4); P('#24242c', 3, 16, 4, 6); P('#3a3a46', 4, 17, 2, 4);
      P(C.b, 1, 5, 8, 12); P(C.h, 1, 5, 1, 12); P(C.s, 8, 5, 1, 12); P(C.h, 2, 5, 6, 1);
      P('#2b2b33', 2, 8, 6, 6); P('#44444e', 3, 8, 4, 1);
      P('#c8c8c0', 0, 3, 10, 1); P('#2b2b33', 0, 3, 1, 1); P('#2b2b33', 9, 3, 1, 1); P('#fff3b0', 4, 0, 2, 1); P('#c8352e', 4, 21, 2, 1);
    }), x + 1, y);
  },
  sign(g, p) { // bảng thông báo
    const { x, y, w } = p;
    blit(g, cachedSprite('sign' + w, w, 19, g2 => {
      const P = pp(g2); P('#5e3b1f', 3, 11, 2, 8); P('#5e3b1f', w - 5, 11, 2, 8);
      sbox(g2, '#7a4f2c', 0, 0, w, 13); P('#efe3c8', 2, 2, w - 4, 9);
      for (let i = 0; i < 3; i++) P('#8a7a6a', 4, 4 + i * 2, w - 12 - (i * 5 % 9), 1);
      P('#c8352e', w - 7, 3, 3, 3); P('#5c8fd6', w - 11, 6, 4, 3); P('#f7f3ea', w - 10, 7, 2, 1);
    }), x, y);
  },
  desk(g, p) {
    const { x, y, w } = p;
    blit(g, cachedSprite('desk' + w + (p.paper ? 'p' : ''), w, 13, g2 => {
      const P = pp(g2); sbox(g2, '#8a5a32', 0, 0, w, 13); P('#a8733f', 0, 0, w, 3); P('#c08a58', 0, 0, w, 1); P('#6e4626', 2, 5, w - 4, 1);
      if (p.paper) { P('#f7f3ea', 3, 1, 7, 2); P('#c8c0b0', 4, 2, 5, 1); P('#5c8fd6', w - 10, 0, 5, 2); P('#2b2b33', w / 2, 0, 1, 2); }
    }), x, y);
  },
  board(g, p) {
    const { x, y, w } = p;
    blit(g, cachedSprite('board' + w, w, 13, g2 => {
      const P = pp(g2); P('#8a5a32', 0, 0, w, 13); P('#2f4a3a', 1, 1, w - 2, 10); P('#3a5a48', 1, 1, w - 2, 1);
      P('#f7f3ea', 4, 3, 14, 1); P('#f7f3ea', 4, 6, 22, 1); P('#f7f3ea', 4, 8, 10, 1); P('#ffd84a', 30, 4, 6, 1); P('#f7f3ea', 40, 3, 1, 5); P('#f7f3ea', 38, 5, 5, 1); P('#a8733f', 0, 11, w, 2);
    }), x, y);
  },
  piano(g, p) {
    blit(g, cachedSprite('piano', 32, 16, g2 => { const P = pp(g2); P('#1a1420', 0, 0, 32, 16); P('#3a3040', 1, 1, 30, 2); P('#f7f3ea', 2, 10, 28, 4); for (let i = 0; i < 9; i++) P('#1a1420', 4 + i * 3, 10, 1, 2); P('#d7b14a', 13, 4, 6, 1); }), p.x, p.y);
  },
  cabinet(g, p) {
    blit(g, cachedSprite('cabinet', 16, 21, g2 => { const P = pp(g2); sbox(g2, '#7a6a5a', 0, 0, 16, 21); sbox(g2, '#9a8a7a', 1, 2, 14, 7); sbox(g2, '#9a8a7a', 1, 11, 14, 7); P('#d7b14a', 7, 4, 2, 1); P('#d7b14a', 7, 13, 2, 1); }), p.x, p.y - 6);
  },
  stall(g, p, t) { // quầy đồ đạo đức
    const { x, y, w } = p;
    blit(g, cachedSprite('stall' + w, w, 30, g2 => {
      const P = pp(g2);
      P('#6e4626', 1, 6, 2, 10); P('#6e4626', w - 3, 6, 2, 10);
      for (let i = 0; i < w; i += 8) { const c = (i / 8) % 2 ? '#f7f3ea' : '#5c8fd6'; P(c, i, 0, 8, 7); P(shade(c, .25), i, 0, 8, 1); P(shade(c, -.25), i, 6, 8, 1); P(c, i + 2, 7, 4, 1); }
      sbox(g2, '#8a5a32', 0, 15, w, 15); P('#a8733f', 0, 15, w, 3); P('#c08a58', 0, 15, w, 1);
      const items = [['#f7f3ea', 2, 4], ['#c8352e', 3, 3], ['#d7b14a', 2, 5], ['#5c8fd6', 4, 3], ['#5be08a', 3, 3], ['#c78bff', 2, 4]];
      items.forEach(([c, iw, ih], i) => { const ix = 4 + i * 10; P(shade(c, -.3), ix, 17 - ih + 2, iw + 2, ih); P(c, ix, 17 - ih + 2, iw + 1, ih - 1); P(shade(c, .4), ix, 17 - ih + 2, 1, 1); });
      for (let i = 0; i < 4; i++) { P('#d7b14a', 6 + i * 14, 9, 1, 4); P('#d7b14a', 5 + i * 14, 10, 3, 1); }
    }), x, y - 13);
  },
  gate(g, p, t) {
    const { x, y, w } = p;
    blit(g, cachedSprite('gate' + w, w + 8, 66, g2 => {
      const P = pp(g2), St = R('#e8dcc2'), Rf = R('#a8392e');
      for (const px of [0, w - 12]) { P(St.b, px, 18, 20, 48); P(St.h, px, 18, 1, 48); P(St.s, px + 19, 18, 1, 48); for (let yy = 24; yy < 62; yy += 6) P(St.s, px + 1, yy, 18, 1); P(St.h, px + 3, 18, 14, 2); P('#c8b890', px, 60, 20, 6); P('#a8986e', px, 65, 20, 1); P('#7a1f24', px + 6, 30, 8, 12); P('#d7b14a', px + 6, 30, 8, 1); }
      for (let i = 0; i < 9; i++) { const yy = 6 + i; P(i < 2 ? Rf.h : i > 6 ? Rf.s : Rf.b, 4 - i, yy, w + 2 * i, 1); }
      for (let xx = -4; xx < w + 12; xx += 4) P(Rf.d, xx, 14, 1, 1);
      P('#7a1f24', 6, 16, w - 4, 9); P('#9d2a30', 6, 16, w - 4, 1); P('#d7b14a', 6, 16, w - 4, 1); P('#d7b14a', 6, 24, w - 4, 1);
      P(Rf.s, 2, 6, w + 4, 1);
      const cx = (w + 8) / 2 | 0; P('#d7b14a', cx - 1, -6 + 6, 2, 8); P('#d7b14a', cx - 4, 2, 8, 2); P('#fff3b0', cx - 1, 0, 1, 6);
    }), x - 4, y - 58);
    g.fillStyle = '#ffd84a'; g.font = '8px monospace'; g.textAlign = 'center'; g.fillText('GIÁO XỨ BÌNH AN', x + w / 2, y - 35); g.textAlign = 'left';
  },
  facade(g, p) { const { x, y, w } = p; rect(g, '#d9c39b', x - 6, y - 8, w + 12, 6); rect(g, '#efe3c8', x - 6, y - 10, w + 12, 2); },
  tower(g, p, t, S) { // tháp chuông nhìn từ trên
    const { x, y } = p; const sw = S.bellSwing ? Math.sin(t * 10) * 3 : 0;
    blit(g, cachedSprite('tower', 32, 32, g2 => {
      const P = pp(g2); P('#3a3048', 0, 0, 32, 32); P('#4a4060', 2, 2, 28, 28); P('#5a4a3a', 2, 15, 28, 3); P('#7a6248', 2, 15, 28, 1); P('#5a4a3a', 15, 2, 3, 28); P('#7a6248', 15, 2, 1, 28);
      for (const [a, b] of [[3, 3], [26, 3], [3, 26], [26, 26]]) { P('#6a5a7a', a, b, 3, 3); }
    }), x, y);
    disc(g, OUTLINE, x + 16 + sw, y + 15, 8); disc(g, '#b8862a', x + 16 + sw, y + 15, 7); disc(g, '#d7a63a', x + 15 + sw, y + 14, 5); disc(g, '#f2cf6a', x + 13 + sw, y + 12, 2); disc(g, '#8a6420', x + 16 + sw, y + 15, 2);
  },
  rope(g, p, t, S) { const { x, y } = p; const sw = S.bellSwing ? Math.sin(t * 10) * 2 : 0; rect(g, OUTLINE, x + 6 + sw, y - 14, 4, 28); rect(g, '#c8a878', x + 7 + sw, y - 14, 2, 26); for (let i = 0; i < 26; i += 3) rect(g, '#a8885a', x + 7 + sw, y - 14 + i, 2, 1); rect(g, '#c8352e', x + 6 + sw, y + 10, 4, 4); rect(g, '#ff6a5a', x + 6 + sw, y + 10, 1, 2); },
  nativity(g, p, t, S) {
    const { x, y } = p;
    blit(g, cachedSprite('nativity', 84, 64, g2 => {
      const P = pp(g2), Wd = R('#6e4626'), Th = R('#c8a25a');
      P(Wd.b, 2, 14, 80, 50); P('#3a2414', 6, 20, 72, 40); P('#2a1a0e', 6, 20, 72, 4);
      P(Wd.b, 2, 14, 4, 50); P(Wd.b, 78, 14, 4, 50); P(Wd.h, 2, 14, 1, 50);
      for (let i = 0; i < 12; i++) { const yy = 2 + i; P(i < 2 ? Th.h : i > 9 ? Th.s : Th.b, 0 + Math.max(0, 6 - i), yy, 84 - 2 * Math.max(0, 6 - i), 1); }
      for (let xx = 2; xx < 82; xx += 3) P(Th.s, xx, 6 + (xx % 5), 1, 6);
      P(Th.d, 0, 13, 84, 1);
      P('#d8b45a', 6, 48, 72, 12); for (let i = 0; i < 12; i++) P('#c79a3a', 8 + i * 6, 50 + (i % 3) * 3, 4, 1); P('#b08a3a', 6, 48, 72, 1);
      // Đức Mẹ, Thánh Giuse
      const fig2 = (fx, fy, mantle, robe, kneel) => { const M = R(mantle), Rb = R(robe), sk = R('#f0d0a8'); P(Rb.b, fx + 1, fy + 6, 8, kneel ? 9 : 13); P(M.b, fx, fy + 1, 10, 6); P(M.b, fx, fy + 6, 2, kneel ? 9 : 13); P(M.b, fx + 8, fy + 6, 2, kneel ? 9 : 13); P(M.h, fx, fy + 1, 1, 12); P(sk.b, fx + 3, fy + 2, 4, 4); P(sk.s, fx + 6, fy + 3, 1, 3); P(M.s, fx, fy + (kneel ? 14 : 18), 10, 1); };
      fig2(22, 30, '#5c8fd6', '#f4f0e6', true); fig2(54, 26, '#8a5a32', '#6e7a4a', false); P('#8a5a32', 63, 22, 1, 24);
      // máng cỏ
      P(Wd.d, 34, 46, 16, 8); P(Wd.b, 35, 47, 14, 6); P(Wd.h, 35, 47, 14, 1); P('#e8c45a', 35, 45, 14, 2); P('#fff3b0', 37, 45, 2, 1);
      // chiên, bò
      P('#f4f0e6', 9, 51, 10, 6); P('#ffffff', 10, 51, 4, 1); P('#2b2b33', 17, 52, 3, 3); P('#2b2b33', 10, 57, 1, 2); P('#2b2b33', 16, 57, 1, 2);
      P('#8a6a4a', 64, 49, 12, 8); P('#a88a6a', 65, 49, 5, 1); P('#6e4a2c', 62, 49, 4, 5); P('#e8e0d0', 62, 48, 1, 1); P('#e8e0d0', 65, 48, 1, 1); P('#4a3020', 66, 57, 1, 2); P('#4a3020', 74, 57, 1, 2);
    }), x - 2, y - 14);
    const tw = Math.sin(t * 3) > 0; rect(g, '#ffd84a', x + 38, y - 22, 4, 4); rect(g, '#fff6c0', x + 39, y - 21, 2, 2); if (tw) { rect(g, '#fff6c0', x + 39, y - 26, 2, 12); rect(g, '#fff6c0', x + 34, y - 21, 12, 2); }
    if (S.lit.season === 'christmas') { rect(g, '#f7f3ea', x + 36, y + 30, 8, 4); rect(g, '#f0d6b4', x + 38, y + 29, 3, 3); g.fillStyle = 'rgba(255,240,170,.3)'; g.fillRect(x + 32, y + 24, 16, 12); }
  },
  grottoStatue(g, p, t) {
    const { x, y } = p;
    blit(g, cachedSprite('grottoNiche', 32, 44, g2 => {
      const P = pp(g2); disc(g2, '#2a2b32', 16, 18, 15, .9); P('#2a2b32', 2, 18, 28, 26);
      disc(g2, '#3a3c44', 16, 20, 12, .85); P('#3a3c44', 6, 20, 20, 24);
      for (let i = 0; i < 8; i++) { const a = i * .8; P('#3f7a3a', 16 + Math.cos(a) * 14 | 0, 18 + Math.sin(a) * 13 | 0, 2, 3); P('#5f9a4a', 16 + Math.cos(a) * 14 | 0, 18 + Math.sin(a) * 13 | 0, 1, 1); }
    }), x - 8, y - 8);
    g.fillStyle = 'rgba(255,240,180,' + (.1 + Math.sin(t * 1.5) * .05) + ')'; g.fillRect(x - 4, y - 4, 24, 34);
    DRAW.statue(g, { x, y, kind: 'mary' }, t);
    for (const [fx, c] of [[-3, '#ff6b8a'], [17, '#ffffff'], [-6, '#ffd84a'], [20, '#ff6b8a']]) { rect(g, '#2f6a28', fx, y + 31, 3, 2); rect(g, c, fx, y + 29, 3, 2); rect(g, shade(c, .4), fx, y + 29, 1, 1); }
  },
  kneeler(g, p) {
    blit(g, cachedSprite('kneeler' + p.w, p.w, 6, g2 => { const P = pp(g2); P('#5a3a22', 0, 0, p.w, 6); P('#8a1d22', 0, 0, p.w, 3); P('#a8323a', 0, 0, p.w, 1); P('#4a2e18', 0, 5, p.w, 1); }), p.x, p.y + 7);
  },
  lamppost(g, p, t, S) {
    const { x, y } = p, on = S.night > .3;
    if (on) { g.fillStyle = 'rgba(255,230,150,.16)'; g.fillRect(x - 6, y - 32, 28, 22); }
    blit(g, cachedSprite('lamppost', 12, 44, g2 => {
      const P = pp(g2); P('#24242c', 5, 8, 2, 33); P('#3a3a46', 5, 8, 1, 33); P('#24242c', 3, 39, 6, 3); P('#3a3a46', 3, 39, 6, 1); P('#24242c', 4, 14, 4, 1);
      P('#24242c', 2, 0, 8, 2); P('#24242c', 1, 2, 10, 1); P('#24242c', 2, 3, 1, 5); P('#24242c', 9, 3, 1, 5); P('#24242c', 2, 8, 8, 1); P('#d7b14a', 5, -0, 2, 1);
    }), x + 2, y - 28);
    rect(g, on ? '#fff3b0' : '#d8d2c6', x + 5, y - 25, 6, 5); rect(g, on ? '#ffffff' : '#eeeae0', x + 5, y - 25, 2, 2);
  },
  booth(g, p) {
    blit(g, cachedSprite('booth', 32, 24, g2 => { const P = pp(g2); sbox(g2, '#5c8fd6', 0, 0, 32, 24); P('#3a6ab0', 0, 0, 32, 3); P('#9fd2ee', 3, 4, 26, 8); P('#c8eaff', 3, 4, 26, 1); P('#7ab0d8', 3, 11, 26, 1); P('#f7f3ea', 6, 15, 20, 6); P('#c8352e', 9, 17, 14, 2); }), p.x, p.y - 8);
  },
  flowerpot(g, p) {
    blit(g, cachedSprite('fpot', 14, 15, g2 => { const P = pp(g2); P('#9a4a2a', 3, 7, 8, 8); P('#c8703f', 3, 7, 2, 8); P('#b5653a', 2, 6, 10, 2); disc(g2, '#2f6a28', 7, 4, 4); disc(g2, '#3f8a34', 6, 3, 3); P('#ff6b8a', 3, 1, 2, 2); P('#ffd84a', 9, 2, 2, 2); P('#ffffff', 6, 0, 2, 2); P('#ff6b8a', 8, 5, 2, 2); }), p.x + 1, p.y);
  },
  bush(g, p) {
    const v = (hash(p.x, p.y) * 3) | 0;
    g.fillStyle = 'rgba(20,40,20,.25)'; g.fillRect(p.x + 1, p.y + 11, 16, 4);
    blit(g, cachedSprite('bush' + v, 18, 14, g2 => {
      disc(g2, '#2c5e26', 9, 8, 6, 1.4); disc(g2, '#3b7a31', 8, 7, 5, 1.4); disc(g2, '#4f9640', 6, 5, 3, 1.3); disc(g2, '#6db352', 5, 4, 1);
      const P = pp(g2); if (v === 1) for (const [a, b] of [[4, 8], [10, 4], [13, 9], [7, 11]]) { P('#ff6b8a', a, b, 2, 2); P('#ffc0d0', a, b, 1, 1); }
      if (v === 2) for (const [a, b] of [[5, 9], [11, 5], [14, 8]]) { P('#ffffff', a, b, 2, 2); P('#ffd84a', a + 1, b + 1, 1, 1); }
    }), p.x, p.y);
  },
  cat(g, p, t) {      // mèo cam nằm ngủ, vẫy đuôi; được vuốt ve thì ngẩng đầu
    const { x, y } = p, awake = p.pet > 0, br = Math.sin(t * 2.2) > 0 ? 1 : 0, tail = Math.sin(t * 1.3) > .5;
    if (p.pet > 0) p.pet -= 1 / 60;
    g.fillStyle = 'rgba(24,14,36,.22)'; g.fillRect(x, y + 6, 14, 2);
    const P = (c, a, b, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
    P('#1a1420', 1, 1 - br, 11, 6 + br); P('#e8903a', 2, 2 - br, 9, 4 + br); P('#ffb060', 3, 2 - br, 5, 1); P('#c06a24', 4, 4, 1, 2); P('#c06a24', 7, 4, 1, 2);
    P('#1a1420', tail ? 11 : 12, tail ? 3 : 4, 3, 3); P('#e8903a', tail ? 12 : 12, tail ? 4 : 5, 1, 1);
    const hy = awake ? -2 : 1; P('#1a1420', -1, hy, 6, 5); P('#e8903a', 0, hy + 1, 4, 3); P('#1a1420', 0, hy - 1, 1, 1); P('#1a1420', 3, hy - 1, 1, 1); P('#ffb060', 0, hy + 1, 1, 1);
    if (awake) { P('#3a8a3a', 1, hy + 2, 1, 1); P('#3a8a3a', 3, hy + 2, 1, 1); P('#ff8a9a', 2, hy + 3, 1, 1); }
    else { P('#8a4a1a', 1, hy + 2, 1, 1); P('#8a4a1a', 3, hy + 2, 1, 1); if (Math.sin(t * .9) > .2) { g.fillStyle = '#cfe8ff'; g.fillRect(x - 3, y - 5 - (t * 3 % 3 | 0), 2, 1); } }
  },
  leaf(g, p) { const { x, y } = p; rect(g, shade(p.c || '#c79a3a', -.4), x, y + 1, 3, 1); rect(g, p.c || '#c79a3a', x, y, 3, 1); rect(g, p.c || '#c79a3a', x + 1, y + 1, 1, 1); },
  basket(g, p) { const { x, y } = p; rect(g, OUTLINE, x, y, 10, 6); rect(g, '#c79a5a', x + 1, y + 1, 8, 4); rect(g, '#a8733f', x + 1, y + 3, 8, 1); rect(g, '#8a6a30', x + 4, y - 6, 2, 6); },
  table(g, p) {
    blit(g, cachedSprite('table' + p.w, p.w, 14, g2 => { const P = pp(g2); P('#8a5a32', 1, 10, 2, 4); P('#8a5a32', p.w - 3, 10, 2, 4); sbox(g2, '#c08a58', 0, 0, p.w, 10); P('#d8a070', 0, 0, p.w, 2); P('#a8733f', 0, 9, p.w, 1); }), p.x, p.y);
  },
};
function fig(g, x, y, mantle, robe) { rect(g, OUTLINE, x - 1, y - 1, 10, 18); rect(g, robe, x, y + 5, 8, 11); rect(g, mantle, x, y, 8, 6); rect(g, '#f0d6b4', x + 2, y + 2, 4, 4); rect(g, mantle, x, y + 5, 2, 11); }
function flame(g, x, y, t) {
  const f = Math.sin(t * 13 + x) > 0, f2 = Math.sin(t * 7 + x * 3) > .3;
  rect(g, '#ff7a1e', x - 1, y - 1, 2, 2); rect(g, '#ffb02e', x - 1, y - 2 - (f2 ? 1 : 0), 2, 2); rect(g, '#fff3b0', x - (f ? 1 : 0), y - 3 - (f2 ? 1 : 0), 1, 2);
}
/* Tia nắng xuyên kính màu (ban ngày, vẽ cộng sáng) */
function drawRays(g, S, t) {
  const day = 1 - Math.min(1, S.night * 2); if (day <= 0) return;
  const cols = ['92,143,214', '200,53,46', '255,216,74', '91,224,138', '199,139,255'];
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0, y = 20; y <= 36; y += 4, i++) {
    for (const side of [0, 1]) {
      const wx = side ? 47 * 16 + 8 : 24 * 16 + 8, wy = y * 16, dir = side ? -1 : 1, a = (.05 + Math.sin(t * .4 + i) * .015) * day;
      for (let k = 0; k < 44; k++) { g.fillStyle = 'rgba(' + cols[(i + side * 2) % 5] + ',' + (a * (1 - k / 44)).toFixed(3) + ')'; g.fillRect(wx + dir * (k + 4), Math.round(wy + 2 + k * .5), 1, 12); }
    }
  }
  g.restore();
}
/* ------------------------------------------------------------------ MÀU: dải sáng tối
   Bóng ngả về tím lạnh, sáng ngả về vàng ấm (kiểu pixel art cổ điển) */
function hx(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h.slice(0, 6), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function toHex(r, g, b) { return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1); }
const _shadeC = new Map();
function shade(h, a) {
  const k = h + a; let v = _shadeC.get(k); if (v) return v;
  const [r, g, b] = hx(h);
  if (a < 0) { const t = -a; v = toHex(Math.round(r + (34 - r) * t), Math.round(g + (24 - g) * t), Math.round(b + (58 - b) * t)); }
  else { const t = a; v = toHex(Math.round(r + (255 - r) * t), Math.round(g + (247 - g) * t), Math.round(b + (220 - b) * t)); }
  _shadeC.set(k, v); return v;
}
function mix(a, b, t) { const A = hx(a), B = hx(b); return toHex(Math.round(A[0] + (B[0] - A[0]) * t), Math.round(A[1] + (B[1] - A[1]) * t), Math.round(A[2] + (B[2] - A[2]) * t)); }
const _rampC = new Map();
function R(c) { let r = _rampC.get(c); if (!r) { r = { h: shade(c, .32), b: c, s: shade(c, -.26), d: shade(c, -.5) }; _rampC.set(c, r); } return r; }

/* Viền chọn lọc: điểm trong suốt sát hình được tô bằng màu láng giềng pha tối */
function outlineCanvas(c) {
  const W = c.width, H = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data, out = new Uint8ClampedArray(d);
  const A = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 200;
  const NB = [[0, 1], [0, -1], [-1, 0], [1, 0]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4; if (d[i + 3] > 0) continue;
    let n = -1; for (const [dx, dy] of NB) if (A(x + dx, y + dy)) { n = ((y + dy) * W + x + dx) * 4; break; }
    if (n < 0) continue;
    out[i] = d[n] * .3 + 26 * .7; out[i + 1] = d[n + 1] * .3 + 18 * .7; out[i + 2] = d[n + 2] * .3 + 34 * .7; out[i + 3] = 255;
  }
  im.data.set(out); g.putImageData(im, 0, 0);
}
/* Hình tĩnh vẽ sẵn có viền, lưu cache */
const _sprC = new Map();
function cachedSprite(key, w, h, paint) {
  let c = _sprC.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2;
  const g = c.getContext('2d'); g.translate(1, 1); paint(g); g.setTransform(1, 0, 0, 1, 0, 0); outlineCanvas(c);
  _sprC.set(key, c); return c;
}
function blit(g, c, x, y) { g.drawImage(c, Math.round(x) - 1, Math.round(y) - 1); }
function disc(g, c, cx, cy, r, sx = 1) { g.fillStyle = c; for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy) * sx); g.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1); } }

/* ------------------------------------------------------------------ NHÂN VẬT
   look: {skin, hair, hairStyle, top, bottom, kind: normal|aodai|priest|nun|server|choir|old|kid, vest}
   Sprite 16×27, chân ở hàng dưới cùng. Hướng trái = lật hướng phải.
   pose: stand (frame 1 = chớp mắt) | walk (frame 0..3) | sit | kneel */
const SKINS = ['#f2d3b0', '#e8bf98', '#d6a67c', '#b98260', '#8e5c3e'];
const HAIRS = ['#1a1420', '#2e2018', '#4a3020', '#6e4a2c', '#a0a0a8'];
const TOPS = ['#f7f3ea', '#5c8fd6', '#c8352e', '#3f9a4a', '#ffd84a', '#c78bff', '#ff9a3c', '#3a3450', '#9fd2ee', '#e88fb4'];
const BOTTOMS = ['#2b2b33', '#3a3450', '#5a4a3a', '#1f2f4a', '#6e6e78', '#f7f3ea'];
const SPRITE_W = 16, SPRITE_H = 27;
const spriteCache = new Map();
const SHOE = '#4a3034', EYE = '#24182c', GOLD = '#e8c45a', CANE = '#7a4f2c';

function lookKey(l) { return [l.kind, l.skin, l.hair, l.hairStyle, l.top, l.bottom, l.vest || '', l.pray ? 1 : 0].join('|'); }
function geom(kid) { return kid ? { HT: 8, HH: 8, TT: 16, TH: 4, LT: 20 } : { HT: 3, HH: 9, TT: 12, TH: 7, LT: 19 }; }

function getSprite(look, dir, frame, pose) {
  const key = lookKey(look) + '|' + dir + frame + pose;
  let c = spriteCache.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = SPRITE_W; c.height = SPRITE_H;
  const g = c.getContext('2d');
  if (dir === 'left') { g.translate(SPRITE_W, 0); g.scale(-1, 1); g.drawImage(getSprite(look, 'right', frame, pose), 0, 0); }
  else { g.translate(0, 1); paintChar(g, look, dir, frame, pose); g.setTransform(1, 0, 0, 1, 0, 0); outlineCanvas(c); }
  spriteCache.set(key, c); return c;
}

function paintChar(g, L, dir, f, pose) {
  const P = (c, x, y, w = 1, h = 1) => { if (w > 0 && h > 0) { g.fillStyle = c; g.fillRect(x, y, w, h); } };
  const E = (x, y, w = 1, h = 1) => g.clearRect(x, y, w, h);
  const k = L.kind || 'normal', kid = k === 'kid', G = geom(kid);
  const walk = pose === 'walk', sit = pose === 'sit', kneel = pose === 'kneel', low = sit || kneel;
  const bob = walk && (f === 1 || f === 3) ? -1 : 0;
  const drop = low ? (kid ? 2 : 3) : 0;
  const ht = G.HT + drop + bob, tt = G.TT + drop + bob, TH = G.TH, lt = G.LT + bob, HH = G.HH;
  const tb = tt + TH - 1;                                   // hàng dưới cùng của thân
  const blink = !walk && f === 1, pray = kneel || !!L.pray;
  const side = dir === 'right', up = dir === 'up', down = dir === 'down';
  const robeC = k === 'priest' ? '#f4f0e6' : k === 'nun' ? '#ece8df' : k === 'server' ? '#a3262c' : k === 'choir' ? '#3a5aa0' : null;
  const robe = !!robeC, aodai = k === 'aodai', old = k === 'old';
  const S = R(L.skin), Hr = R(L.hair), B = R(aodai ? '#f4f0e6' : (L.bottom || '#2b2b33')), Sh = R(SHOE), Tp = R(robeC || L.top);
  const Bd = { h: B.b, b: B.s, s: B.d, d: B.d };
  const vested = k === 'priest' && L.vest && L.vest !== '#f7f3ea';
  const V = vested ? R(L.vest) : null;
  const shortSleeve = (k === 'normal' || kid) && !robe;
  const mouthC = mix(S.s, '#b04a52', .45), blushC = mix(S.b, '#ff7a7a', .3);
  const box = (r, x, y, w, h) => { P(r.b, x, y, w, h); if (w > 2) { P(r.h, x, y, 1, h); P(r.s, x + w - 1, y, 1, h); } };

  /* ---------- CHÂN ---------- */
  function legsFront() {
    if (low) return;
    const lifts = walk ? [f === 0 ? 1 : 0, f === 2 ? 1 : 0] : [0, 0];
    [[4, lifts[0]], [9, lifts[1]]].forEach(([x, lift]) => {
      const bot = 22 - lift, h = bot - lt + 1;
      if (kid) { P(B.b, x, lt, 3, 1); P(S.b, x, lt + 1, 3, h - 1); P(S.s, x + 2, lt + 1, 1, h - 1); }
      else { box(B, x, lt, 3, h); }
      const sy = 23 - lift; P(Sh.b, x, sy, 3, 2);
      if (down) P(Sh.h, x + 1, sy, 1, 1); else P(Sh.d, x, sy + 1, 3, 1);
    });
  }
  function legSide(r, xTop, xBot, lift) {
    const n = 22 - lt + 1 - lift;
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0, x = Math.round(xTop + (xBot - xTop) * t);
      if (kid && i > 0) { P(S.b, x, lt + i, 3, 1); P(S.s, x, lt + i, 1, 1); }
      else { P(r.b, x, lt + i, 3, 1); P(r.s, x, lt + i, 1, 1); }
    }
    const fy = 23 - lift; P(Sh.b, xBot, fy, 3, 2); P(Sh.b, xBot + 3, fy + 1, 1, 1); P(Sh.h, xBot + 1, fy, 1, 1);
  }
  function legsSide() {
    if (low) return;
    if (!walk) { legSide(Bd, 6, 6, 0); legSide(B, 7, 7, 0); return; }
    if (f === 0) { legSide(Bd, 6, 4, 0); legSide(B, 7, 9, 0); }
    else if (f === 1) { legSide(Bd, 6, 5, 1); legSide(B, 7, 7, 0); }
    else if (f === 2) { legSide(Bd, 6, 9, 0); legSide(B, 7, 4, 0); }
    else { legSide(Bd, 6, 6, 0); legSide(B, 7, 6, 1); }
  }
  /* ---------- PHẦN DƯỚI KHI NGỒI / QUỲ ---------- */
  function lowerFront(r) {
    if (sit) { P(r.b, 4, tb + 1, 8, 2); P(r.h, 4, tb + 1, 8, 1); P(r.s, 11, tb + 1, 1, 2); if (!up) { P(Sh.b, 4, tb + 3, 3, 1); P(Sh.b, 9, tb + 3, 3, 1); } }
    else if (kneel) {
      if (up) { P(r.b, 4, tb + 1, 8, 2); P(r.s, 7, tb + 1, 2, 2); P(Sh.b, 4, tb + 3, 3, 1); P(Sh.b, 9, tb + 3, 3, 1); P(Sh.h, 5, tb + 3, 1, 1); P(Sh.h, 10, tb + 3, 1, 1); }
      else { P(r.b, 4, tb + 1, 3, 3); P(r.b, 9, tb + 1, 3, 3); P(r.h, 4, tb + 1, 1, 3); P(r.s, 6, tb + 1, 1, 3); P(r.s, 11, tb + 1, 1, 3); P(r.s, 4, tb + 3, 3, 1); P(r.s, 9, tb + 3, 3, 1); }
    }
  }
  function lowerSide(r) {
    if (sit) { P(r.b, 6, tb + 1, 6, 2); P(r.h, 6, tb + 1, 6, 1); P(Sh.b, 11, tb + 3, 3, 1); }
    else if (kneel) { P(r.b, 6, tb + 1, 3, 2); P(r.s, 3, tb + 3, 6, 1); P(Sh.b, 1, tb + 2, 2, 2); }
  }

  /* ---------- ÁO DÒNG / ÁO CHÙNG (che chân) ---------- */
  function robeBody() {
    const bottom = low ? tb + (kneel ? 3 : 2) : 23;
    for (let y = tt; y <= bottom; y++) {
      const wide = !low && y >= lt ? 1 : 0;
      if (side) { const x0 = 5 - wide, x1 = 10 + (wide && walk && (f === 0 || f === 2) ? 1 : 0); P(Tp.b, x0, y, x1 - x0 + 1, 1); P(Tp.s, x0, y, 1, 1); }
      else { P(Tp.b, 4 - wide, y, 8 + wide * 2, 1); P(Tp.h, 4 - wide, y, 1, 1); P(Tp.s, 11 + wide, y, 1, 1); }
    }
    if (!low) {
      if (side) P(Tp.s, 4, 23, 7, 1); else { P(Tp.s, 3, 23, 10, 1); P(Tp.s, 6, lt + 1, 1, 22 - lt); P(Tp.s, 9, lt + 1, 1, 22 - lt); }
      // bàn chân thò ra dưới gấu áo
      if (side) { if (!walk || f === 1 || f === 3) P(Sh.b, 8, 24, 4, 1); else if (f === 0) P(Sh.b, 10, 24, 3, 1); else { P(Sh.b, 5, 24, 3, 1); P(Sh.b, 9, 24, 2, 1); } }
      else { if (!walk || f !== 2) P(Sh.b, 5, 24, 2, 1); if (!walk || f !== 0) P(Sh.b, 9, 24, 2, 1); }
    } else if (kneel && up) { P(Sh.b, 4, tb + 3, 3, 1); P(Sh.b, 9, tb + 3, 3, 1); }
    else if (sit && !up) { if (side) P(Sh.b, 11, tb + 3, 3, 1); else { P(Sh.b, 4, tb + 3, 3, 1); P(Sh.b, 9, tb + 3, 3, 1); } }
  }

  /* ---------- THÂN ---------- */
  function torso() {
    if (side) { box(Tp, 5, tt, 6, TH); P(Tp.s, 5, tt, 1, TH); P(Tp.h, 6, tt, 4, 1); }
    else { box(Tp, 4, tt, 8, TH); E(4, tt); E(11, tt); P(Tp.h, 5, tt, 6, 1); }
    if (!robe && !aodai) { if (side) P(B.s, 5, tb, 6, 1); else { P(B.s, 4, tb, 8, 1); if (down && !kid) P(GOLD, 7, tb, 2, 1); } }
    if (down && !robe) {
      if (aodai) { P(Tp.h, 6, tt, 4, 1); P(Tp.s, 8, tt + 1, 1, 1); P(Tp.s, 9, tt + 2, 1, 1); P(Tp.s, 10, tt + 3, 1, 1); }
      else { P(S.b, 7, tt, 2, 1); P(S.s, 7, tt + 1, 2, 1); P(shade(Tp.b, .5), 6, tt, 1, 1); P(shade(Tp.b, .5), 9, tt, 1, 1); if (old) P(Tp.s, 8, tt + 2, 1, TH - 3); }
    }
    if (aodai) {   // tà áo dài
      if (low) { if (!up && sit) { P(Tp.b, 5, tb + 1, 6, 2); P(Tp.h, 5, tb + 1, 1, 2); } }
      else if (side) { const sw = walk ? (f === 0 ? 1 : f === 2 ? -1 : 0) : 0; P(Tp.b, 8 + sw, tb + 1, 3, 21 - tb); P(Tp.h, 8 + sw, tb + 1, 1, 21 - tb); P(Tp.s, 4 - sw, tb + 1, 2, 20 - tb); }
      else { const sw = walk ? (f === 0 ? -1 : f === 2 ? 1 : 0) : 0; P(Tp.b, 5 + sw, tb + 1, 6, 21 - tb); P(Tp.h, 5 + sw, tb + 1, 1, 21 - tb); P(Tp.s, 10 + sw, tb + 1, 1, 21 - tb); P(Tp.s, 5 + sw, 21, 6, 1); }
    }
    if (k === 'nun' && down) { P(GOLD, 7, tt + 2, 2, 1); P(GOLD, 7, tt + 1, 1, 3); P('#7a6a5a', 4, tb, 8, 1); }
    if (k === 'choir') { if (!side) { P('#f4f0e6', 5, tt, 6, 1); P(GOLD, up ? 7 : 5, tt + 1, 1, TH + (low ? 0 : 3)); if (!up) P(GOLD, 10, tt + 1, 1, TH + (low ? 0 : 3)); } else P('#f4f0e6', 8, tt, 3, 1); }
    if (k === 'server') {    // áo các-ta trắng khoác ngoài áo đỏ
      const W = R('#f4f0e6'), bot = Math.min(low ? tb + 1 : lt + 2, 23);
      if (side) { P(W.b, 4, tt, 8, bot - tt + 1); P(W.s, 4, tt, 1, bot - tt + 1); for (let x = 4; x < 12; x += 2) P(W.s, x, bot, 1, 1); }
      else { P(W.b, 3, tt, 10, bot - tt + 1); P(W.h, 3, tt, 1, bot - tt + 1); P(W.s, 12, tt, 1, bot - tt + 1); for (let x = 3; x < 13; x += 2) P(W.s, x, bot, 1, 1); P(Tp.b, 6, tt, 4, 1); if (down) P(Tp.s, 7, tt, 2, 1); }
    }
    if (k === 'priest' && !vested && down) { P(Tp.s, 7, tt + 1, 1, TH + (low ? 0 : 4)); P('#2b2b33', 4, tb, 8, 1); }
  }
  function chasuble() {
    if (!vested) return;
    const bot = low ? tb + 1 : Math.min(lt + 3, 23);
    for (let y = tt; y <= bot; y++) {
      if (side) { const x0 = y < tt + 2 ? 5 : 4; P(V.b, x0, y, 12 - x0, 1); P(V.s, x0, y, 1, 1); P(V.h, 10, y, 1, 1); }
      else { const x0 = y < tt + 2 ? 4 : 3, w = y < tt + 2 ? 8 : 10; P(V.b, x0, y, w, 1); P(V.h, x0, y, 1, 1); P(V.s, x0 + w - 1, y, 1, 1); }
    }
    if (side) P(V.s, 4, bot, 8, 1); else P(V.s, 3, bot, 10, 1);
    const Gd = R(GOLD);
    if (down) { P(Gd.b, 7, tt + 1, 2, bot - tt); P(Gd.h, 7, tt + 1, 1, bot - tt); P(Gd.b, 5, tt + 1, 1, 1); P(Gd.b, 6, tt + 2, 1, 1); P(Gd.b, 10, tt + 1, 1, 1); P(Gd.b, 9, tt + 2, 1, 1); P('#f4f0e6', 6, tt, 4, 1); }
    else if (up) { P(Gd.b, 7, tt + 1, 2, bot - tt); P(Gd.b, 5, tt + 3, 6, 1); P(Gd.h, 7, tt + 1, 1, bot - tt); }
    else P(Gd.b, 9, tt + 1, 1, bot - tt);
  }

  /* ---------- TAY ---------- */
  function armsFront() {
    const slv = (vested || k === 'server') ? R('#f4f0e6') : Tp;
    if (pray && !up) {
      P(slv.b, 3, tt + 1, 1, 2); P(slv.b, 12, tt + 1, 1, 2); P(slv.s, 4, tt + 3, 3, 1); P(slv.s, 9, tt + 3, 3, 1);
      P(S.b, 7, tt + 1, 2, 3); P(S.s, 8, tt + 1, 1, 3); P(S.h, 7, tt + 1, 1, 1); return;
    }
    if (pray && up) { P(slv.b, 3, tt + 1, 1, 3); P(slv.b, 12, tt + 1, 1, 3); return; }
    const sw = walk ? (f === 0 ? 1 : f === 2 ? -1 : 0) : 0;
    [[2, sw], [12, -sw]].forEach(([x, s]) => {
      const y0 = tt + 1, hy = y0 + (sit ? 3 : 4) + s;
      const sl = shortSleeve ? 2 : hy - y0;
      P(slv.b, x, y0, 2, sl); P(slv.s, x === 2 ? 3 : 13, y0, 1, sl);
      if (hy - y0 - sl > 0) { P(S.b, x, y0 + sl, 2, hy - y0 - sl); P(S.s, x === 2 ? 3 : 13, y0 + sl, 1, hy - y0 - sl); }
      P(S.b, x, hy, 2, 1); P(S.s, x, hy, 2, 1); P(S.b, x === 2 ? 2 : 13, hy, 1, 1);
    });
    if (old && !up && !low) { P(CANE, 14, tt + 5, 1, 24 - tt - 5); P(CANE, 13, tt + 5, 1, 1); P(shade(CANE, .3), 14, tt + 5, 1, 1); }
  }
  function armSide() {
    const slv = (vested || k === 'server') ? R('#f4f0e6') : Tp;
    if (pray) { P(slv.b, 7, tt + 1, 2, 2); P(slv.b, 8, tt + 3, 3, 1); P(slv.s, 8, tt + 3, 3, 1); P(S.b, 11, tt + 1, 2, 3); P(S.s, 12, tt + 1, 1, 3); return; }
    if (sit) { P(slv.b, 7, tt + 1, 2, 3); P(slv.s, 7, tt + 1, 1, 3); P(slv.b, 8, tt + 4, 2, 1); P(S.b, 10, tt + 4, 2, 1); return; }
    const xb = walk ? (f === 0 ? 5 : f === 2 ? 9 : 7) : 7, y0 = tt + 1, n = 4;
    for (let i = 0; i < n; i++) {
      const x = Math.round(7 + (xb - 7) * i / (n - 1)), isS = shortSleeve ? i < 2 : true;
      P(isS ? slv.b : S.b, x, y0 + i, 2, 1); P(isS ? slv.s : S.s, x, y0 + i, 1, 1);
    }
    P(S.b, xb, y0 + n, 2, 1); P(S.s, xb, y0 + n, 1, 1);
    if (old && !low) { P(CANE, 11, tt + 5, 1, 24 - tt - 5); P(CANE, 10, tt + 5, 1, 1); }
  }

  /* ---------- ĐẦU ---------- */
  function headFront(hy) {
    P(S.b, 3, hy, 10, HH); E(3, hy); E(12, hy); E(3, hy + HH - 1); E(12, hy + HH - 1);
    P(S.s, 12, hy + 1, 1, HH - 2); P(S.s, 4, hy + HH - 1, 8, 1); P(S.h, 4, hy + 3, 1, 2);
    const hs = L.hairStyle | 0, ey = hy + 4;
    if (k === 'nun') {
      const Vl = R('#4a5878');
      P(Vl.b, 4, hy - 1, 8, 1); P(Vl.b, 2, hy, 12, 3); P(Vl.h, 4, hy, 4, 1);
      P(Vl.b, 1, hy + 3, 3, HH + 3); P(Vl.b, 12, hy + 3, 3, HH + 3); P(Vl.s, 14, hy + 1, 1, HH + 5); P(Vl.h, 1, hy + 3, 1, HH);
      P('#f7f3ea', 4, hy + 2, 8, 1); P('#f7f3ea', 3, hy + 3, 1, HH - 4); P('#f7f3ea', 12, hy + 3, 1, HH - 4);
    } else {
      P(Hr.b, 4, hy - 1, 8, 1);
      if (hs === 3) { P(Hr.b, 3, hy, 10, 2); P(Hr.s, 3, hy + 1, 10, 1); P(Hr.h, 5, hy, 3, 1); }
      else { P(Hr.b, 3, hy, 10, 3); P(Hr.h, 5, hy - 1, 3, 1); P(Hr.h, 4, hy, 2, 1); P(Hr.s, 12, hy + 1, 1, 2); }
      if (hs === 0) { P(Hr.b, 3, hy + 3, 3, 1); P(Hr.b, 10, hy + 3, 3, 1); P(Hr.b, 9, hy + 3, 1, 1); P(Hr.s, 3, hy + 4, 1, 1); P(Hr.s, 12, hy + 4, 1, 1); }
      if (hs === 1) { P(Hr.b, 3, hy + 3, 3, 1); P(Hr.b, 10, hy + 3, 3, 1); P(Hr.b, 2, hy + 1, 2, HH + 2); P(Hr.h, 2, hy + 1, 1, 3); P(Hr.b, 12, hy + 1, 2, HH + 2); P(Hr.s, 13, hy + 1, 1, HH + 2); P(Hr.s, 2, hy + HH + 2, 2, 1); P(Hr.s, 12, hy + HH + 2, 2, 1); }
      if (hs === 2) { P(Hr.b, 6, hy - 3, 4, 1); P(Hr.b, 5, hy - 2, 6, 1); P(Hr.h, 6, hy - 3, 2, 1); P(Hr.s, 9, hy - 2, 2, 1); P(Hr.b, 3, hy + 3, 2, 1); P(Hr.b, 11, hy + 3, 2, 1); }
      if (hs !== 1) { P(S.b, 2, hy + 4, 1, 2); P(S.s, 13, hy + 4, 1, 2); }
    }
    // mặt
    if (blink || pray) { P(S.d, 4, ey + 1, 2, 1); P(S.d, 10, ey + 1, 2, 1); }
    else { P(EYE, 5, ey, 1, 2); P(EYE, 10, ey, 1, 2); P(shade(EYE, .35), 5, ey, 1, 1); P(shade(EYE, .35), 10, ey, 1, 1); }
    P(blushC, 4, ey + 2, 1, 1); P(blushC, 11, ey + 2, 1, 1);
    P(mouthC, 7, kid ? ey + 2 : ey + 3, 2, 1);
    if (old) { P(S.s, 4, ey - 1, 2, 1); P(S.s, 10, ey - 1, 2, 1); }
  }
  function headBack(hy) {
    P(S.b, 3, hy, 10, HH); E(3, hy); E(12, hy); E(3, hy + HH - 1); E(12, hy + HH - 1);
    const hs = L.hairStyle | 0;
    if (k === 'nun') { const Vl = R('#4a5878'); P(Vl.b, 4, hy - 1, 8, 1); P(Vl.b, 2, hy, 12, HH + 8); P(Vl.h, 4, hy, 4, 1); P(Vl.h, 2, hy + 1, 1, HH + 4); P(Vl.s, 13, hy + 1, 1, HH + 7); P(Vl.d, 2, hy + HH + 7, 12, 1); P('#f7f3ea', 2, hy + 2, 1, 2); P('#f7f3ea', 13, hy + 2, 1, 2); return; }
    P(S.b, 2, hy + 4, 1, 2); P(S.s, 13, hy + 4, 1, 2);
    const long = hs === 1, hBot = long ? HH + 4 : hs === 3 ? HH - 3 : HH - 2;
    P(Hr.b, 4, hy - 1, 8, 1); P(Hr.b, 3, hy, 10, hBot);
    if (long) { P(Hr.b, 2, hy + 2, 1, HH + 1); P(Hr.b, 13, hy + 2, 1, HH + 1); P(Hr.s, 3, hy + hBot - 1, 10, 1); P(Hr.s, 13, hy + 2, 1, HH + 1); P(Hr.s, 8, hy + 3, 1, hBot - 4); }
    P(Hr.h, 5, hy - 1, 3, 1); P(Hr.h, 4, hy, 2, 1); P(Hr.h, 3, hy + 1, 1, 2); P(Hr.s, 12, hy + 1, 1, hBot - 1);
    if (!long) { P(Hr.s, 4, hy + hBot - 1, 8, 1); E(3, hy + hBot - 1); E(12, hy + hBot - 1); P(S.s, 5, hy + hBot, 6, 1); }
    if (hs === 2) { P(Hr.s, 5, hy + 1, 6, 4); P(Hr.b, 6, hy + 1, 4, 3); P(Hr.h, 6, hy + 1, 2, 1); P(Hr.d, 6, hy + 4, 4, 1); }
    if (hs === 3) { for (let x = 4; x < 12; x += 2) P(Hr.s, x, hy + 2, 1, 1); }
  }
  function headSide(hy, ox) {
    const x0 = 4 + ox;
    P(S.b, x0, hy, 9, HH); E(x0, hy); E(x0 + 8, hy); E(x0, hy + HH - 1); E(x0 + 8, hy + HH - 1);
    P(S.b, x0 + 9, hy + 4, 1, 2); P(S.s, x0 + 1, hy + HH - 1, 6, 1); P(S.s, x0 + 9, hy + 5, 1, 1);
    const hs = L.hairStyle | 0, ey = hy + 4;
    if (k === 'nun') {
      const Vl = R('#4a5878');
      P(Vl.b, x0 + 1, hy - 1, 7, 1); P(Vl.b, x0 - 1, hy, 9, 3); P(Vl.b, x0 - 2, hy + 3, 6, HH + 5); P(Vl.h, x0 + 2, hy, 4, 1); P(Vl.s, x0 - 2, hy + 3, 1, HH + 5);
      P('#f7f3ea', x0 + 3, hy + 2, 6, 1); P('#f7f3ea', x0 + 3, hy + 3, 1, HH - 3);
    } else {
      P(Hr.b, x0 + 1, hy - 1, 7, 1);
      if (hs === 3) { P(Hr.b, x0, hy, 9, 2); P(Hr.s, x0, hy + 1, 9, 1); P(Hr.b, x0, hy + 2, 2, 3); P(Hr.h, x0 + 3, hy, 3, 1); }
      else {
        P(Hr.b, x0, hy, 9, 3); P(Hr.h, x0 + 3, hy - 1, 3, 1); P(Hr.h, x0 + 2, hy, 3, 1);
        P(Hr.b, x0, hy + 3, 3, 4); P(Hr.s, x0, hy + 3, 1, 4); P(Hr.s, x0 + 1, hy + 7, 1, 1);
        if (hs === 0) P(Hr.b, x0 + 7, hy + 3, 2, 1);
        if (hs === 1) { P(Hr.b, x0 - 1, hy + 1, 4, HH + 3); P(Hr.s, x0 - 1, hy + 1, 1, HH + 3); P(Hr.h, x0 + 1, hy + 2, 1, 4); P(Hr.b, x0 + 7, hy + 3, 2, 1); }
        if (hs === 2) { P(Hr.b, x0 - 2, hy - 1, 3, 3); P(Hr.h, x0 - 1, hy - 1, 1, 1); P(Hr.s, x0 - 2, hy + 1, 3, 1); }
      }
      if (hs !== 1) { P(S.b, x0 + 3, hy + 4, 2, 2); P(S.s, x0 + 3, hy + 5, 1, 1); }
    }
    if (blink || pray) P(S.d, x0 + 6, ey + 1, 2, 1); else P(EYE, x0 + 6, ey, 1, 2);
    P(blushC, x0 + 6, ey + 2, 1, 1); P(mouthC, x0 + 8, kid ? ey + 2 : ey + 3, 1, 1);
  }

  /* ---------- LẮP RÁP ---------- */
  const hy = ht + (kneel ? 1 : 0) + (old && !low ? 1 : 0);
  if (side) {
    if (robe) robeBody(); else { legsSide(); lowerSide(B); }
    if (!robe && aodai && low) lowerSide(B);
    torso(); chasuble();
    headSide(hy, old && !low ? 1 : 0);
    armSide();
  } else {
    if (robe) robeBody(); else { legsFront(); lowerFront(B); }
    torso();
    if (vested && down) { armsFront(); chasuble(); }
    else { chasuble(); armsFront(); }
    if (up) headBack(hy); else headFront(hy);
    if (pray && down) { P(S.b, 7, tt + 1, 2, 3); P(S.s, 8, tt + 1, 1, 3); }
  }
}

/* Bóng đổ mềm dưới chân */
function charShadow(g, x, y, w = 10) {
  g.fillStyle = 'rgba(24,14,36,.28)';
  g.fillRect(x - w / 2 + 1 | 0, y - 1 | 0, w - 2, 3); g.fillRect(x - w / 2 | 0, y | 0, w, 1);
}
/* Dụng cụ cầm tay của NPC (vẽ sau nhân vật) */
function drawTool(g, tool, x, y, dir, t, moving) {
  const P = (c, a, b, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(a), Math.round(b), w, h); };
  const fl = dir === 'left' ? -1 : 1;
  if (tool === 'broom') {
    const sw = moving ? 0 : Math.round(Math.sin(t * 7) * 2), bx = x + (dir === 'left' ? -7 : 6) + sw;
    P('#1a1420', bx - 1, y - 16, 3, 13); P('#8a5a32', bx, y - 15, 1, 12);
    P('#1a1420', bx - 3, y - 4, 7, 5); P('#d8b45a', bx - 2, y - 3, 5, 3); P('#b08a3a', bx - 2, y - 1, 5, 1);
  } else if (tool === 'can') {
    const cx = x + 5 * fl - (fl < 0 ? 5 : 0), cy = y - 11;
    P('#1a1420', cx - 1, cy - 1, 7, 6); P('#5c8fd6', cx, cy, 5, 4); P('#9fd2ee', cx, cy, 2, 1); P('#1a1420', cx + (fl > 0 ? 5 : -2), cy, 2, 1);
    if (!moving && Math.sin(t * 9) > 0) { P('#9fd2ee', cx + (fl > 0 ? 7 : -3), cy + 2, 1, 1); P('#9fd2ee', cx + (fl > 0 ? 8 : -4), cy + 4, 1, 1); P('#9fd2ee', cx + (fl > 0 ? 7 : -3), cy + 6, 1, 1); }
  } else if (tool === 'basket') {
    P('#1a1420', x + 3, y - 10, 10, 6); P('#c79a5a', x + 4, y - 9, 8, 4); P('#a8733f', x + 4, y - 7, 8, 1); P('#8a6a30', x + 7, y - 15, 2, 6);
  } else if (tool === 'book') {
    P('#1a1420', x - 4, y - 13, 8, 5); P('#7a2a2a', x - 3, y - 12, 6, 3); P('#f7f3ea', x - 2, y - 12, 4, 1);
  } else if (tool === 'taper') {     // cây đèn mồi thắp nến
    const bx = x + (dir === 'left' ? -5 : 5);
    P('#1a1420', bx - 1, y - 24, 3, 16); P('#d7b14a', bx, y - 23, 1, 15); flame(g, bx + 1, y - 24, t);
  }
}
function randomLook(rng, kind) {
  const pick = a => a[(rng() * a.length) | 0];
  const female = rng() < .55;
  let k = kind || (female && rng() < .3 ? 'aodai' : 'normal');
  return { kind: k, skin: pick(SKINS), hair: k === 'old' ? '#a0a0a8' : pick(HAIRS.slice(0, 4)), hairStyle: k === 'old' ? 2 : female ? (rng() < .6 ? 1 : 2) : (rng() < .1 ? 3 : 0), top: pick(TOPS), bottom: pick(BOTTOMS) };
}
function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
