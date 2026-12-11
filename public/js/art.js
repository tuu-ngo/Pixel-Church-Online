'use strict';
/* =====================================================================
   ĐỒ HỌA PIXEL: tất cả vẽ bằng code (fillRect), không cần file ảnh.
   Nguyên tắc: nguồn sáng trên-trái, mỗi chất liệu một dải 4 tông
   (sáng / gốc / bóng / tối), bóng ngả tím, viền tô bằng màu tối của vật.
   ===================================================================== */
const TILE = 16;
const T = { GRASS: 0, PATH: 1, WALL: 2, FLOOR: 3, CARPET: 4, MARBLE: 5, STEP: 6, ASPHALT: 7, WOOD: 8, FENCE: 9, DOOR: 10, ROCK: 11, FLOWER: 12, DIRT: 13, TWALL: 14, BRICK: 15, DECK: 16 };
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
    case T.GRASS: {
      grassBase(g, tx, ty, x, y);
      const sn = hash(tx, ty, 21);   // vạt tuyết mỏng trên cỏ
      if (sn > .8) { const ox = (hash(tx, ty, 22) * 8) | 0, oy = (hash(tx, ty, 23) * 9) | 0; P('#e6eef4', ox + 1, oy, 5, 1); P('#f4f8fc', ox, oy + 1, 7, 2); P('#e6eef4', ox + 1, oy + 3, 4, 1); P('#ffffff', ox + 2, oy + 1, 2, 1); }
      else if (sn > .6) { P('#eef3f8', (sn * 37 | 0) % 14, (sn * 53 | 0) % 14, 2, 1); }
      break;
    }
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
    case T.BRICK: {   // đá cuội lát chợ: viên bo tròn, mạch vữa, lấm tấm tuyết
      P('#5e4c48', 0, 0, 16, 16);
      for (let row = 0; row < 4; row++) {
        const gr = ty * 4 + row, off = (gr % 2) * 3, gx0 = tx * 16, st = Math.floor((gx0 - off) / 6) * 6 + off;
        for (let gx = st; gx < gx0 + 16; gx += 6) {
          const h = hash(gx, gr, 13), c = h < .3 ? '#a8968a' : h < .6 ? '#9a887c' : h < .85 ? '#b2a296' : '#8c7a70';
          const x0 = Math.max(0, gx - gx0), x1 = Math.min(16, gx - gx0 + 5); if (x1 <= x0) continue;
          P(c, x0, row * 4, x1 - x0, 3); P(shade(c, .2), x0, row * 4, x1 - x0, 1); P(shade(c, -.2), x0, row * 4 + 2, x1 - x0, 1);
          if (gx - gx0 >= 0) P(shade(c, -.1), x0, row * 4 + 1, 1, 1);
        }
      }
      if (r > .7) { P('#eef3f8', 2 + (r * 9 | 0), 3, 2, 1); P('#dfe8f0', 9 - (r * 5 | 0), 11, 1, 1); }
      if (r > .94) { P('#f4f8fc', 5, 7, 4, 2); P('#ffffff', 6, 7, 2, 1); }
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
    case T.DECK: {   // sàn gỗ khu trò chơi: ván ngang ấm, đinh, viền tuyết lấm tấm
      for (let k = 0; k < 4; k++) {
        const pid = hash(tx >> 1, ty * 4 + k, 31), c = pid < .3 ? '#9a6a44' : pid < .6 ? '#8e6040' : pid < .85 ? '#a4744a' : '#86583a';
        P(c, 0, k * 4, 16, 4); P(shade(c, .2), 0, k * 4, 16, 1); P(shade(c, -.35), 0, k * 4 + 3, 16, 1);
        const sx = ((tx + k * 3) % 4) * 4; P(shade(c, -.42), sx, k * 4, 1, 3); P('#5a3a28', sx + 2, k * 4 + 1, 1, 1);
      }
      if (r > .72) { P('#eef3f8', 2 + (r * 9 | 0), 3, 3, 1); P('#dfe8f0', 9 - (r * 5 | 0), 11, 2, 1); }
      if (r > .95) { P('#f4f8fc', 5, 7, 4, 2); P('#ffffff', 6, 7, 2, 1); }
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
    g.fillStyle = '#ffd84a'; g.font = '8px monospace'; g.textAlign = 'center'; g.fillText(p.text || 'GIÁO XỨ BÌNH AN', x + w / 2, y - 35); g.textAlign = 'left';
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
function outlineCanvas(c, keep = .3) {
  const W = c.width, H = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data, out = new Uint8ClampedArray(d);
  const A = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 200;
  const NB = [[0, 1], [0, -1], [-1, 0], [1, 0]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4; if (d[i + 3] > 0) continue;
    let n = -1; for (const [dx, dy] of NB) if (A(x + dx, y + dy)) { n = ((y + dy) * W + x + dx) * 4; break; }
    if (n < 0) continue;
    out[i] = d[n] * keep + 26 * (1 - keep); out[i + 1] = d[n + 1] * keep + 18 * (1 - keep); out[i + 2] = d[n + 2] * keep + 34 * (1 - keep); out[i + 3] = 255;
  }
  im.data.set(out); g.putImageData(im, 0, 0);
}
/* Hình tĩnh vẽ sẵn có viền, lưu cache */
const _sprC = new Map();
/* lịch Mùa Vọng: bảng gỗ 6×4 ô cửa trên hai chân; S.adventN = số ô người chơi đã mở */
DRAW.adventCal = (g, p, t, S) => {
  const x = p.x, y = p.y;
  g.drawImage(cachedSprite('advent', 30, 36, c => {
    rect(c, '#4a2c18', 4, 26, 3, 10); rect(c, '#4a2c18', 23, 26, 3, 10);
    rect(c, '#3a1e12', 0, 2, 30, 26); rect(c, '#8e1e26', 1, 3, 28, 24); rect(c, '#b8323a', 1, 3, 28, 1);
    rect(c, '#2e6a3a', 0, 0, 30, 3); rect(c, '#4a9a52', 1, 0, 28, 1); for (let i = 2; i < 30; i += 5) rect(c, '#e8c24a', i, 1, 1, 1);
    for (let r = 0; r < 4; r++) for (let q = 0; q < 6; q++) { rect(c, '#e8c24a', 2 + q * 4.5, 5 + r * 5.4, 4, 4); rect(c, '#f6e2a0', 2 + q * 4.5, 5 + r * 5.4, 4, 1); }
  }), x, y);
  const n = S.adventN || 0;
  for (let i = 0; i < n && i < 24; i++) { const q = i % 6, r = (i / 6) | 0; rect(g, '#1a0e0c', x + 2 + q * 4.5, y + 5 + r * 5.4, 4, 4); rect(g, i % 3 ? '#ff5a5a' : '#ffd84a', x + 3 + q * 4.5, y + 6 + r * 5.4, 2, 2); }
  if (n < 24 && Math.sin(t * 5) > 0) { const q = n % 6, r = (n / 6) | 0; rect(g, '#ffffff', x + 2 + q * 4.5, y + 5 + r * 5.4, 4, 1); }
};
function cachedSprite(key, w, h, paint) {
  let c = _sprC.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2;
  const g = c.getContext('2d'); g.translate(1, 1); paint(g); g.setTransform(1, 0, 0, 1, 0, 0); outlineCanvas(c);
  if (/^(tree|bush|pine)[0-9]*$/.test(key)) snowCap(c);
  _sprC.set(key, c); return c;
}
/* phủ một lớp tuyết mỏng lên mặt trên của sprite (cây, bụi) */
function snowCap(c) {
  const g = c.getContext('2d'), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h), a = (x, y) => d.data[(y * w + x) * 4 + 3];
  const put = (x, y, v) => { const i = (y * w + x) * 4; d.data[i] = v; d.data[i + 1] = v + 4 > 255 ? 255 : v + 4; d.data[i + 2] = 255; };
  for (let x = 0; x < w; x++) {
    let y = 0; while (y < h && !a(x, y)) y++;
    if (y >= h - 3) continue;
    const depth = 1 + ((x * 7) % 3 === 0 ? 1 : 0) + ((x * 13) % 5 === 0 ? 1 : 0);
    for (let k = 1; k <= depth; k++) if (a(x, y + k)) put(x, y + k, k === 1 ? 250 : 228);
  }
  g.putImageData(d, 0, 0);
}
function blit(g, c, x, y) { g.drawImage(c, Math.round(x) - 1, Math.round(y) - 1); }
function disc(g, c, cx, cy, r, sx = 1) { g.fillStyle = c; for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy) * sx); g.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1); } }

/* ------------------------------------------------------------------ NHÂN VẬT
   look: {skin, hair, hairStyle, top, bottom, kind: normal|aodai|priest|nun|server|choir|old|kid|santa|angel, vest, veil}
   Sprite 18×28 (cỡ người như cũ), kiểu chibi: đầu to tóc bồng nhiều lọn, mắt to có lòng trắng và mi đậm, viền tối.
   Đầu, tóc, áo vẽ bằng mẫu pixel (CHAR_TPL); chân, tay dựng theo khung hình để có animation:
   walk: 8 khung (nhún người, tóc và ba lô trễ nhịp, tay vung ngược chân, gối co khi nhấc chân, dây áo đung đưa)
   stand/sit/kneel: frame là bit — 1 = chớp mắt, 2 = thở ra (đầu và vai hạ 1px). Hướng trái = lật hướng phải. */
const SKINS = ['#f6d7b8', '#ecc49e', '#d9a87e', '#b98260', '#8e5c3e'];
const HAIRS = ['#1e1620', '#3a2418', '#6e4426', '#8a5a32', '#a8a4ac'];
const TOPS = ['#f7f3ea', '#5c8fd6', '#c8352e', '#3f7a3a', '#e8b83a', '#9a6ad8', '#e8803a', '#2e3a5c', '#7ab8d8', '#e88fb4'];
const BOTTOMS = ['#2b2b33', '#3a3450', '#5a4a3a', '#1f2f4a', '#6e6e78', '#e8e4dc'];
const OUTFITS = ['hoodie', 'coat', 'sweater', 'jacket', 'tshirt', 'puffer', 'shirt', 'turtle', 'dress', 'overall', 'cardigan'];
const HAIR_STYLES = 10;
const HAIR_COLORS = ['#1e1620', '#3a2418', '#6e4426', '#8a5a32', '#b07840', '#c8582a', '#e0b85a', '#f2e2b4', '#a8a4ac', '#f4f0e6', '#e88fb4', '#5c8fd6', '#3f8a5a', '#8a5ad8'];
const EYE_COLORS = ['#6a4430', '#3a2418', '#3a6aa8', '#3f8a4a', '#b07a2a', '#7a4a9a', '#5a5a66', '#a83a3a'];
const TOP_COLORS = ['#f7f3ea', '#cfc8bc', '#5c8fd6', '#2e3a5c', '#7ab8d8', '#c8352e', '#8a2a3a', '#3f7a3a', '#2a5a3a', '#e8b83a', '#e8803a', '#9a6ad8', '#e88fb4', '#8a5a32', '#3a3450', '#2b2b33'];
const BOTTOM_COLORS = ['#2b2b33', '#1e1c22', '#3a3450', '#1f2f4a', '#3a5a8a', '#5a4a3a', '#8a7050', '#6e6e78', '#e8e4dc', '#8a2a3a', '#2a5a3a', '#c8a07a'];
const SHOE_COLORS = ['#2a2228', '#f4f0e6', '#7a4a2c', '#c8352e', '#2e3a5c', '#5a5a66', '#e8b83a', '#3f7a3a'];
const ACC_COLORS = ['#c8352e', '#3f7a3a', '#f4f0e6', '#e8b83a', '#5c8fd6', '#9a2f4a', '#e88fb4', '#2e3a5c', '#e8803a', '#9a6ad8'];
const ACCENTS = ['#c8352e', '#3f7a3a', '#f4f0e6', '#e8b83a', '#5c8fd6', '#9a2f4a'];
const SPRITE_W = 18, SPRITE_H = 31, SPRITE_TOP = 3;   // 3px trống phía trên cho mũ, sừng, quả bông
const spriteCache = new Map();
const SHOE = '#2a2228', SOLE = '#ece8e0', EYE = '#1e1418', GOLD = '#e8c45a', CANE = '#7a4f2c';

/* Mẫu pixel 18 cột. Mặt: s da, S da tối, e tai, E tai trong, k mi, w lòng trắng, i tròng tối, j tròng sáng, b má hồng, m/n miệng.
   Tóc: D/d tối, h nền, H sáng, L sáng nhất. Áo: t nền, T sáng, u tối, U tối nhất, c dây/chi tiết, C đầu dây, w/W trắng,
   r/R/y màu phụ (khăn, hoa văn), q sọc tối, x/X da cổ, g vàng. */
const CHAR_TPL = {
  FACE: {
    down: ['..................', '..................', '.....ssssssss.....', '....ssssssssss....', '....ssssssssss....',
      '...essssssssssse..', '...ekkkksskkkke...', '...eswiissiiwse...', '....swjjssjjws....', '....bssssSsssb....', '.....SssmnssS.....'],
    right: ['..................', '..................', '......ssssssss....', '.....ssssssssss...', '.....ssssssssss...',
      '....essssssssss...', '....eEsskkkkskkk..', '....eEssswiisiw...', '....esssswjjsjs...', '.....ssssbbsssS...', '......Sssssms.....'],
    up: ['..................', '..................', '.....ssssssss.....', '....ssssssssss....', '....ssssssssss....',
      '...essssssssssse..', '...essssssssssse..', '...essssssssssse..', '....ssssssssss....', '....SSssssssSS....', '.....SSSSSSSS.....'],
  },
  HAIR: {
    0: {   // bồng rối nhiều lọn (theo ảnh mẫu)
      down: { oy: 0, rows: ['.....dh..hd.d.....', '...dhHhddhHhdhd...', '..dhHhhdhHhhdhhd..', '.dhHhhdhHHhhdhHhd.', '.dhhhdhhhhhdhhhhd.',
        '.dhd.hhd.dhh.dhhd.', '.dd.....dh.....dd.', '..d............d..'] },
      right: { oy: 0, rows: ['.....dh.hd..d.....', '...dhHhdhHhdhd....', '..dhHhdhHhhdhhd...', '.dhHhdhHHhhdhHhd..', '.dhhdhhhhhdhhhhhd.',
        '.dhhhdhhd.dhh.dhd.', '.dhd........d.....', '.dhd..............', '..dd..............'] },
      up: { oy: 0, rows: ['.....dh..hd.d.....', '...dhHhddhHhdhd...', '..dhHhhdhHhhdhhd..', '.dhHhhdhHHhhdhHhd.', '.dhhhdhhhhhdhhhhd.',
        '.dhhdhhhhdhhhdhhd.', '.dhhhhdhhhhdhhhhd.', '..dhhhhdhhhhhhhd..', '...dhhhhhhhdhhd...', '....ddhhhhhhdd....'] },
    },
    1: {   // tóc dài mái bằng
      down: { oy: 0, rows: ['......dddddd......', '....dhhHHhhhhd....', '...dhHHLHhhhhhd...', '..dhHLHhhhhhhhhd..', '..dhhhhhhhhhhhhd..',
        '..dhhhdhhhhdhhhd..', '..dh..........hd..', '..dh..........hd..', '..dh..........hd..', '..dh..........hd..', '..dh..........hd..',
        '..dhh........hhd..', '..dhh........hhd..', '...dh........hd...', '...dd........dd...'] },
      right: { oy: 0, rows: ['.....dddddd.......', '...dhhHHhhhhd.....', '..dhHHLHhhhhhd....', '.dhHLHhhhhhhhhd...', '.dhhhhhhhhhhhhhd..',
        '.dhhhhhhdhhhdhhd..', '.dhhhhd...........', '.dhhhhd...........', '.dhhhhd...........', '.dhhhhd...........', '.dhhhhd...........',
        '.dhhhd............', '.dhhhd............', '..dhd.............', '..dd..............'] },
      up: { oy: 0, rows: ['......dddddd......', '....dhhHHhhhhd....', '...dhHHLHhhhhhd...', '..dhHLHhhhhhhhhd..', '..dhhhhhhhhhhhhd..',
        '..dhhhhhhhhhhhhd..', '..dhhhhhdhhhhhhd..', '..dhhhhhdhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..',
        '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '...dhhhhhhhhhhd...', '....dddddddddd....'] },
    },
    2: {   // búi tóc
      down: { oy: -2, rows: ['.......dHhd.......', '.......dhhd.......', '.....ddhhhhdd.....', '....dhhHHhhhhd....', '...dhHHLHhhhhhd...',
        '..dhHLHhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhdd.hhhhhd..', '..dh..........hd..', '..dd..........dd..'] },
      right: { oy: -2, rows: ['..dHhd............', '..dhhd............', '...ddhhhhdd.......', '..dhhHHhhhhd......', '.dhHHLHhhhhhd.....',
        '.dhHLHhhhhhhhhd...', '.dhhhhhhhhhhhhhd..', '.dhhhhhhhdhhhhhd..', '.dhd..............', '.ddd..............'] },
      up: { oy: -2, rows: ['.......dHhd.......', '.......dhhd.......', '.....ddhhhhdd.....', '....dhhHHhhhhd....', '...dhHHLHhhhhhd...',
        '..dhHLHhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '...dhhhhhhhhhhd...', '....dddddddddd....'] },
    },
    4: {   // dựng đứng
      down: { oy: -2, rows: ['....d..d..d..d....', '...dhd.hhdhhdhhd..', '...dhHdhHhdhHhhd..', '..dhHLhhHLhhHhhhd.', '..dhhhhhhhhhhhhhd.', '..dhhhhhhhhhhhhd..', '..dhhhdhhhhdhhhd..', '..dd..d....d..dd..', '..d............d..'] },
      right: { oy: -2, rows: ['.....d..d..d......', '....dhddhhdhd.....', '...dhHhhHhhHhd....', '..dhHLhhHLhhHhd...', '.dhhhhhhhhhhhhhd..', '.dhhhhhhhhhhhhd...', '.dhhhhhhdhhhdhd...', '.dhd....d.........', '.dd...............'] },
      up: { oy: -2, rows: ['....d..d..d..d....', '...dhd.hhdhhdhhd..', '...dhHdhHhdhHhhd..', '..dhHLhhHLhhHhhhd.', '..dhhhhhhhhhhhhhd.', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '...dhhhhhhhhhhd...', '....dddddddddd....'] },
    },
    5: {   // buộc gọn (đuôi ngựa / hai bím vẽ thêm bằng code)
      down: { oy: 0, rows: ['......dddddd......', '....dhhHHhhhhd....', '...dhHHLHhhhhhd...', '..dhHLHhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhdhhhdhhhhd..', '..dh..........hd..', '..d............d..'] },
      right: { oy: 0, rows: ['.....dddddd.......', '...dhhHHhhhhd.....', '..dhHHLHhhhhhd....', '.dhHLHhhhhhhhhd...', '.dhhhhhhhhhhhhhd..', '.dhhhhhhdhhhdhhd..', '.dhhd.............', '..dd..............'] },
      up: { oy: 0, rows: ['......dddddd......', '....dhhHHhhhhd....', '...dhHHLHhhhhhd...', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '...dhhhhhhhhhhd...', '....dddddddddd....'] },
    },
    7: {   // xoăn bồng
      down: { oy: 0, rows: ['.....ddhhhhdd.....', '...dhHhhHhhHhhd...', '..dhHLhHhhLHhhhd..', '.dhhHhhhHhhhHhhhd.', '.dhHhhHhhhHhhHhhd.', '.dhhdhhdhhdhhdhhd.', '.dhd..........dhd.', '.dhd..........dhd.', '.dhhd........dhhd.', '..dd..........dd..'] },
      right: { oy: 0, rows: ['....ddhhhhdd......', '..dhHhhHhhHhd.....', '.dhHLhHhhLHhhd....', '.dhhHhhhHhhhHhd...', '.dhHhhHhhhHhhHhhd.', '.dhhhhdhhdhhdhhd..', '.dhhhd............', '.dhhhd............', '.dhhd.............', '..dd..............'] },
      up: { oy: 0, rows: ['.....ddhhhhdd.....', '...dhHhhHhhHhhd...', '..dhHLhHhhLHhhhd..', '.dhhHhhhHhhhHhhhd.', '.dhHhhHhhhHhhHhhd.', '.dhhhHhhHhhhHhhhd.', '.dhHhhhHhhHhhhHhd.', '.dhhhHhhhhhHhhhhd.', '..dhhhhHhhhhhhhd..', '...dddhhhhhhddd...'] },
    },
    8: {   // bob ngang cằm, mái lệch
      down: { oy: 0, rows: ['......dddddd......', '....dhhHHhhhhd....', '...dhHHLHhhhhhd...', '..dhHLHhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhd..hd..', '..dh..........hd..', '..dh..........hd..', '..dh..........hd..', '..dhh........hhd..', '..ddd........ddd..'] },
      right: { oy: 0, rows: ['.....dddddd.......', '...dhhHHhhhhd.....', '..dhHHLHhhhhhd....', '.dhHLHhhhhhhhhd...', '.dhhhhhhhhhhhhhd..', '.dhhhhhhhhhhdd....', '.dhhhhhd..........', '.dhhhhhd..........', '.dhhhhhd..........', '.dhhhhd...........', '..dddd............'] },
      up: { oy: 0, rows: ['......dddddd......', '....dhhHHhhhhd....', '...dhHHLHhhhhhd...', '..dhHLHhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '..dddddddddddddd..'] },
    },
    9: {   // húi cua
      down: { oy: 0, rows: ['..................', '.....dhhhhhhd.....', '....dhHhHhhhhd....', '....dhhhhhhhhd....', '....ddhhhhhhdd....', '....d........d....'] },
      right: { oy: 0, rows: ['..................', '.....dhhhhhd......', '....dhHhHhhhhd....', '....dhhhhhhhhhd...', '....dhhhhhhhd.....', '....dhd...........'] },
      up: { oy: 0, rows: ['..................', '.....dhhhhhhd.....', '....dhHhHhhhhd....', '....dhhhhhhhhd....', '....dhhhhhhhhd....', '....dhhhhhhhhd....', '....dhhhhhhhhd....', '.....dddddddd.....'] },
    },
    3: {   // ngắn rẽ ngôi
      down: { oy: 0, rows: ['......dddddd......', '....ddhhHHhhdd....', '...dhhHHLHhhhhd...', '..dhhHLHhhhhhhhd..', '..dhhhhhhhhhhhhd..',
        '..dd.dhhhhhhhhdd..', '..d............d..'] },
      right: { oy: 0, rows: ['......ddddd.......', '...ddhhHHhhdd.....', '..dhhHHLHhhhd.....', '.dhhHLHhhhhhhhd...', '.dhhhhhhhhhhhhhd..',
        '.dhhhhhhhhhdd.....', '.dhd..............', '..dd..............'] },
      up: { oy: 0, rows: ['......dddddd......', '....ddhhHHhhdd....', '...dhhHHLHhhhhd...', '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..',
        '..dhhhhhhhhhhhhd..', '..dhhhhhhhhhhhhd..', '...dhhhhhhhhhhd...', '....dddddddddd....'] },
    },
  },
  VEIL: {
    down: { oy: -1, rows: ['......uvvvvu......', '....uvVVvvvvvu....', '...uvVVvvvvvvvu...', '.uvVvvvvvvvvvvvvu.', '.uvccccccccccccvu.',
      '.uvc..........cvu.', '.uvc..........cvu.', '.uvc..........cvu.', '.uvc..........cvu.', '.uvc..........cvu.', '.uvc..........cvu.', '.uvc..........cvu.',
      '.uvvc........cvvu.', '.uvvvc......cvvvu.', '.uvvvv......vvvvu.', '.uvvvu......uvvvu.', '.uuuu........uuuu.'] },
    right: { oy: -1, rows: ['.....uvvvvu.......', '...uvVVvvvvvu.....', '..uvVVvvvvvvvu....', '.uvVvvvvvvvvvvvu..', '.uvvvvvccccccccu..',
      '.uvvvvvc..........', '.uvvvvvc..........', '.uvvvvvc..........', '.uvvvvvc..........', '.uvvvvvc..........', '.uvvvvvc..........', '.uvvvvvc..........',
      '.uvvvvvu..........', '.uvvvvvu..........', '.uvvvvu...........', '.uvvvvu...........', '.uuuuu............'] },
    up: { oy: -1, rows: ['......uvvvvu......', '....uvVVvvvvvu....', '...uvVVvvvvvvvu...', '.uvVvvvvvvvvvvvvu.', '.uvVvvvvvvvvvvvvu.',
      '.uvVvvvvvvvvvvvvu.', '.uvvvvvvvvvvvvvvu.', '.uvvvvvvvvvvvvvvu.', '.uvvvvvvvvvvvvvvu.', '.uvvvvvvvvvvvvvvu.', '.uvvvvvvvvvvvvvvu.', '.uvvvvvvvvvvvvvvu.',
      '.uvvvvvvvvvvvvvvu.', '.uvvvvvvvvvvvvvvu.', '.uvvvvvvvvvvvvvvu.', '.uvvvvvvvvvvvvvvu.', '.uuuuuuuuuuuuuuuu.'] },
  },
  TORSO: {
    hoodie: {   // mũ trùm quanh cổ, 2 dây rút, túi trước bụng, bo gấu
      down: ['....TtuUUUUutu....', '....Ttucttcutu....', '....Tttcttcttu....', '....TttCttCttu....', '....Ttuuuuuutu....', '....TtuTTTTutu....', '....Ttuttttutu....', '....UuuuuuuuuU....'],
      right: ['....tTuUUUutu.....', '....uTttuctctu....', '....uTtttctctu....', '....uTtttCtCtu....', '....uTttuuuuuu....', '....uTttuTTTTu....', '....uTttuttttu....', '....UuuuuuuuuU....'],
      up: ['....Tttttttttu....', '....TtuTTTTutu....', '....Ttuttttutu....', '....TttuUUuttu....', '....Tttttttttu....', '....Tttttttttu....', '....Tttttttttu....', '....UuuuuuuuuU....'],
    },
    coat: {     // áo khoác dạ, khăn quàng buông vạt
      down: ['....trrrrrrrrt....', '....TtRrrrrytu....', '....TttuRytttu....', '....TtCtRytCtu....', '....TtttRytttu....', '....TtCtrrtCtu....', '....Tuutttuutu....', '....UuuuuuuuuU....'],
      right: ['....trrrrrrrt.....', '....uRrrrrrytu....', '....uTttttRyu.....', '....uTttCttRyu....', '....uTtttttRyu....', '....uTttCttrru....', '....uTtuuuuttu....', '....UuuuuuuuuU....'],
      up: ['....trrrrrrrrt....', '....TRrrrrrryu....', '....Tttttttttu....', '....Ttttuttttu....', '....Ttttuttttu....', '....Ttttuttttu....', '....Ttttuttttu....', '....UuuuuuuuuU....'],
    },
    sweater: {  // áo len Noel: dải hoa văn răng cưa, chấm tuyết, bo gấu
      down: ['....Ttuxxxxutu....', '....Tttttttttu....', '....wrwrwrwrwr....', '....rwrwrwrwrw....', '....Tttttttttu....', '....Ttwttwttwu....', '....Tttttttttu....', '....UuUuUuUuUu....'],
      right: ['....uTttxxxutu....', '....uTtttttttu....', '....uwrwrwrwrw....', '....urwrwrwrwr....', '....uTtttttttu....', '....uTtwttwttu....', '....uTtttttttu....', '....UuUuUuUuUu....'],
      up: ['....Ttuuuuuutu....', '....Tttttttttu....', '....wrwrwrwrwr....', '....rwrwrwrwrw....', '....Tttttttttu....', '....Ttwttwttwu....', '....Tttttttttu....', '....UuUuUuUuUu....'],
    },
    jacket: {   // áo khoác mở ngoài áo thun sọc (theo ảnh mẫu 2)
      down: ['....Ttuxxxxutu....', '....TtUwwwwUtu....', '....TtUqqqqUtu....', '....TtUwwwwUtu....', '....TtUqqqqUtu....', '....TuUwwwwUuu....', '....TtUqqqqUtu....', '....UuuWWWWuuU....'],
      right: ['....uTtuxxxutu....', '....uTtUwwwUtu....', '....uTtUqqqUtu....', '....uTtUwwwUtu....', '....uTtUqqqUtu....', '....uTtUwwwUuu....', '....uTtUqqqUtu....', '....UuuuWWWuuU....'],
      up: ['....Ttuuuuuutu....', '....Tttttttttu....', '....Tttttttttu....', '....Ttttuttttu....', '....Ttttuttttu....', '....Ttttuttttu....', '....Ttttuttttu....', '....UuuuuuuuuU....'],
    },
    tshirt: {  // áo thun, hình cây thông nhỏ trước ngực, tay ngắn
      down: ['....Ttuxxxxutu....', '....Tttttttttu....', '....TtttyRtttu....', '....TttyRRrttu....', '....Ttttyrtttu....', '....Tttttttttu....', '....Tttttttttu....', '....UuuuuuuuuU....'],
      right: ['....uTttxxxutu....', '....uTtttttttu....', '....uTtttyRttu....', '....uTttyRRrtu....', '....uTtttyrttu....', '....uTtttttttu....', '....uTtttttttu....', '....UuuuuuuuuU....'],
      up: ['....Ttuuuuuutu....', '....Tttttttttu....', '....Tttttttttu....', '....Tttttttttu....', '....Tttttttttu....', '....Tttttttttu....', '....Tttttttttu....', '....UuuuuuuuuU....'],
    },
    puffer: {  // áo phao chần bông, cổ cao, khoá kéo
      down: ['....TtTTTTTTtu....', '....TTTTcTTTTu....', '....Ttttcttttu....', '....uuuucuuuuu....', '....TTTTcTTTTu....', '....Ttttcttttu....', '....uuuucuuuuu....', '....UuuuuuuuuU....'],
      right: ['....uTtTTTTTtu....', '....uTTTTTcTTu....', '....uTttttcttu....', '....uuuuuucuuu....', '....uTTTTTcTTu....', '....uTttttcttu....', '....uuuuuucuuu....', '....UuuuuuuuuU....'],
      up: ['....TtTTTTTTtu....', '....TTTTTTTTTu....', '....Tttttttttu....', '....uuuuuuuuuu....', '....TTTTTTTTTu....', '....Tttttttttu....', '....uuuuuuuuuu....', '....UuuuuuuuuU....'],
    },
    shirt: {   // sơ mi trắng, gile, cà vạt
      down: ['....Ttwwxxwwtu....', '....Ttwwrrwwtu....', '....Tttwrrwttu....', '....TtttrytCtu....', '....TtttrytCtu....', '....TtttyttCtu....', '....Tuuttttuuu....', '....UuuuuuuuuU....'],
      right: ['....uTtwxxwwtu....', '....uTtwwrwwtu....', '....uTttwrwttu....', '....uTtttrtCtu....', '....uTtttytCtu....', '....uTtttttCtu....', '....uTtuuuuttu....', '....UuuuuuuuuU....'],
      up: ['....Ttwwwwwwtu....', '....Tttttttttu....', '....Tttttttttu....', '....Ttttuttttu....', '....Ttttuttttu....', '....TtuUUUUutu....', '....Ttttuttttu....', '....UuuuuuuuuU....'],
    },
    turtle: {  // áo len cổ lọ, vặn thừng
      down: ['....TtTuTuTutu....', '....Tttuuuuttu....', '....TttuTTuttu....', '....TttTuuTttu....', '....TttuTTuttu....', '....TttTuuTttu....', '....TttuTTuttu....', '....UuUuUuUuUu....'],
      right: ['....uTtTuTuTtu....', '....uTttuuuttu....', '....uTttuTTutu....', '....uTttTuuTtu....', '....uTttuTTutu....', '....uTttTuuTtu....', '....uTttuTTutu....', '....UuUuUuUuUu....'],
      up: ['....TtTuTuTutu....', '....Tttuuuuttu....', '....Tttttttttu....', '....Tttttttttu....', '....Tttttttttu....', '....Tttttttttu....', '....Tttttttttu....', '....UuUuUuUuUu....'],
    },
    dress: {   // váy liền: cổ sen, nơ, đai eo (chân váy vẽ bằng code)
      down: ['....Ttuxxxxutu....', '....Ttwwwwwwtu....', '....TttRrrRttu....', '....Tttttttttu....', '.....Tttttttu.....', '....rrrrrrrrrr....', '....Tttttttttu....', '....Ttutttuttu....'],
      right: ['....uTttxxxutu....', '....uTtwwwwwtu....', '....uTtttRrttu....', '....uTtttttttu....', '.....uTttttttu....', '....urrrrrrrru....', '....uTtttttttu....', '....uTtuttuttu....'],
      up: ['....Ttuuuuuutu....', '....Tttttttttu....', '....Tttttttttu....', '....Tttttttttu....', '.....Tttttttu.....', '....rrrrrrrrrr....', '....Tttttttttu....', '....Ttutttuttu....'],
    },
    overall: { // quần yếm (màu quần) ngoài áo
      down: ['....Ttuxxxxutu....', '....Ttottttotu....', '....Ttottttotu....', '....TtCooooCtu....', '....TtoOOOOotu....', '....TtoOooOotu....', '....OooooooooQ....', '....OooooooooQ....'],
      right: ['....uTttxxxutu....', '....uTtotttotu....', '....uTtotttotu....', '....uTtCoooCtu....', '....uTtoOOOotu....', '....uTtoOoOotu....', '....OooooooooQ....', '....OooooooooQ....'],
      up: ['....Ttuuuuuutu....', '....Ttottttotu....', '....Tttottottu....', '....Ttttoottu.....', '....Tttottottu....', '....Ttottttotu....', '....OooooooooQ....', '....OooooooooQ....'],
    },
    cardigan: { // người lớn tuổi: cổ sơ mi trắng, hàng cúc, túi
      down: ['....Ttwxxxxwtu....', '....Tttwwwwttu....', '....Ttttwwtttu....', '....TtttCutttu....', '....Tttttutttu....', '....TuutCtuutu....', '....Tttttutttu....', '....UuuuuuuuuU....'],
      right: ['....uTttxxwttu....', '....uTttwwwttu....', '....uTtttwtttu....', '....uTttttCttu....', '....uTtttttttu....', '....uTttttCttu....', '....uTtuuuuttu....', '....UuuuuuuuuU....'],
      up: ['....Ttuuuuuutu....', '....Tttttttttu....', '....Tttttttttu....', '....Ttttuttttu....', '....Ttttuttttu....', '....Ttttuttttu....', '....Ttttuttttu....', '....UuuuuuuuuU....'],
    },
    aodai: {    // áo dài: cổ đứng, đường xẻ chéo có khuy vàng, eo ôm
      down: ['....TttTTTTttu....', '....Ttttttgutu....', '....Tttttttgtu....', '....Ttttttttgu....', '.....Tttttttu.....', '.....Tttttttu.....', '.....Tttttttu.....', '....Tttttttttu....'],
      right: ['....uTtTTTTttu....', '....uTttttttgu....', '....uTttttttgu....', '....uTtttttttu....', '.....uTttttttu....', '.....uTttttttu....', '.....uTttttttu....', '....uTtttttttu....'],
      up: ['....TttTTTTttu....', '....Tttttttttu....', '....Tttttttttu....', '....Tttttttttu....', '.....Tttttttu.....', '.....Tttttttu.....', '.....Tttttttu.....', '....Tttttttttu....'],
    },
  },
};

const LOOK_KEYS = ['kind', 'skin', 'hair', 'hairStyle', 'top', 'bottom', 'vest', 'veil', 'pray', 'hat', 'bag', 'outfit', 'glasses', 'eyes', 'eyeC', 'mouth', 'mark', 'beard', 'pants', 'shoe', 'shoeC', 'cap', 'capC', 'scarf', 'scarfC', 'acc'];
function lookKey(l) { return LOOK_KEYS.map(k => { const v = l[k]; return v === undefined || v === null || v === false || v === 0 ? '' : v === true ? 1 : v; }).join('|'); }

function getSprite(look, dir, frame, pose) {
  const key = lookKey(look) + '|' + dir + frame + pose;
  let c = spriteCache.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = SPRITE_W; c.height = SPRITE_H;
  const g = c.getContext('2d');
  if (dir === 'left') { g.translate(SPRITE_W, 0); g.scale(-1, 1); g.drawImage(getSprite(look, 'right', frame, pose), 0, 0); }
  else { g.translate(0, SPRITE_TOP); paintChar(g, look, dir, frame, pose); g.setTransform(1, 0, 0, 1, 0, 0); outlineCanvas(c, .14); }
  spriteCache.set(key, c); return c;
}

function paintChar(g, L, dir, f, pose) {
  let OX = 0, OY = 0;   // lệch toàn khối đang vẽ (dồn trọng tâm, rướn người, nhún)
  const P = (c, x, y, w = 1, h = 1) => { if (w > 0 && h > 0 && c) { g.fillStyle = c; g.fillRect(x + OX, y + OY, w, h); } };
  const k = L.kind || 'normal', kid = k === 'kid' || k === 'angel';
  const run = pose === 'run', walk = pose === 'walk' || run, sit = pose === 'sit', kneel = pose === 'kneel', low = sit || kneel, idleStand = pose === 'stand';
  const side = dir === 'right', up = dir === 'up', down = !side && !up, D = up ? 'up' : side ? 'right' : 'down';
  const TAU = Math.PI * 2, ph = walk ? (f & 7) / 8 : 0;
  const BOB = run ? [2, 0, -1, -1, 2, 0, -1, -1] : [1, 0, -1, 0, 1, 0, -1, 0];
  const bob = walk ? BOB[f & 7] : 0;
  // đứng yên: chu kỳ nhún 4 pha — vai hạ trước, đầu hạ theo sau, rồi vai lên trước, đầu lên sau
  const idle = walk ? 0 : (f >> 1) & 3, breath = walk ? 0 : [0, 1, 1, 0][idle], hDy = walk ? 0 : [0, 0, 1, 1][idle];
  const lag = walk ? BOB[(f + 7) & 7] - bob : hDy - breath;   // tóc, ba lô trễ một nhịp
  const blink = !walk && (f & 1);
  const sway = walk && !side ? -Math.round(Math.sin(ph * TAU)) * (up ? -1 : 1) : 0;   // dồn trọng tâm sang chân trụ
  const lean = side && walk ? (run ? 2 : 1) : 0;                                         // rướn người theo hướng đi
  const STRIDE = run ? 4.4 : 3.4, LIFT = run ? 3 : 2;
  const pray = kneel || !!L.pray;
  const drop = low ? (kid ? 2 : 4) : 0;
  const HY = (kid ? 6 : 1) + drop + bob + hDy + (kneel ? 1 : 0);
  const TY = (kid ? 17 : 12) + drop + bob, TH = kid ? 6 : 8, TB = TY + TH - 1, HIP = TB + 1;
  const legAt = o => { const p = ((ph + o) % 1 + 1) % 1; return { z: Math.cos(p * TAU), lift: p >= .5 ? Math.sin((p - .5) * TAU) : 0 }; };
  const LA = walk ? legAt(0) : { z: 0, lift: 0 }, LB = walk ? legAt(.5) : { z: 0, lift: 0 };

  const robeC = k === 'priest' ? '#f4f0e6' : k === 'nun' ? '#ece8df' : k === 'server' ? '#a3262c' : k === 'choir' ? (L.top || '#3a5aa0') : k === 'santa' ? '#c8352e' : k === 'angel' ? '#f7f3ea' : null;
  const robe = !!robeC, aodai = k === 'aodai', old = k === 'old';
  const outfit = aodai ? 'aodai' : old && L.outfit === undefined ? 'cardigan' : OUTFITS[(L.outfit | 0) % OUTFITS.length];
  const S = R(L.skin), Hr = R(L.hair), B = R(aodai ? '#f4f0e6' : (L.bottom || '#2b2b33')), Sh = R(L.shoeC || SHOE), Tp = R(robeC || L.top || '#5c8fd6');
  const pst = robe || aodai ? 0 : outfit === 'dress' ? 3 : (L.pants | 0) % 5;     // 0 quần dài, 1 jeans, 2 short, 3 váy ngắn, 4 váy dài
  const shoeSt = robe ? 0 : (L.shoe | 0) % 4;                                   // 0 thể thao, 1 bốt, 2 giày da, 3 ủng lông
  const SOLEC = shoeSt === 0 ? SOLE : shoeSt === 3 ? '#5a4a40' : Sh.d, SOLE2 = shoeSt === 0 ? '#bdb6aa' : shade(SOLEC, -.2);
  const TG = R(L.bottom && pst === 2 ? shade(L.bottom, -.45) : '#3a3040');       // tất / quần tất
  const skirtC = outfit === 'dress' ? Tp : B;
  const legC = y => (pst === 2 && y >= HIP + 2) || (pst === 3 && y >= HIP + 2) ? TG : B;
  const shortSleeve = outfit === 'tshirt';
  const eyeJ = L.eyeC || '#6a4430', eyeI = mix(eyeJ, '#120a10', .62);
  const vested = k === 'priest' && L.vest && L.vest !== '#f7f3ea' && L.vest !== '#f4f0e6', V = vested ? R(L.vest) : null;
  const BAG = R('#2e2a36'), bag = L.bag && !robe;
  let ah = 0; const hs0 = (L.top || '') + (L.hair || ''); for (let i = 0; i < hs0.length; i++) ah = (ah * 7 + hs0.charCodeAt(i)) % 997;
  let acc = L.acc || ACCENTS[ah % ACCENTS.length]; if (!L.acc && acc === L.top) acc = ACCENTS[(ah + 1) % ACCENTS.length];
  const Ac = R(acc), dstr = shade(robeC || L.top || '#5c8fd6', -.62);
  const slv = (vested || k === 'server' || outfit === 'shirt') ? R('#f4f0e6') : Tp;

  const tpl = (rows, ox, oy, map) => rows.forEach((r, yy) => { for (let xx = 0; xx < r.length; xx++) { const c = map[r[xx]]; if (c) P(c, xx + ox, oy + yy); } });

  /* ---------- đầu ---------- */
  const faceMap = { s: S.b, S: S.s, e: S.b, E: S.s, k: EYE, w: '#fbf8f2', i: '#2a1810', j: '#6a4430', b: mix(S.b, '#ff8a8a', .35), m: mix(S.s, '#8a3040', .55), n: mix(S.b, '#c86070', .3) };
  const hairMap = { D: Hr.d, d: Hr.s, h: Hr.b, H: Hr.h, L: shade(L.hair, .55) };
  function head() {
    const hy = HY;
    tpl(CHAR_TPL.FACE[D], 0, hy, faceMap);
    if (!up) { eyesDraw(hy); mouthDraw(hy); markDraw(hy); }
    if ((blink || pray) && !up) {       // nhắm mắt: nét cong, khoé mi hất lên
      if (side) { P(S.b, 8, hy + 6, 4, 3); P(S.b, 13, hy + 6, 3, 3); P(EYE, 9, hy + 8, 3, 1); P(EYE, 8, hy + 7); P(EYE, 13, hy + 8, 2, 1); }
      else { P(S.b, 4, hy + 6, 4, 3); P(S.b, 10, hy + 6, 4, 3); P(EYE, 5, hy + 8, 3, 1); P(EYE, 4, hy + 7); P(EYE, 10, hy + 8, 3, 1); P(EYE, 13, hy + 7); }
    }
    if (old && !up) { P(S.s, side ? 9 : 4, hy + 9); if (!side) P(S.s, 13, hy + 9); }
    const gst = L.glasses === true ? 1 : (L.glasses | 0) % 4;
    if (!up) beardDraw(hy);
    if (gst === 3 && !up) {   // kính râm
      const G = '#1a1418', Ls = '#22222e', Lh = '#6a7a9a';
      if (side) { P(G, 8, hy + 6, 8, 1); P(Ls, 8, hy + 7, 5, 2); P(Ls, 13, hy + 7, 3, 2); P(Lh, 9, hy + 7); P(G, 5, hy + 7, 3, 1); }
      else { P(G, 4, hy + 6, 10, 1); P(Ls, 4, hy + 7, 4, 2); P(Ls, 10, hy + 7, 4, 2); P(G, 8, hy + 7, 2, 1); P(Lh, 5, hy + 7); P(Lh, 11, hy + 7); }
    } else if (gst === 2 && !up) {   // kính tròn
      const G = '#1a1418';
      if (side) { P(G, 9, hy + 6, 2, 1); P(G, 8, hy + 7, 1, 2); P(G, 11, hy + 7, 1, 2); P(G, 9, hy + 9, 2, 1); P(G, 12, hy + 7); P(G, 13, hy + 6, 2, 1); P(G, 13, hy + 9, 2, 1); P(G, 5, hy + 7, 3, 1); }
      else { P(G, 5, hy + 6, 2, 1); P(G, 11, hy + 6, 2, 1); P(G, 4, hy + 7, 1, 2); P(G, 7, hy + 7, 1, 2); P(G, 10, hy + 7, 1, 2); P(G, 13, hy + 7, 1, 2); P(G, 5, hy + 9, 2, 1); P(G, 11, hy + 9, 2, 1); P(G, 8, hy + 7, 2, 1); }
    } else if (gst === 1 && !up) {
      const G = '#1a1418', Gl = 'rgba(255,255,255,.5)';
      if (side) { P(G, 8, hy + 6, 5, 1); P(G, 8, hy + 7, 1, 2); P(G, 12, hy + 7, 1, 2); P(G, 8, hy + 9, 5, 1); P(G, 13, hy + 6, 3, 1); P(G, 15, hy + 7, 1, 2); P(G, 13, hy + 9, 3, 1); P(G, 5, hy + 7, 3, 1); }
      else { P(G, 4, hy + 6, 4, 1); P(G, 10, hy + 6, 4, 1); P(G, 4, hy + 7, 1, 2); P(G, 13, hy + 7, 1, 2); P(G, 8, hy + 7, 2, 1); P(G, 4, hy + 9, 4, 1); P(G, 10, hy + 9, 4, 1); P(G, 7, hy + 7, 1, 2); P(G, 10, hy + 7, 1, 2); }
      g.fillStyle = Gl; if (side) g.fillRect(9, hy + 7, 1, 1); else { g.fillRect(5, hy + 7, 1, 1); g.fillRect(11, hy + 7, 1, 1); }
    }
    if (k === 'nun') { const Vl = R(L.veil || '#4a5878'), t = CHAR_TPL.VEIL[D]; tpl(t.rows, 0, hy + t.oy, { v: Vl.b, V: Vl.h, u: Vl.s, c: '#f7f3ea' }); return; }
    if (k === 'santa' && !up) beard(hy);
    const hs = (L.hairStyle | 0) % HAIR_STYLES, t = CHAR_TPL.HAIR[hs === 6 ? 5 : hs][D];
    if (hs === 5 || hs === 6) hairTails(hy + lag, hs, true);
    tpl(t.rows, 0, hy + t.oy + lag, hairMap);
    if (hs === 5 || hs === 6) hairTails(hy + lag, hs, false);
  }
  const EYE_PAT = [['kkkk', 'swii', 'swjj'], ['skkk', 'kiwi', 'sjjj'], ['skkk', 'kwii', 'ssss'], ['ssss', 'kkkk', 'swjj'], ['ssks', 'sksk', 'ssss']];
  function eyesDraw(hy) {
    if (!L.eyes && !L.eyeC) return;
    const pat = EYE_PAT[(L.eyes | 0) % EYE_PAT.length], em = { k: EYE, w: '#fbf8f2', i: eyeI, j: eyeJ, s: S.b };
    const put = (x0, rev, far) => pat.forEach((row, ry) => { const r = rev ? [...row].reverse().join('') : row; for (let i = 0; i < r.length; i++) { const x = x0 + i; if (far && (x > 15 || (x > 14 && r[i] !== 'k'))) continue; P(em[r[i]], x, hy + 6 + ry); } });
    if (side) { put(8, false, false); put(13, true, true); } else { put(4, false, false); put(10, true, false); }
  }
  function mouthDraw(hy) {
    const mo = (L.mouth | 0) % 5; if (!mo) return;
    const M = mix(S.s, '#8a3040', .55), X = '#4a1a24', y = hy + 10;
    if (side) { P(S.b, 10, y, 3, 1); if (mo === 1) { P(M, 11, y); P(M, 12, y - 1); } else if (mo === 2) { P(X, 11, y); P(M, 12, y); } else if (mo === 3) P(X, 11, y); else P(M, 10, y, 2, 1); return; }
    P(S.b, 7, y, 4, 1);
    if (mo === 1) { P(M, 8, y, 2, 1); P(M, 7, y - 1); P(M, 10, y - 1); }
    else if (mo === 2) { P(M, 7, y); P(X, 8, y, 2, 1); P(M, 10, y); }
    else if (mo === 3) P(X, 8, y);
    else P(M, 7, y, 3, 1);
  }
  function markDraw(hy) {
    const mk = (L.mark | 0) % 5, y = hy + 9; if (!mk) return;
    if (mk === 1) { const b2 = mix(S.b, '#ff5a6a', .5); if (side) P(b2, 9, y, 2, 1); else { P(b2, 4, y, 2, 1); P(b2, 12, y, 2, 1); } }
    else if (mk === 2) { const fr = mix(S.s, '#6a3a20', .45); if (side) { P(fr, 9, y); P(fr, 11, y); P(fr, 10, y - 1); } else { P(fr, 5, y); P(fr, 7, y); P(fr, 10, y); P(fr, 12, y); P(fr, 6, y - 1); P(fr, 11, y - 1); } }
    else if (mk === 3) P('#3a2420', side ? 12 : 11, hy + 10);
    else { const pl = '#ecc89a'; if (side) { P(pl, 12, y, 3, 1); P('#d4a878', 13, y); } else { P(pl, 7, y, 4, 1); P('#d4a878', 8, y, 2, 1); } }
  }
  function beardDraw(hy) {
    const bd = (L.beard | 0) % 4; if (!bd || kid || k === 'santa' || k === 'nun') return;
    const H = Hr, M = mix(S.s, '#8a3040', .55);
    if (side) {
      if (bd === 1) { P(H.s, 11, hy + 9, 3, 1); P(H.b, 11, hy + 9, 2, 1); }
      else if (bd === 2) { P(H.s, 6, hy + 7, 1, 3); P(H.b, 6, hy + 10, 7, 1); P(H.s, 7, hy + 11, 5, 1); P(H.b, 11, hy + 9, 3, 1); P(M, 11, hy + 10); }
      else { P(H.b, 11, hy + 10, 2, 1); P(H.s, 11, hy + 11, 2, 1); }
    } else {
      if (bd === 1) { P(H.b, 6, hy + 9, 6, 1); P(H.s, 6, hy + 9); P(H.s, 11, hy + 9); P(H.h, 7, hy + 9); }
      else if (bd === 2) { P(H.s, 4, hy + 7, 1, 3); P(H.s, 13, hy + 7, 1, 3); P(H.b, 5, hy + 9, 8, 1); P(H.b, 5, hy + 10, 8, 1); P(H.s, 6, hy + 11, 6, 1); P(M, 8, hy + 10, 2, 1); P(H.h, 6, hy + 9); }
      else { P(H.b, 8, hy + 10, 2, 1); P(H.s, 8, hy + 11, 2, 1); P(H.b, 7, hy + 9, 4, 1); }
    }
  }
  function hairTails(hy, hs, behind) {   // đuôi ngựa (5) và hai bím (6), đung đưa theo bước
    const sw = walk ? Math.round(Math.sin(ph * TAU)) : 0, tie = Ac;
    const tail = (x0, y0, n, dx) => { for (let i = 0; i < n; i++) { const x = x0 + (i > 2 ? dx : 0) + (i > n - 3 ? dx : 0), w = i > n - 2 ? 1 : 2; P(Hr.b, x, y0 + i, w, 1); P(Hr.s, x + w - 1, y0 + i); if (i < 2) P(Hr.h, x, y0 + i); } };
    if (hs === 5) {
      if (side && behind) { tail(1, hy + 4, 7, -sw); P(tie.b, 2, hy + 3, 2, 1); P(tie.h, 2, hy + 3); }
      else if (up && !behind) { tail(8, hy + 7, 8, sw); P(tie.b, 8, hy + 6, 2, 1); }
    } else {
      if (side && behind) { tail(1, hy + 4, 8, -sw); P(tie.b, 2, hy + 3, 2, 1); }
      else if (!side && !behind) { tail(1, hy + 4, 9, -sw); tail(15, hy + 4, 9, sw); P(tie.b, 1, hy + 3, 2, 1); P(tie.b, 15, hy + 3, 2, 1); P(tie.h, 1, hy + 3); P(tie.h, 15, hy + 3); }
    }
  }
  function capDraw(cap, hy) {
    const C = R(L.capC || '#c8352e');
    if (cap === 1) {   // mũ len có quả bông
      const x0 = side ? 2 : 3, w = 12;
      P(C.b, x0 + 1, hy - 2, w - 2, 1); P(C.b, x0, hy - 1, w, 4); P(C.h, x0 + 2, hy - 2, 4, 1); P(C.h, x0 + 1, hy - 1, 2, 2); P(C.s, x0 + w - 1, hy - 1, 1, 4);
      for (let x = x0; x < x0 + w; x++) P(x & 1 ? C.s : C.b, x, hy + 3, 1, 2);
      const px = side ? 5 : 7; P('#f4f0e6', px, hy - 4, 4, 2); P('#d8d0c4', px + 2, hy - 3, 2, 1); P('#ffffff', px, hy - 4);
    } else if (cap === 2) {   // bịt tai
      const band = '#3a3440';
      if (side) { P(band, 5, hy - 1, 6, 1); P(band, 4, hy, 1, 5); P(C.b, 2, hy + 5, 4, 4); P(C.h, 2, hy + 5, 2, 1); P(C.s, 5, hy + 6, 1, 3); }
      else { P(band, 4, hy - 1, 10, 1); P(band, 3, hy, 1, 5); P(band, 14, hy, 1, 5); P(C.b, 1, hy + 5, 3, 4); P(C.h, 1, hy + 5, 2, 1); P(C.s, 3, hy + 6, 1, 3); P(C.b, 14, hy + 5, 3, 4); P(C.h, 14, hy + 5); P(C.s, 16, hy + 6, 1, 3); }
    } else if (cap === 3) {   // mũ lưỡi trai
      if (side) { P(C.b, 2, hy - 1, 11, 4); P(C.h, 3, hy - 1, 5, 1); P(C.s, 2, hy + 1, 2, 2); P(C.s, 11, hy + 3, 6, 1); P(C.d, 12, hy + 4, 5, 1); P(C.d, 7, hy - 2, 2, 1); }
      else if (up) { P(C.b, 3, hy - 1, 12, 5); P(C.h, 4, hy - 1, 5, 1); P(C.d, 7, hy + 3, 4, 1); P(C.d, 8, hy - 2, 2, 1); }
      else { P(C.b, 3, hy - 1, 12, 4); P(C.h, 4, hy - 1, 5, 1); P(C.s, 13, hy, 1, 3); P(C.d, 8, hy - 2, 2, 1); P('#f4f0e6', 8, hy + 1, 2, 1); P(C.s, 2, hy + 3, 14, 1); P(C.d, 3, hy + 4, 12, 1); }
    } else if (cap === 4) {   // bờm sừng tuần lộc
      const A1 = '#8a5a32', A2 = '#b07a48', ant = (x, m) => { P(A1, x, hy - 4, 1, 4); P(A1, x - m, hy - 3); P(A2, x - 2 * m, hy - 4); P(A1, x + m, hy - 2); P(A2, x + 2 * m, hy - 3); P(A2, x, hy - 4); };
      if (side) { ant(6, 1); ant(10, 1); P('#c8352e', 8, hy - 1, 2, 1); } else { ant(4, 1); ant(13, -1); P('#c8352e', 8, hy - 1, 2, 1); }
    } else if (cap === 5) {   // mũ nồi
      if (side) { P(C.b, 2, hy - 1, 11, 2); P(C.b, 3, hy - 2, 8, 1); P(C.h, 4, hy - 2, 4, 1); P(C.s, 2, hy + 1, 10, 1); P(C.d, 6, hy - 3); }
      else { P(C.b, 2, hy - 1, 13, 2); P(C.b, 3, hy - 2, 10, 1); P(C.h, 4, hy - 2, 4, 1); P(C.s, 3, hy + 1, 12, 1); P(C.b, 12, hy + 1, 3, 1); P(C.d, 8, hy - 3); }
    } else if (cap === 6) {   // nơ cài tóc
      const bx = side ? 3 : 11;
      P(C.b, bx, hy - 1, 2, 3); P(C.b, bx + 3, hy - 1, 2, 3); P(C.h, bx, hy - 1); P(C.h, bx + 3, hy - 1); P(C.d, bx + 2, hy, 1, 1); P(C.s, bx + 1, hy + 1); P(C.s, bx + 4, hy + 1);
    }
  }
  function beard(hy) {
    const W = '#f4f0e6', Ws = '#d8d0c4', Wd = '#b8b0a4';
    if (side) { P(W, 6, hy + 9, 8, 3); P(W, 7, hy + 12, 6, 2); P(W, 8, hy + 14, 3, 1); P(Ws, 6, hy + 11, 2, 2); P(Wd, 9, hy + 13); P(W, 11, hy + 9, 4, 1); P(mix(L.skin, '#b04a52', .4), 14, hy + 9); P(W, 5, hy + 5, 1, 4); }
    else { P(W, 3, hy + 9, 12, 3); P(W, 4, hy + 12, 10, 2); P(W, 6, hy + 14, 6, 1); P(Ws, 13, hy + 10, 2, 2); P(Ws, 6, hy + 13); P(Wd, 10, hy + 14); P(W, 3, hy + 5, 1, 4); P(W, 14, hy + 5, 1, 4); P(Ws, 5, hy + 9, 3, 1); P(Ws, 10, hy + 9, 3, 1); P(mix(L.skin, '#b04a52', .5), 8, hy + 9, 2, 1); }
  }
  function santaHat(hy) {
    const Rd = R('#c8352e'), W = '#f4f0e6', Ws = '#d8d0c4', sw = walk ? Math.round(Math.sin(ph * TAU * 2)) : 0;
    if (side) { P(Rd.b, 4, hy - 1, 9, 4); P(Rd.h, 5, hy - 1, 4, 1); P(Rd.s, 4, hy + 1, 2, 2); P(Rd.b, 2, hy, 3, 2); P(Rd.s, 1, hy + 1 + sw, 2, 2); P(W, 0, hy + 2 + sw, 2, 2); P(W, 3, hy + 3, 11, 2); P(Ws, 3, hy + 4, 11, 1); }
    else { P(Rd.b, 4, hy - 1, 10, 4); P(Rd.h, 5, hy - 1, 4, 1); P(Rd.s, 12, hy, 2, 3); P(Rd.b, 12, hy - 2, 3, 2); P(Rd.s, 14, hy - 2 + sw, 2, 2); P(W, 15, hy - 3 + sw, 2, 2); P(W, 2, hy + 3, 14, 2); P(Ws, 2, hy + 4, 14, 1); P(W, 3, hy + 3, 2, 1); }
  }
  function headgear() {
    const cap = (L.cap | 0) % 8, canHat = k !== 'priest' && k !== 'nun' && k !== 'angel';
    if (k === 'santa' || (canHat && (L.hat || cap === 7))) santaHat(HY + lag);
    else if (canHat && cap) capDraw(cap, HY + lag);
    if (k === 'angel') { const Gd = R(GOLD), hy = HY - 3 + lag; P(Gd.b, 5, hy, 8, 1); P(Gd.h, 6, hy, 3, 1); P(Gd.s, 4, hy + 1); P(Gd.s, 13, hy + 1); P(Gd.b, 5, hy + 2, 8, 1); P('rgba(255,240,170,.55)', 6, hy + 1, 6, 1); }
  }

  /* ---------- chân ---------- */
  function shoeFront(x, y, toe) {
    if (shoeSt === 1 || shoeSt === 3) { P(Sh.b, x, y - 2, 4, 2); P(Sh.h, x + (toe ? 0 : 1), y - 2, 1, 2); if (shoeSt === 3) { P('#f4f0e6', x, y - 2, 4, 1); P('#d8d0c4', x + 2, y - 2, 2, 1); } }
    P(Sh.b, x, y, 4, 1);
    if (up) P(Sh.h, x + 1, y, 2, 1);
    else if (shoeSt === 0) { P(SOLE, x + toe, y); P(Sh.h, x + (toe ? 0 : 3), y); }
    else P(Sh.h, x + toe, y, shoeSt === 2 ? 2 : 1, 1);
    P(SOLEC, x, y + 1, 4, 1); P(SOLE2, x + (toe ? 3 : 0), y + 1);
  }
  function legFront(x, Lg, left, relax) {
    const zs = up ? -Lg.z : Lg.z, lift = Math.round(Lg.lift * LIFT), top = 26 + Math.min(0, Math.round(zs)) - lift;
    const kneeY = HIP + Math.max(1, ((top - HIP) >> 1) - 1);
    for (let y = HIP; y < top; y++) {
      const shin = y > kneeY && (lift > 0 || relax), xx = x + (shin && lift > 1 ? (left ? 1 : -1) : 0);   // cẳng chân co vào khi nhấc
      const c = legC(y);
      P(c.b, xx, y, 4, 1); P(left ? c.h : c.b, xx, y); P(c.s, xx + 3, y);
      if (pst === 1 && y < top - 2) P(B.h, xx + (left ? 2 : 1), y);   // đường chỉ jeans
    }
    const KC = legC(kneeY);
    if (lift > 0 || relax) { P(KC.h, x + 1, kneeY, 2, 1); P(KC.s, x + (left ? 3 : 0), kneeY + 1); }   // gối nhô ra
    else if (top - HIP > 2) P(KC.s, x + (left ? 1 : 2), HIP + 2, 1, 1);
    const cx = x + (lift > 1 ? (left ? 1 : -1) : 0);
    if (pst === 1) { P(B.h, cx, top - 1, 4, 1); P(B.s, cx, top - 2, 4, 1); } else P(legC(top - 1).s, cx, top - 1, 4, 1);
    if (pst === 2) P(B.s, x, HIP + 1, 4, 1);
    shoeFront(x + (lift > 1 ? (left ? 1 : -1) : 0) + (relax ? (left ? -1 : 1) * 0 : 0), top, left ? 1 : 2);
  }
  function legsFront() {
    if (idleStand) {   // đứng thả lỏng: hai chân dang, dồn trọng tâm chân trái, chân phải chùng gối
      legFront(4, { z: 0, lift: 0 }, true, false); legFront(10, { z: up ? .6 : -.6, lift: 0 }, false, true);
      P(B.d, 8, HIP, 2, 1); P(B.b, 7, HIP, 4, 1); return;
    }
    if (up) { legFront(5, LB, true); legFront(9, LA, false); } else { legFront(5, LA, true); legFront(9, LB, false); }
    P(B.d, 8, HIP, 2, 1);
  }
  function shoeSide(fx, top, near, mode) {
    const sb = near ? Sh.b : Sh.s, sh = near ? Sh.h : Sh.b, so = near ? SOLEC : SOLE2, SOLE = shoeSt === 0 ? '#ece8e0' : sh;
    if ((shoeSt === 1 || shoeSt === 3) && mode !== 'heel') { P(sb, fx, top - 2, 3, 2); P(sh, fx + 1, top - 2, 1, 2); if (shoeSt === 3) P(near ? '#f4f0e6' : '#d8d0c4', fx, top - 2, 3, 1); }
    if (mode === 'heel') { P(sb, fx + 1, top - 1, 2, 1); P(sb, fx + 2, top, 3, 1); P(SOLE, fx + 5, top); P(so, fx + 3, top + 1, 3, 1); P(sh, fx + 2, top - 1); }      // nhón gót sắp nhấc chân
    else if (mode === 'toe') { P(sb, fx, top, 3, 1); P(sb, fx + 3, top - 1, 2, 1); P(SOLE, fx + 5, top - 1); P(so, fx, top + 1, 3, 1); P(so, fx + 3, top, 2, 1); P(sh, fx + 1, top); }   // gót chạm đất, mũi hếch
    else { P(sb, fx, top, 4, 1); P(sh, fx + 1, top); P(SOLE, fx + 4, top); P(so, fx, top + 1, 5, 1); }
  }
  function legSide(Lg, near) {
    const c = near ? B : { h: B.b, b: B.s, s: B.d }, lift = Math.round(Lg.lift * LIFT);
    const fx = 6 + Math.round(Lg.z * STRIDE), top = 26 - lift, hx = 6 + Math.round(lean / 2), n = top - HIP;
    const mode = !walk ? '' : lift === 0 && Lg.z < -.55 ? 'heel' : lift === 0 && Lg.z > .6 ? 'toe' : '';
    const kx = (hx + fx) / 2 + (Lg.lift > .2 ? 1.2 + Lg.lift * (run ? 1.6 : 1) : mode === 'heel' ? .9 : 0);
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0, x = Math.round(t < .5 ? hx + (kx - hx) * t * 2 : kx + (fx - kx) * (t - .5) * 2);
      const L0 = legC(HIP + i), cc = near ? L0 : { h: L0.b, b: L0.s, s: L0.d };
      P(cc.b, x, HIP + i, 3, 1); if (near) { P(mix(L0.d, '#140e18', .6), x - 1, HIP + i); P(cc.h, x + 1, HIP + i); } else P(cc.h, x, HIP + i); P(cc.s, x + 2, HIP + i);
    }
    if (n > 1) { const L1 = legC(top - 1); P(pst === 1 ? B.h : (near ? L1.s : L1.d), Math.round(fx), top - 1, 3, 1); }
    shoeSide(fx, top, near, mode);
  }
  function skirt() {
    if (pst !== 3 && pst !== 4) return;
    const Cc = skirtC, long = pst === 4, bot = long ? 24 : HIP + (low ? 1 : 2), sw = walk ? Math.round(Math.sin(ph * TAU)) : 0;
    for (let y = HIP; y <= bot; y++) {
      const t = (y - HIP) / Math.max(1, bot - HIP), wd = low ? 0 : Math.round(t * (long ? 2 : 1.4));
      if (side) { const x0 = 4 - wd, x1 = 11 + wd + (long && t > .5 ? sw : 0); P(Cc.b, x0, y, x1 - x0 + 1, 1); P(Cc.s, x0, y); P(Cc.h, x0 + 1, y); P(Cc.s, x1, y); }
      else { const x0 = 4 - wd, x1 = 13 + wd, s2 = long && t > .5 ? sw : 0; P(Cc.b, x0 + s2, y, x1 - x0 + 1, 1); P(Cc.h, x0 + s2, y); P(Cc.s, x1 + s2, y); if (y > HIP) for (let x = 6; x <= 11; x += 2) P(Cc.s, x + s2, y); }
    }
    if (side) P(Cc.d, 4, bot, 8, 1); else P(Cc.d, 4, bot, 10, 1);
  }
  function legsSide() {
    if (idleStand) { legSide({ z: -.6, lift: 0 }, false); legSide({ z: .45, lift: 0 }, true); return; }   // đứng chân trước chân sau
    legSide(LB, false); legSide(LA, true);
  }
  function lowerFront() {
    const B = pst >= 3 ? skirtC : legC(HIP);
    if (sit) {
      P(B.b, 4, HIP, 10, 2); P(B.h, 4, HIP, 10, 1); P(B.s, 8, HIP, 2, 2); P(B.s, 13, HIP, 1, 2);
      if (!up) { shoeFront(4, Math.min(26, HIP + 2), 1); shoeFront(10, Math.min(26, HIP + 2), 2); }
    } else if (kneel) {
      if (up) { P(B.b, 4, HIP, 10, 2); P(B.s, 8, HIP, 2, 2); P(Sh.b, 4, HIP + 2, 4, 1); P(Sh.b, 10, HIP + 2, 4, 1); P(SOLE, 4, HIP + 3, 4, 1); P(SOLE, 10, HIP + 3, 4, 1); }
      else { P(B.b, 5, HIP, 3, 3); P(B.b, 10, HIP, 3, 3); P(B.h, 5, HIP, 1, 3); P(B.s, 12, HIP, 1, 3); P(B.s, 5, HIP + 2, 3, 1); P(B.s, 10, HIP + 2, 3, 1); P(B.b, 7, HIP, 4, 1); }
    }
  }
  function lowerSide() {
    const B = pst >= 3 ? skirtC : legC(HIP);
    if (sit) { P(B.b, 6, HIP, 7, 2); P(B.h, 6, HIP, 7, 1); P(B.s, 11, HIP + 2, 3, Math.max(0, 26 - HIP - 2)); P(Sh.b, 11, 26, 4, 1); P(SOLE, 15, 26); P(SOLE, 11, 27, 5, 1); }
    else if (kneel) { P(B.b, 6, HIP, 3, 2); P(B.h, 6, HIP, 1, 2); P(B.b, 3, HIP + 2, 6, 1); P(B.s, 3, HIP + 3, 6, 1); P(Sh.b, 1, HIP + 2, 2, 1); P(SOLE, 0, HIP + 2, 1, 2); P(Sh.s, 1, HIP + 3, 2, 1); }
  }

  /* ---------- áo dài thụng ---------- */
  function robeBody() {
    const bottom = low ? HIP + (kneel ? 2 : 1) : 25, sw = walk ? Math.round(Math.sin(ph * TAU)) : 0;
    for (let y = TY; y <= bottom; y++) {
      const t = (y - TY) / Math.max(1, bottom - TY), wd = low ? 0 : Math.round(t * 1.6);
      if (side) { const x0 = 5 - wd, x1 = 12 + wd + (t > .6 ? sw : 0); P(Tp.b, x0, y, x1 - x0 + 1, 1); P(Tp.h, x0 + 1, y); P(Tp.s, x0, y); P(Tp.s, x1, y); }
      else { const x0 = 4 - wd, x1 = 13 + wd; P(Tp.b, x0, y, x1 - x0 + 1, 1); P(Tp.h, x0, y); P(Tp.s, x1, y); }
    }
    if (!low) {
      const f1 = 7 + (side ? 0 : sw), f2 = 10 - (side ? 0 : sw);
      for (let y = HIP - 1; y < 25; y++) { P(Tp.s, f1, y); if (!side) P(Tp.s, f2, y); else P(Tp.s, 10 + sw, y); }
      if (side) P(Tp.d, 4, 25, 10, 1); else P(Tp.d, 3, 25, 12, 1);
      // giày thò dưới gấu
      if (side) { for (const [Lg, near] of [[LB, false], [LA, true]]) { if (Lg.lift > .2) continue; const fx = 7 + Math.round(Lg.z * 3); P(near ? Sh.b : Sh.s, fx, 26, 4, 1); P(SOLE, fx + 3, 26); P(near ? SOLE : '#bdb6aa', fx, 27, 5, 1); } }
      else { if (LA.lift < .2) shoeFront(4, 26, 1); if (LB.lift < .2) shoeFront(10, 26, 2); }
    } else if (kneel && up) { P(SOLE, 4, HIP + 3, 4, 1); P(SOLE, 10, HIP + 3, 4, 1); }
    else if (sit && !up) { if (side) { P(Sh.b, 11, 26, 4, 1); P(SOLE, 11, 27, 5, 1); } else { shoeFront(4, 26, 1); shoeFront(10, 26, 2); } }
  }

  /* ---------- thân ---------- */
  const torsoMap = { t: Tp.b, T: Tp.h, u: Tp.s, U: Tp.d, c: dstr, C: mix(dstr, '#e8e4dc', .55), w: '#f4f0e6', W: '#cfc8bc', r: Ac.b, R: Ac.h, y: Ac.s, q: '#3b3f5c', x: S.s, X: S.d, g: GOLD, o: B.b, O: B.h, Q: B.s };
  function torso() {
    if (robe) { robeDetails(); return; }
    const rowsT = CHAR_TPL.TORSO[outfit][D];
    let idx = kid ? [0, 1, 2, 4, 5, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
    if (breath) idx = idx.filter((_, i) => i !== idx.length - 2);
    idx.forEach((r, i) => tpl([rowsT[r]], 0, TY + breath + i, torsoMap));
    // dây rút đung đưa khi đi
    if (outfit === 'hoodie' && down && walk && !kid) { const s = f & 7; if (s === 1 || s === 2) { P(Tp.b, 7, TY + 3); P('#e8e4dc', 7, TY + 2); } if (s === 5 || s === 6) { P(Tp.b, 10, TY + 3); P('#e8e4dc', 10, TY + 2); } }
    if (aodai) aodaiFlaps();
  }
  function aodaiFlaps() {
    const A = Tp, bot = 23, sw = walk ? Math.round(Math.sin(ph * TAU)) : 0;
    if (low) { if (!up && sit) { P(A.b, 5, HIP, 8, 2); P(A.h, 5, HIP, 1, 2); } return; }
    if (side) { P(A.b, 9 + sw, HIP, 4, bot - HIP); P(A.h, 9 + sw, HIP, 1, bot - HIP); P(A.s, 4 - sw, HIP, 3, bot - HIP - 1); P(A.d, 4 - sw, bot - 2, 3, 1); }
    else { P(A.b, 5 + sw, HIP, 8, bot - HIP); P(A.h, 5 + sw, HIP, 1, bot - HIP); P(A.s, 12 + sw, HIP, 1, bot - HIP); P(A.s, 5 + sw, bot - 1, 8, 1); }
  }
  function robeDetails() {
    const W = R('#f4f0e6'), y0 = TY;
    if (k === 'nun' && down) { P(GOLD, 8, y0 + 2, 2, 1); P(GOLD, 8, y0 + 1, 1, 4); P('#7a6a5a', 4, TB, 10, 1); }
    if (k === 'choir') { if (!side) { P('#f4f0e6', 5, y0, 8, 1); P(W.s, 6, y0, 6, 1); const gl = TH + (low ? 0 : 5); P(GOLD, up ? 8 : 6, y0 + 1, 1, gl); if (!up) P(GOLD, 11, y0 + 1, 1, gl); } else { P('#f4f0e6', 9, y0, 4, 1); P(GOLD, 11, y0 + 1, 1, TH + 3); } }
    if (k === 'server') {
      const bot = Math.min(low ? HIP + 1 : HIP + 2, 25);
      if (side) { P(W.b, 5, y0, 8, bot - y0 + 1); P(W.s, 5, y0, 1, bot - y0 + 1); P(W.h, 6, y0, 1, bot - y0); for (let x = 5; x < 13; x += 2) P(W.s, x, bot); }
      else { P(W.b, 3, y0, 12, bot - y0 + 1); P(W.h, 3, y0, 1, bot - y0 + 1); P(W.s, 14, y0, 1, bot - y0 + 1); for (let x = 3; x < 15; x += 2) P(W.s, x, bot); P(Tp.b, 7, y0, 4, 1); if (down) P(Tp.s, 8, y0, 2, 1); }
    }
    if (k === 'santa') {
      const bot = low ? HIP + (kneel ? 2 : 1) : 25;
      if (side) { P('#f4f0e6', 4, bot, 10, 1); P('#1a1420', 5, TB - 1, 8, 1); P(GOLD, 10, TB - 1); P('#f4f0e6', 10, y0, 2, TB - y0 - 1); }
      else { P('#f4f0e6', 3, bot, 12, 1); P('#1a1420', 4, TB - 1, 10, 1); P(GOLD, 8, TB - 1, 2, 1); if (down) P('#f4f0e6', 8, y0, 2, TB - y0 - 1); }
    }
    if (k === 'angel' && down) { P(GOLD, 4, TB, 10, 1); P('#e8e0d0', 8, y0 + 1, 2, TH - 1); }
    if (k === 'priest' && !vested && down) { P(Tp.s, 8, y0 + 1, 2, TH + (low ? 0 : 5)); P(GOLD, 4, TB, 10, 1); P(GOLD, 6, y0 + 1, 1, TH + (low ? 0 : 6)); P(GOLD, 11, y0 + 1, 1, TH + (low ? 0 : 6)); }
  }
  function chasuble() {
    if (!vested) return;
    const bot = low ? HIP + 1 : Math.min(HIP + 3, 24);
    for (let y = TY; y <= bot; y++) {
      if (side) { const x0 = y < TY + 2 ? 6 : 5; P(V.b, x0, y, 14 - x0, 1); P(V.s, x0, y); P(V.h, 12, y); }
      else { const x0 = y < TY + 2 ? 4 : 3, w = y < TY + 2 ? 10 : 12; P(V.b, x0, y, w, 1); P(V.h, x0, y); P(V.s, x0 + w - 1, y); }
    }
    if (side) P(V.s, 5, bot, 9, 1); else P(V.s, 3, bot, 12, 1);
    const Gd = R(GOLD);
    if (down) { P(Gd.b, 8, TY + 1, 2, bot - TY); P(Gd.h, 8, TY + 1, 1, bot - TY); P(Gd.b, 6, TY + 3, 6, 1); P(Gd.h, 6, TY + 3, 2, 1); P('#f4f0e6', 7, TY, 4, 1); }
    else if (up) { P(Gd.b, 8, TY + 1, 2, bot - TY); P(Gd.b, 6, TY + 3, 6, 1); P(Gd.h, 8, TY + 1, 1, bot - TY); }
    else P(Gd.b, 11, TY + 1, 1, bot - TY);
  }
  function scarfDraw(behind) {
    if (!L.scarf || robe || outfit === 'coat') return;
    const C = R(L.scarfC || acc), y = TY + breath, fl = walk ? ((f >> 1) & 1) : 0;
    if (side) {
      if (behind) { P(C.b, 3 - fl, y + 1 + lag, 2, 4); P(C.s, 2 - fl, y + 3 + lag, 2, 3); P(C.d, 2 - fl, y + 5 + lag, 2, 1); return; }
      P(C.b, 5, y, 8, 2); P(C.h, 6, y, 5, 1); P(C.s, 5, y + 1); P(C.s, 12, y + 1);
    } else if (behind) return;
    else if (down) { P(C.b, 5, y, 8, 2); P(C.h, 6, y, 6, 1); P(C.s, 5, y + 1, 8, 1); P(C.b, 9, y + 2, 2, 4 + lag); P(C.s, 10, y + 2, 1, 4 + lag); P(C.d, 9, y + 6 + lag, 2, 1); P(C.h, 9, y + 2); }
    else { P(C.b, 5, y, 8, 2); P(C.h, 5, y, 8, 1); P(C.b, 6, y + 2, 2, 3 + lag); P(C.s, 7, y + 2, 1, 3 + lag); P(C.d, 6, y + 5 + lag, 2, 1); }
  }
  function bagBehind() {
    if (!bag) return;
    const y = TY + lag;
    if (side) { P(BAG.b, 1, y + 1, 4, TH - 1); P(BAG.h, 1, y + 1, 4, 1); P(BAG.s, 1, y + 2, 1, TH - 3); P(BAG.d, 2, y + 4, 3, 1); P(BAG.h, 2, y + 5, 2, 1); }
    else if (down) { P(BAG.s, 2, y + 1, 1, TH - 3); P(BAG.s, 15, y + 1, 1, TH - 3); }
  }
  function bagFront() {
    if (!bag) return;
    const y = TY + lag;
    if (down) { P(BAG.b, 5, TY + breath, 1, kid ? 4 : 5); P(BAG.b, 12, TY + breath, 1, kid ? 4 : 5); P(BAG.h, 5, TY + breath); P(BAG.h, 12, TY + breath); }
    else if (up) {
      P(BAG.b, 4, y, 10, TH - 1); P(BAG.h, 4, y, 10, 1); P(BAG.h, 4, y, 1, TH - 1); P(BAG.s, 13, y + 1, 1, TH - 2); P(BAG.b, 7, y - 1, 4, 1);
      P(BAG.d, 5, y + 2, 8, 1); P(BAG.s, 6, y + 3, 6, TH - 5); P(BAG.h, 6, y + 3, 6, 1); P('#8a8494', 9, y + 2);
    } else { P(BAG.b, 6, TY + breath, 1, kid ? 3 : 4); P(BAG.h, 6, TY + breath); }
  }

  /* ---------- tay ---------- */
  function armFront(left, z, out) {
    const x = left ? 2 : 14, dz = Math.round(up ? -z : z), y0 = TY + breath, dir = left ? 1 : -1;
    // tay vung về trước thì khép vào thân và thấp xuống, vung ra sau thì ngắn lại và dang ra; chạy thì co khuỷu
    const len = (kid ? 4 : 6) + (run ? -2 : dz) - (sit ? 1 : 0) - (run && dz > 0 ? 1 : 0);
    const sh = run ? (dz > 0 ? 2 : -1) * dir : dz > 0 ? dir : dz < 0 ? -dir : out ? -dir : 0;
    const bend = Math.max(1, len >> 1);
    P(slv.b, left ? 3 : 14, y0, 1, 1);
    for (let i = 1; i < len; i++) { const xx = x + (i > bend ? sh : 0), cc = shortSleeve && i > 2 ? S : slv; P(cc.b, xx, y0 + i, 2, 1); P(left ? cc.h : cc.s, left ? xx : xx + 1, y0 + i); }
    if (shortSleeve) P(Tp.s, x, y0 + 2, 2, 1);
    const hx = x + sh;
    P(shortSleeve ? S.b : robe ? slv.s : Tp.d, hx, y0 + len, 2, 1);
    if (robe && !kid) P(slv.b, left ? hx - 1 : hx + 2, y0 + len - 1, 1, 2);
    P(S.b, hx, y0 + len + 1, 2, 1); P(S.s, left ? hx : hx + 1, y0 + len + 2); P(S.h, left ? hx + 1 : hx, y0 + len + 1);
  }
  function armsFront() {
    const y0 = TY + breath;
    if (pray && !up) {
      P(slv.b, 3, y0 + 1, 2, 2); P(slv.b, 13, y0 + 1, 2, 2); P(slv.b, 4, y0 + 3, 4, 1); P(slv.b, 10, y0 + 3, 4, 1); P(slv.s, 4, y0 + 3, 4, 1); P(slv.h, 3, y0 + 1, 1, 2);
      P(S.b, 8, y0 + 1, 2, 3); P(S.s, 9, y0 + 2, 1, 2); P(S.h, 8, y0 + 1); P(S.b, 8, y0, 1, 1); return;
    }
    if (pray && up) { P(slv.b, 2, y0 + 1, 2, 4); P(slv.b, 14, y0 + 1, 2, 4); P(slv.s, 15, y0 + 1, 1, 4); return; }
    if (sit && !up) {
      for (const left of [true, false]) { const x = left ? 2 : 14; P(slv.b, left ? 3 : 14, y0); P(slv.b, x, y0 + 1, 2, 4); P(left ? slv.h : slv.s, left ? x : x + 1, y0 + 1, 1, 4); P(Tp.d, x, y0 + 5, 2, 1); P(slv.b, left ? 4 : 12, y0 + 5, 2, 1); P(S.b, left ? 5 : 11, y0 + 6, 2, 1); }
      return;
    }
    if (idleStand) { armFront(true, 0, true); armFront(false, [0, .4, .4, 0][idle] * (up ? -1 : 1), false); }
    else { armFront(true, LB.z); armFront(false, LA.z); }
    if (old && !up && !low) { P(CANE, 16, TY + 7, 1, 27 - TY - 7); P(CANE, 15, TY + 7); P(shade(CANE, .3), 16, TY + 7); }
  }
  function seg(x0, y0, x1, y1, c) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2));
    for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t); P(c.b, x, y, 2, 1); P(c.h, x, y); }
  }
  function armSide(z, near) {
    const c = near ? slv : { h: slv.b, b: slv.s, s: slv.d }, sk = near ? S : { h: S.b, b: S.s, s: S.d };
    const y0 = TY + breath;
    if (pray) { P(c.b, 7, y0, 2, 3); P(c.b, 8, y0 + 3, 3, 1); P(c.s, 9, y0 + 2, 2, 1); P(sk.b, 11, y0 + 1, 2, 3); P(sk.s, 12, y0 + 2, 1, 2); P(sk.h, 11, y0 + 1); return; }
    if (sit) { P(c.b, 7, y0, 2, 5); P(c.h, 7, y0, 1, 5); P(c.b, 8, y0 + 5, 3, 1); P(Tp.d, 10, y0 + 5); P(sk.b, 11, y0 + 5, 2, 2); return; }
    const zz = idleStand ? (near ? -.25 : .2) : z, sx = (near ? 7 : 9), sy = y0 + 1, th = zz * (run ? .95 : .62), be = run ? 1.4 : .18 + Math.max(0, zz) * .7, l1 = kid ? 2 : 3, l2 = kid ? 1.5 : 2.6;
    const ex = sx + Math.sin(th) * l1, ey = sy + Math.cos(th) * l1, hx = ex + Math.sin(th + be) * l2, hy = ey + Math.cos(th + be) * l2;
    P(c.b, sx, y0, 2, 1);
    seg(sx, sy, ex, ey, c); seg(ex, ey, hx, hy, shortSleeve ? sk : c);
    const cx = Math.round(hx), cy = Math.round(hy);
    P(shortSleeve ? sk.b : robe ? c.s : Tp.d, cx, cy, 2, 1);
    const tx = Math.round(hx + Math.sin(th + be) * 1.4), ty = Math.round(hy + Math.cos(th + be) * 1.4);
    P(sk.b, tx, ty, 2, 2); P(sk.s, tx + 1, ty + 1); P(sk.h, tx, ty);
    if (near && old && !low) { P(CANE, tx + 2, ty, 1, 28 - ty); P(CANE, tx + 1, ty); }
  }

  /* ---------- cánh thiên thần (vỗ theo nhịp thở và bước) ---------- */
  function wings() {
    if (k !== 'angel') return;
    const W = R('#ffffff'), fl = walk ? ((f & 3) < 2 ? 1 : 0) : breath, y = TY - 2 + fl;
    if (side) { P(W.s, 1, y + 1, 5, 6); P(W.b, 1, y, 5, 5); P(W.h, 1, y, 2, 1); P(W.s, 2, y + 3, 3, 1); }
    else for (const x of [0, 15]) { P(W.s, x, y + 1, 3, 7 - fl); P(W.b, x, y, 3, 6 - fl); P(W.h, x === 0 ? 0 : 17, y, 1, 3); P(W.s, x + 1, y + 3, 1, 2); }
  }

  /* ---------- lắp ráp ---------- */
  const body = () => { OX = sway + (run && side ? 1 : 0); OY = 0; }, top = () => { OX = sway + lean; OY = 0; }, base = () => { OX = 0; OY = 0; };
  body(); if (!up) wings();
  if (side) {
    bagBehind();
    if (!robe && !pray && !sit) armSide(-LB.z, false);
    body(); scarfDraw(true);
    base(); if (robe) robeBody(); else if (low) lowerSide(); else { legsSide(); skirt(); }
    body(); torso(); chasuble(); scarfDraw(false); bagFront();
    top(); head(); headgear();
    body(); armSide(-LA.z, true);
  } else {
    bagBehind();
    base(); if (robe) robeBody(); else if (low) lowerFront(); else { legsFront(); skirt(); }
    body(); torso(); scarfDraw(false);
    if (vested && down) { armsFront(); chasuble(); } else { chasuble(); armsFront(); }
    bagFront();
    top(); head(); headgear();
    body(); if (up) wings();
    if (pray && down) { P(S.b, 8, TY + breath, 1, 1); }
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
  } else if (tool === 'straw') {      // bó rơm ôm trước ngực
    const bx = x - 6, by = y - 15;
    P('#1a1420', bx - 1, by - 1, 14, 8); P('#d8b45a', bx, by, 12, 6); P('#f0d080', bx, by, 12, 1); P('#b08a3a', bx, by + 5, 12, 1); P('#8a6a30', bx + 3, by, 1, 6); P('#8a6a30', bx + 8, by, 1, 6);
    P('#d8b45a', bx - 2, by + 2, 2, 1); P('#d8b45a', bx + 12, by + 3, 2, 1);
  } else if (tool === 'lantern') {    // đèn ngôi sao trên que
    const bx = x + (dir === 'left' ? -7 : 7), by = y - 22 + (moving ? Math.round(Math.sin(t * 9)) : 0);
    P('#1a1420', bx - 1, by + 2, 2, 12); P('#8a5a32', bx - 1, by + 3, 1, 10);
    starPx(g, bx, by, 4, '#1a1420'); starPx(g, bx, by, 3, '#e83a3a', '#ff9a7a'); P('#fff3b0', bx, by, 1, 1);
    g.fillStyle = 'rgba(255,170,110,.22)'; g.fillRect(bx - 6, by - 6, 13, 13);
  } else if (tool === 'gift') {
    P('#1a1420', x - 4, y - 14, 9, 8); P('#58a6ff', x - 3, y - 13, 7, 6); P('#ff5a5a', x, y - 13, 1, 6); P('#ff5a5a', x - 3, y - 11, 7, 1); P('#ff5a5a', x - 2, y - 15, 2, 2); P('#ff5a5a', x + 1, y - 15, 2, 2);
  } else if (tool === 'staff') {      // gậy mục đồng
    const bx = x + (dir === 'left' ? -6 : 6);
    P('#1a1420', bx - 1, y - 24, 3, 24); P('#8a5a32', bx, y - 23, 1, 22); P('#8a5a32', bx + (dir === 'left' ? -2 : 1), y - 24, 2, 1); P('#8a5a32', bx + (dir === 'left' ? -3 : 3), y - 23, 1, 3);
  } else if (tool === 'doll') {       // Hài Nhi quấn khăn (đạo cụ)
    P('#1a1420', x - 4, y - 14, 9, 5); P('#f7f3ea', x - 3, y - 13, 7, 3); P('#f0d6b4', x + 1, y - 13, 3, 3);
  } else if (tool === 'crown') {      // vương miện Ba Vua
    const hy = y - 20; P('#1a1420', x - 5, hy - 1, 11, 4); P('#e8c45a', x - 4, hy, 9, 2); P('#e8c45a', x - 4, hy - 2, 1, 2); P('#e8c45a', x, hy - 2, 1, 2); P('#e8c45a', x + 4, hy - 2, 1, 2); P('#ff5a5a', x, hy, 1, 1);
  } else if (tool === 'mic') {
    const bx = x + (dir === 'left' ? -5 : 4); P('#1a1420', bx - 1, y - 18, 3, 6); P('#8a8e98', bx, y - 17, 1, 4); P('#2b2b33', bx - 1, y - 19, 3, 2);
  } else if (tool && tool.startsWith('balloon')) {   // 'balloon' hoặc 'balloon:#màu'
    const c = tool.split(':')[1] || '#ff5a5a', bx = x + (dir === 'left' ? -6 : 6), sw = Math.round(Math.sin(t * 2 + x * .1) * 1.5), by = y - 38 + Math.round(Math.sin(t * 2.6 + x) * 1);
    g.fillStyle = 'rgba(40,30,40,.7)'; for (let i = 0; i < 22; i++) g.fillRect(Math.round(bx + sw * i / 22), by + 8 + i, 1, 1);
    P('#1a1420', bx + sw - 4, by - 1, 9, 10); P(c, bx + sw - 3, by, 7, 8); P(shade(c, .4), bx + sw - 2, by + 1, 2, 2); P(shade(c, -.3), bx + sw - 3, by + 6, 7, 2); P(c, bx + sw, by + 8, 1, 1);
  } else if (tool === 'balloons') {   // chùm bóng bay của người bán
    [['#ff5a5a', -9, -4], ['#58a6ff', -3, -9], ['#ffd84a', 4, -5], ['#5be08a', 9, -1], ['#c78bff', 1, 0]].forEach(([c, ox, oy]) => {
      const bx = x + 6 + ox + Math.round(Math.sin(t * 2 + ox) * 1), by = y - 40 + oy;
      g.fillStyle = 'rgba(40,30,40,.6)'; for (let i = 0; i < 18; i++) g.fillRect(Math.round(bx + (x + 6 - bx) * i / 18), by + 7 + Math.round((y - 12 - by - 7) * i / 18), 1, 1);
      P('#1a1420', bx - 4, by - 1, 9, 9); P(c, bx - 3, by, 7, 7); P(shade(c, .4), bx - 2, by + 1, 2, 2);
    });
  } else if (tool === 'jbell') {
    const bx = x + (dir === 'left' ? -7 : 5), sh = Math.round(Math.sin(t * 14) * 1.5);
    P('#1a1420', bx - 1 + sh, y - 14, 6, 6); P('#e8c45a', bx + sh, y - 13, 4, 4); P('#fff3b0', bx + sh, y - 13, 1, 1); P('#c8352e', bx + 1 + sh, y - 15, 2, 2);
  } else if (tool === 'guitar') {
    const fl2 = dir === 'left' ? -1 : 1, bx = x - 2 * fl2;
    P('#1a1420', bx - 5, y - 12, 10, 8); P('#c08a58', bx - 4, y - 11, 8, 6); P('#5a3020', bx - 1, y - 9, 2, 2); P('#1a1420', bx + 3 * fl2, y - 17, 2, 7); P('#5a3020', bx + 4 * fl2 - (fl2 < 0 ? 1 : 0), y - 21, 2, 6);
  } else if (tool === 'paperlantern') {
    const bx = x + (dir === 'left' ? -7 : 7), by = y - 22 + (moving ? Math.round(Math.sin(t * 9)) : 0);
    P('#1a1420', bx - 1, by + 4, 2, 10); P('#8a5a32', bx - 1, by + 5, 1, 8);
    P('#1a1420', bx - 4, by - 4, 9, 9); P('#e83a3a', bx - 3, by - 3, 7, 7); P('#ff8a6a', bx - 2, by - 2, 2, 4); P('#e8c45a', bx - 3, by - 4, 7, 1); P('#e8c45a', bx - 3, by + 4, 7, 1);
    g.fillStyle = 'rgba(255,120,90,.22)'; g.fillRect(bx - 7, by - 7, 15, 15);
  } else if (tool === 'cup') {
    const bx = x + (dir === 'left' ? -7 : 5); P('#1a1420', bx - 1, y - 13, 5, 6); P('#f7f3ea', bx, y - 12, 3, 4); P('#c8352e', bx, y - 10, 3, 1);
    if (Math.sin(t * 3 + x) > 0) { g.fillStyle = 'rgba(240,240,250,.5)'; g.fillRect(bx + 1, y - 16, 1, 2); }
  } else if (tool === 'bag') {
    const bx = x + (dir === 'left' ? -8 : 4); P('#1a1420', bx - 1, y - 12, 7, 8); P('#c8352e', bx, y - 11, 5, 6); P('#f7f3ea', bx + 1, y - 9, 3, 1); P('#1a1420', bx + 1, y - 14, 3, 2);
  } else if (tool === 'cotton') {
    const bx = x + (dir === 'left' ? -6 : 6); P('#8a5a32', bx, y - 16, 1, 8); P('#1a1420', bx - 3, y - 22, 7, 7); P('#ffb0d0', bx - 2, y - 21, 5, 5); P('#ffe0ec', bx - 1, y - 21, 2, 2);
  } else if (tool === 'taper') {     // cây đèn mồi thắp nến
    const bx = x + (dir === 'left' ? -5 : 5);
    P('#1a1420', bx - 1, y - 24, 3, 16); P('#d7b14a', bx, y - 23, 1, 15); flame(g, bx + 1, y - 24, t);
  }
}
function randomLook(rng, kind) {
  const pick = a => a[(rng() * a.length) | 0];
  const female = rng() < .55;
  let k = kind || (female && rng() < .3 ? 'aodai' : 'normal');
  return { kind: k, skin: pick(SKINS), hair: k === 'old' ? '#a0a0a8' : pick(HAIRS.slice(0, 4)), hairStyle: k === 'old' ? (female ? 2 : rng() < .5 ? 3 : 9) : female ? pick([1, 1, 2, 5, 6, 7, 8]) : pick([0, 0, 3, 3, 4, 7, 9]), top: pick(TOPS), bottom: pick(BOTTOMS),
    bag: (k === 'normal' || k === 'kid') && rng() < .3, outfit: k === 'old' && rng() < .6 ? 10 : female ? pick([0, 1, 2, 3, 4, 5, 7, 8, 9]) : pick([0, 1, 2, 3, 4, 5, 6, 7, 9]), glasses: k !== 'kid' && rng() < .18 ? 1 + ((rng() * 3) | 0) : 0,
    eyes: (rng() * 5) | 0, eyeC: pick(EYE_COLORS.slice(0, 4)), mouth: (rng() * 5) | 0, mark: rng() < .3 ? 1 + ((rng() * 3) | 0) : 0, beard: !female && k !== 'kid' && rng() < .2 ? 1 + ((rng() * 3) | 0) : 0,
    pants: female && rng() < .35 ? 3 + ((rng() * 2) | 0) : rng() < .3 ? 1 : 0, shoe: (rng() * 4) | 0, shoeC: pick(SHOE_COLORS), cap: rng() < .35 ? 1 + ((rng() * 6) | 0) : 0, capC: pick(ACC_COLORS), scarf: rng() < .3, scarfC: pick(ACC_COLORS) };
}
function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* =====================================================================
   CHỢ GIÁNG SINH & TRANG TRÍ MÙA VỌNG
   S.xm (do main.js cập nhật): on (đang mùa), lightsOn (đèn tối), treeLit, crecheLights,
   lambs, orn (đồ trang trí người chơi treo), playOn, carolOn, open (giờ chợ mở)
   ===================================================================== */
const XM_BULBS = ['#ff5a5a', '#ffd84a', '#5be08a', '#58a6ff', '#ff9a3c', '#f7f3ea'];
function bulb(g, x, y, i, t, on) {
  const c = XM_BULBS[i % XM_BULBS.length], tw = on && Math.sin(t * 3 + i * 1.7) > -.4;
  rect(g, on ? (tw ? c : shade(c, -.35)) : shade(c, -.45), x, y, 1, 1);
  if (on && tw) { g.fillStyle = 'rgba(255,240,200,.28)'; g.fillRect(x - 1, y - 1, 3, 3); }
}
/* Dây đèn treo võng giữa hai điểm (vẽ trên đầu nhân vật) */
function drawGarland(g, a, b, t, on, seed = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), n = Math.max(2, Math.round(len / 2)), sag = Math.min(26, len * .12);
  g.fillStyle = 'rgba(26,20,32,.85)';
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = a[0] + dx * u, y = a[1] + dy * u + Math.sin(Math.PI * u) * sag;
    g.fillRect(x | 0, y | 0, 1, 1);
    if (i % 4 === 2) bulb(g, x | 0, (y | 0) + 1, seed + k++, t, on);
  }
}
/* Ngôi sao 5 cánh (pixel), mặt nạ tính sẵn theo bán kính */
const _starM = new Map();
function starMask(r) {
  let m = _starM.get(r); if (m) return m; m = [];
  const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .48 : r + .4; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
    let inside = false; for (let i = 0, j = 9; i < 10; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; }
    if (inside) m.push([x, y]);
  }
  _starM.set(r, m); return m;
}
function starPx(g, cx, cy, r, c, c2) { for (const [x, y] of starMask(r)) rect(g, (c2 && x <= 0 && y < 0) ? c2 : c, cx + x, cy + y); }
/* =====================================================================
   BIỂU TƯỢNG MÓN HÀNG (pixel 12×12, mỗi chữ cái là một màu, '.' trong suốt)
   Dùng cho bảng hiệu, hàng bày trên quầy của từng gian hàng.
   ===================================================================== */
const ICON_PAL = { k: '#1a1420', w: '#f7f3ea', W: '#ffffff', g: '#c8c0b4', r: '#e83a3a', R: '#a8262c', p: '#ff9ac0', o: '#ff9a3c', O: '#c8652a',
  y: '#ffd84a', Y: '#c8a020', b: '#58a6ff', B: '#2f5aa8', c: '#9fd2ee', G: '#3f9a4a', l: '#7be08a', n: '#8a5a32', N: '#5a3020',
  t: '#c08a58', T: '#e8b878', v: '#b06ad8', V: '#6e3a98', s: '#8a8e98', S: '#4a4e58', e: '#e8d8b0', f: '#f0d6b4', d: '#3a2418', h: '#fff2b0' };
const ITEM_ICONS = {
  fishgame: ['............', '............', '.......kk...', '.kk...kbbk..', '.kbk.kbbbbk.', '.kbbkbbcbWbk', '..kbbbbbbbbk', '.kbbkbbbbbk.', '.kbk.kBBBk..', '.kk...kkk...', '............', '............'],
  chestnut: ['...kkk.kkk..', '..kNnNkNnNk.', '..kNNNkNNNk.', '.kkkkkkkkkkk', '.kwwwwwwwwk.', '.kwrwwrwwrk.', '..kwwwwwwk..', '..kwrwwrwk..', '...kwwwwk...', '...kwwwwk...', '....kwwk....', '.....kk.....'],
  potato: ['............', '............', '....kkkk....', '..kkVvvVkk..', '.kVvvVvvvVk.', 'kVvoovvVvvVk', 'kVvvoovvvvVk', 'kVvvvVvvvVVk', '.kVvvvvvVVk.', '..kkVVVVkk..', '....kkkk....', '............'],
  corn: ['.......kk...', '......kGlk..', '.....kyykGk.', '....kyYyyk..', '...kyyYyyk..', '...kyYyyyk..', '..kyyyYyk...', '..kyYyyyk...', '.kyyyYyk....', '.kkyyyk.....', '.knkkk......', 'knk.........'],
  sausage: ['.....kk.....', '....kRrk....', '...krrrrk...', '...kOrrrk...', '...krrOrk...', '...kOrrrk...', '...krrOrk...', '...kOrrrk...', '...krrrRk...', '....kRRk....', '.....kn.....', '.....kn.....'],
  banhtrang: ['............', '....kkkk....', '..kkTTTTkk..', '.kTTyyTTTTk.', '.kTyyrTlTTk.', 'kTTyyTTlTTTk', 'kTlTTTTyyTTk', '.kTTrTTyyTk.', '.kTTTlTTTTk.', '..kkTTTTkk..', '....kkkk....', '............'],
  bao: ['............', '............', '.....kk.....', '....kWwk....', '...kwwgwk...', '..kwwWwgwk..', '.kwwwwwwwwk.', '.kwWwwwwwgk.', '.kgwwwwwwgk.', '..kggggggk..', '...kkkkkk...', '............'],
  xoi: ['............', '....kkkk....', '..kkyyyykk..', '.kyyonyyyyk.', '.kyyOnnyyyk.', 'kGkyyyyyykGk', 'kGGkkkkkkGGk', '.kGGGGGGGGk.', '..kGlGGlGk..', '...kkkkkk...', '............', '............'],
  soup: ['...g...g....', '....g...g...', '...g...g....', '............', 'kkkkkkkkkkkk', 'kweoeeoeeewk', '.kwwwwwwwwk.', '.kbbbbbbbbk.', '..kbBbbBbk..', '...kkkkkk...', '....kbbk....', '....kkkk....'],
  fishball: ['.....k......', '....kOk.....', '...kooOk....', '...kOook....', '....kOk.....', '...kooOk....', '...kOook....', '....kOk.....', '...kooOk....', '...kOook....', '....knk.....', '....knk.....'],
  garlicbread: ['............', '..........kk', '........kkTk', '......kkTlk.', '....kkTtTk..', '..kkTlTtk...', '.kTtTtlk....', 'kTTtlTk.....', 'kTtTTk......', 'kTTkk.......', '.kk.........', '............'],
  crepe: ['............', '...kkkkkk...', '..kNNrNNNk..', '..kNrrNWNk..', '..kTTTTTTk..', '..kTtTTtTk..', '...kTTTTk...', '...kTtTTk...', '....kTTk....', '....kTtk....', '.....kk.....', '............'],
  cane: ['...kkkkk....', '..kwrrwrk...', '.kwrkkkrwk..', '.krk...kwk..', '..k....krk..', '.......kwk..', '.......krk..', '.......kwk..', '.......krk..', '.......kwk..', '.......krk..', '........k...'],
  cotton: ['...kkkkk....', '..kpppWpk...', '.kppWppppk..', '.kpppppvpk..', '.kpvpppppk..', '..kppppppk..', '...kkpppk...', '.....kkk....', '.....kn.....', '.....kn.....', '.....kn.....', '.....kk.....'],
  popcorn: ['..kwkwykwk..', '.kwywwwywwk.', '.kwwwywwwwk.', 'kkkkkkkkkkkk', '.krwrwrwrwk.', '.krwrwrwrwk.', '..krwrwrwk..', '..krwrwrwk..', '..krwrwrwk..', '...kkkkkk...', '............', '............'],
  buche: ['............', '.......kk...', '......krGk..', '.kkkkkkkkkk.', 'kwwWwwwwwwwk', 'kNNnNNNNkTTk', 'kNnNNNnNkTNk', 'kNNNNnNNkTTk', '.kkkkkkkkkk.', 'kggggggggggk', '.kkkkkkkkkk.', '............'],
  gingerman: ['....kkkk....', '...kttttk...', '...kNttNk...', '...ktwwtk...', '.kkkttttkkk.', 'kttttrtttttk', '.kkkttttkkk.', '...ktrttk...', '..kttkkttk..', '..kttk.kttk.', '..kwwk.kwwk.', '...kk...kk..'],
  che: ['...kkkkkk...', '..kwWwwwwk..', '..krrrrrrk..', '..kllllllk..', '..kGGGGGGk..', '..kyyyyyyk..', '..kNNNNNNk..', '...kkkkkk...', '....kggk....', '...kkkkkk...', '............', '............'],
  fruit: ['............', '...kk.kk....', '..krrkGlk...', '.kroykyyk...', 'kkkkkkkkkkk.', 'kwrwwywwlwk.', '.kwwwwwwwk..', '.kcwwwwwck..', '..kwwwwwk...', '...kkkkk....', '............', '............'],
  icecream: ['....kkkk....', '...kpWppk...', '...kppppk...', '..kwwkkwwk..', '.kwWwwwwwwk.', '.kwwwwwwgwk.', '..kkTTTTkk..', '...kTtTtk...', '...ktTtTk...', '....kTtk....', '....ktTk....', '.....kk.....'],
  cocoa: ['..g..g......', '...g..g.....', '..g..g......', '.kkkkkkk....', '.kwWwwwkkk..', '.kNNNNNk.k..', '.krwrwrk.k..', '.kwrwrwkkk..', '.krwrwrk....', '..kkkkk.....', '............', '............'],
  ginger: ['..g...g.....', '...g...g....', '............', 'kkkkkkkkk...', 'kyyyyyyykkk.', 'kYyyyyyyk.k.', '.kyyyyyk.kk.', '.kYyyyykk...', '..kkkkk.....', 'kkkkkkkkk...', '.kggggggk...', '............'],
  milktea: ['.......kk...', '.......kpk..', '...kkkkkpkk.', '..kwwwwkpwk.', '..kkkkkkkkk.', '..ktTtTtTk..', '..kTtTtTtk..', '..ktTtTtTk..', '...kTtTtk...', '...kNkNkk...', '...kNNNNk...', '....kkkk....'],
  peachtea: ['.......kk...', '.......klk..', '...kkkkklkk.', '..kwwwwklwk.', '..kkkkkkkkk.', '..koooooook.', '..kopppoook.', '..kooppoook.', '...koooook..', '...kGoGook..', '....kkkkk...', '............'],
  sugarcane: ['........kk..', '.......kGlk.', '......kGlk..', '..kkkkGlkk..', '..kwwGlwwk..', '..kllllllk..', '..klWllllk..', '..kllllllk..', '...kllllk...', '...kllllk...', '....kkkk....', '............'],
  orn: ['.....kk.....', '....kYYk....', '....kkkk....', '...krrrrk...', '..krWrrrrk..', '.krWrrrrrrk.', '.krrrrrrrRk.', '.kyyyyyyyyk.', '.krrrrrrrRk.', '..krrrrrRk..', '...kRRRRk...', '....kkkk....'],
  star: ['.....kk.....', '....kyyk....', '....kyyk....', 'kkkkyWyykkkk', '.kyyyWyyyyk.', '..kyyyyyyk..', '...kyyyyk...', '..kyyyyyyk..', '..kyyk.kyyk.', '.kyk....kyk.', '.kk......kk.', '............'],
  paperlantern: ['.....kk.....', '....kYYk....', '...kkkkkk...', '..krrrrrrk..', '.krrRrrRrrk.', '.kroRrrRork.', '.krrRrrRrrk.', '..krrrrrrk..', '...kkkkkk...', '....kYYk....', '....kYYk....', '.....YY.....'],
  balloon: ['...kkkk.....', '..krrrrk....', '.krWrrrrk...', '.krWrrrrk...', '.krrrrrrk...', '.krrrrrRk...', '..krrrRk....', '...krrk.....', '....kk......', '.....s......', '....s.......', '.....s......'],
  hat: ['..........kk', '........kkWk', '......kkrkk.', '....kkrrrk..', '...krrrrRk..', '..krrrrrrRk.', '..krWrrrrRk.', '.kkkkkkkkkkk', '.kwwWwwwwwwk', '.kwwwwwwwwgk', '..kkkkkkkkk.', '............'],
  jbell: ['..kk....kk..', '.krrk..krrk.', '..krrkkrrk..', '...krrrrk...', '....kYYk....', '...kyyyyk...', '..kyWyyyyk..', '..kyyyyyYk..', '..kYkkkkYk..', '..kyyyyyYk..', '...kYYYYk...', '....kkkk....'],
  globe: ['...kkkkkk...', '..kccWcccck.', '.kcWcwccwcck', '.kccccGcccck', '.kcwccGGcwck', '.kcccGGGccck', '..kcccnccck.', '..kkkkkkkk..', '.kNnnnnnnnNk', '.kNNNNNNNNNk', '..kkkkkkkk..', '............'],
  musicbox: ['........k...', '.......kk...', '..k....k....', '..kk..kk....', '.kk..kk.....', 'kkkkkkkkkkk.', 'knnnnnnnnnk.', 'kNNNNyNNNNk.', 'knnnnYnnnnk.', 'knnnnnnnnnk.', 'kkkkkkkkkkk.', '............'],
  card: ['............', '............', 'kkkkkkkkkkkk', 'kwkwwwwwwkwk', 'kwwkwwwwkwwk', 'kwwwkrrkwwwk', 'kwwwrrrrwwwk', 'kwwwwrrwwwwk', 'kgwwwwwwwwgk', 'kkkkkkkkkkkk', '............', '............'],
  scarf: ['..kkkkkkkk..', '.krrrrrrrrk.', 'krwrrwrrwrrk', 'krrrrrrrrrrk', '.kkrrkkkrrk.', '..krrk.krrk.', '..krwk.krwk.', '..krrk.krrk.', '..krwk.krwk.', '..krrk.krrk.', '..kwwk.kwwk.', '..kwkwkwkwk.'],
  teddy: ['.kk....kk...', 'kttk..kttk..', 'ktTkkkkTtk..', '.kttttttk...', '.ktNttNtk...', '.kttTTttk...', '..ktNNtk....', '.kkttttkk...', 'kttkrrkttk..', 'kttttttttk..', '.kttkkttk...', '.kkk..kkk...'],
  train: ['............', '..kk........', '..kSk.kkkk..', '.kkkkkkrrrk.', '.krrrrkrwrk.', '.krrrrkrrrk.', 'kkkkkkkkkkkk', 'kbbbbbbbbbbk', 'kkkkkkkkkkkk', '.kSk.kSk.kSk', '.kkk.kkk.kkk', '............'],
  candle2: ['.....k......', '....kyk.....', '....kok.....', '.....k......', '..kkkkkkk...', '.kwwwwwwwk..', '.krrrrrrrk..', '.krGrrGrrk..', '.krrrrrrrk..', '.kRRRRRRRk..', '..kkkkkkk...', '............'],
  poinsettia: ['...kk.kk....', '..krrkrrk...', '.krrrkrrrk..', 'krrrryrrrrk.', '.krrryrrrk..', '..krrkrrkk..', '.kGGkkkGGk..', '..kkkkkkk...', '...knnnk....', '...knNnk....', '....kkk.....', '............'],
  gift: ['...kk..kk...', '..krrkkrrk..', '...krkkrk...', '.kkkkkkkkkk.', '.kbbbrrbbbk.', '.kkkkkkkkkk.', '.kbbbrrbbbk.', '.kbWbrrbbbk.', '.kbbbrrbbBk.', '.kbbbrrbbBk.', '.kkkkkkkkkk.', '............'],
  lamb: ['............', '............', '..kkkkkk....', '.kwwwwwwkk..', 'kwWwwwwwkSk.', 'kwwwwwwwkSSk', 'kwwwwwwwwkk.', '.kwwwwwwwk..', '..kSk..kSk..', '..kSk..kSk..', '..kk...kk...', '............'],
  rosary: ['...kkkkk....', '..kn...nk...', '.kn.....nk..', '.kn.....nk..', '.kn.....nk..', '..kn...nk...', '...knnnk....', '.....n......', '....kYk.....', '...kYYYk....', '....kYk.....', '....kYk.....'],
  photo: ['............', '..kkk.......', 'kkkkkkkkkkk.', 'kSSSSSSSyyk.', 'kSskkkkSSSk.', 'kSkcWcckSSk.', 'kSkcccckSSk.', 'kSskkkkSSSk.', 'kSSSSSSSSSk.', 'kkkkkkkkkkk.', '............', '............'],
  ring: ['............', '.....kk.....', '....klGk....', '....kGGk....', '....kGGk....', '..kkkGGkkk..', '.krrkGGkrrk.', 'kr..kGGk..rk', '.krrkGGkrrk.', '..kkkGGkkk..', '...kGGGGk...', '...kkkkkk...'],
  info: ['....kkkk....', '...kbbbbk...', '..kbbWWbbk..', '..kbbbbbbk..', '..kbWWWbbk..', '..kbbWWbbk..', '..kbbWWbbk..', '..kbbWWbbk..', '..kbWWWWbk..', '...kbbbbk...', '....kkkk....', '............'],
  banhcanh: ['....g..g....', '...g..g.....', '....g..g..kk', '.........kk.', 'kkkkkkkkkkkk', 'kwewOwewlwek', '.kwwwwwwwwk.', '.kRrrrrrrRk.', '..kRrwwrRk..', '...kkkkkk...', '....kRRk....', '....kkkk....'],
  waffle: ['............', '.kkkkkkkkkk.', '.kTtTtTtTtk.', '.ktTtTtTtTk.', '.kTtTtyytTk.', '.ktTtyyhtTk.', '.kTtTtyyTtk.', '.ktTtTtTtTk.', '.kTtTtTtTtk.', '.kkkkkkkkkk.', 'kggggggggggk', '.kkkkkkkkkk.'],
  flan: ['............', '....kkkk....', '...kNNNNk...', '..kNnnnnNk..', '..kyyyyyyk..', '.kyyhyyyyyk.', '.kyyyyyyyYk.', '.kYyyyyyyYk.', 'kggggggggggk', '.kkkkkkkkkk.', '............', '............'],
  soy: ['..g..g......', '...g..g.....', '...kkkkkk...', '..kwWwwwwk..', '..kwwwwwwk..', '..kwWwwwgk..', '..kwwlwwgk..', '..kwlllwgk..', '..kwwlwwgk..', '...kkkkkk...', '............', '............'],
  orange: ['.......kkk..', '......kooOk.', '..kkkkkoyok.', '..kcccckook.', '..kooooook..', '..koyoooOk..', '..kooooyOk..', '..koooooOk..', '...kooooOk..', '...kkkkkk...', '............', '............'],
  mitten: ['...kkkk.....', '..krrrrk....', '..krrrrk.kk.', '..krrrrkkrrk', '..krwrrrrrk.', '..krrrrrrk..', '..krrrwrrk..', '..krrrrrrk..', '..kwwwwwwk..', '..kwgwgwgk..', '...kkkkkk...', '............'],
  doorwreath: ['....kkkk....', '..kkGlGGkk..', '.kGlGrGGlGk.', '.kGGk..kGGk.', 'kGlk....kGGk', 'kGGk....krGk', 'kGrk....kGlk', '.kGGk..kGGk.', '.kGlGkkGrGk.', '..kkGrrGkk..', '....krRk....', '...krk.krk..'],
  crecheset: ['.....kk.....', '....kyyk....', '...kknnkk...', '..kNNNNNNk..', '.kNnnnnnnNk.', 'kNNNNNNNNNNk', '.kn.kkk..nk.', '.kn.kbk..nk.', '.kn.kwk.ktk.', '.knkyyyk.nk.', '.kkkkkkkkkk.', '............'],
  kidsbible: ['............', '..kkkkkkkk..', '.kRrrrrrrrk.', '.kRrrryrrrk.', '.kRrryyyrrk.', '.kRrrryrrrk.', '.kRrrryrrrk.', '.kRrrrrrrrk.', '.kRrrrrrrrk.', '.kwwwwwwwwk.', '..kkkkkkkk..', '............'],
  holycard: ['.kkkkkkkkkk.', '.kYYYYYYYYk.', '.kYcccccyYk.', '.kYccffccYk.', '.kYcbffbcYk.', '.kYbbwfbbYk.', '.kYbbwwbbYk.', '.kYbbbbbbYk.', '.kYbbbbbbYk.', '.kYYYYYYYYk.', '.kkkkkkkkkk.', '............'],
  pretzel: ['............', '..kkk..kkk..', '.kTtTkkTtTk.', 'kTkwkTTkwkTk', 'kTk..kk..kTk', 'ktk.kTTk.ktk', '.ktkTkkTktk.', '..kTTkkTTk..', '.kTtk..ktTk.', '.kTwk..kwTk.', '..kk....kk..', '............'],
  lebkuchen: ['....k..k....', '....kRRk....', '.kkk.kk.kkk.', 'kttttkkttttk', 'ktwwttttwwtk', 'ktwrwttwpwtk', 'kttwwwwwwttk', '.kttytyttyk.', '..kttttttk..', '...kttwtk...', '....kttk....', '.....kk.....'],
  almonds: ['..kkkkkkkk..', '.kNtNtnNtNk.', '.kkkkkkkkkk.', '..kwrwrwrk..', '..krwrwrwk..', '...kwrwrk...', '...krwrwk...', '....kwrk....', '....krwk....', '.....kk.....', '............', '............'],
  stollen: ['............', '............', '...kkkkkk...', '..kwWwwWwk..', '.kwwwWwwwwk.', 'kwWwwwwWwwwk', 'kTtTrTtlTtTk', 'ktTrTtTtTrtk', '.kkkkkkkkkk.', 'kggggggggggk', '.kkkkkkkkkk.', '............'],
  raclette: ['............', '..kkkkkkkk..', '.kyhyyyyyyk.', 'kyyyyyyyyyyk', 'kYyyoyyyoyYk', 'kYyyyyyyyyYk', '.kkykkkykkk.', '...ky..ky...', '..kTTkkTTk..', '.kTtTTTTtTk.', 'kggggggggggk', '.kkkkkkkkkk.'],
  flammkuchen: ['............', '.kkkkkkkkkk.', 'kTwwTwwwTwTk', 'kwwrwwlwwwwk', 'kTwwwrwwrwTk', 'kwlwwwwlwwwk', 'kTwrwwwwwlTk', '.kkkkkkkkkk.', '.knnnnnnnnk.', '..kkkkkkknk.', '.........kk.', '............'],
  reibekuchen: ['............', '...kkkkk....', '..kTOTtTk...', '.kTtTTOTTk..', '.kOTTtTTOkkk', '.kTTOTTtkTTk', '..kTTtTkOTTk', '...kkkkTTtTk', '..kkk..kTOk.', '.kwwwk..kk..', '.kwhwk......', '..kkk.......'],
  langos: ['............', '...kkkkkk...', '..kTTOTTTk..', '.kTwwwwwwTk.', 'kTwwyyywwwTk', 'kOwyyyyywwOk', 'kTwwyyyywwTk', 'kTwwwyywwwTk', '.kTwwwwwwTk.', '..kTTOTTTk..', '...kkkkkk...', '............'],
  mushroom: ['............', '..kkkk.kkk..', '.kNnnNkknNk.', 'kNnwnnNNnnNk', 'kkkkkkkkkkkk', '..kek..kek..', 'kkkkkkkkkkkk', 'kSssssssssSk', '.kSSSSSSSSk.', '..kkkkkkkk.k', '..........kn', '...........k'],
  spaetzle: ['............', '...kOkOOk...', '..kyhyyOhyk.', '.kyyhyyhyyyk', 'kkkkkkkkkkkk', 'kwbwwbwwbwwk', '.kwwwwwwwwk.', '.kbwwbwwbwk.', '..kwwwwwwk..', '...kkkkkk...', '............', '............'],
  trdelnik: ['.....kk.....', '....kTtk....', '...kTttTk...', '...ktTTtk...', '...kTwtTk...', '..kTtTTwTk..', '..ktTttTtk..', '..kTtwTtTk..', '.kTttTTwtTk.', '.ktTTttTTtk.', '.kkkkkkkkkk.', '............'],
  chocofruit: ['.....kGk....', '....kdddk...', '....kdNdk...', '....krrrk...', '.....kGk....', '....kdddk...', '....kdNdk...', '....krwrk...', '.....krk....', '.....kn.....', '.....kn.....', '.....kk.....'],
  marzipan: ['............', '..kk...kk...', '.kpvk.kpvk..', '..kpkkkpk...', '.kpppppppk..', 'kppkpppkppk.', 'kpppppppppk.', 'kpppkrrkpppk', 'kppppkkppppk', '.kpppppppppk', '..kpk..kpk..', '...k....k...'],
  poffertjes: ['............', '....kk.kk...', '...kTykTyk..', '..kkTwkkTwk.', '.kTykkTykk..', '.kTwkkTwkTk.', '..kkTykkTwk.', '...kTwk.kk..', '....kk......', 'kggggggggggk', '.kkkkkkkkkk.', '............'],
  churros: ['..k..k..k...', '.kTkkTkkTk..', '.kTkkTkkTk..', '.ktkktkktk..', '.kTkkTkkTk..', '.ktkktkktk..', 'kkkkkkkkkkk.', 'kwrwrwrwrwk.', '.krwrwrwrk..', '.kwrwrwrwk..', '..kkkkkkk...', '............'],
  macaron: ['............', '...kkkkkk...', '..kppppppk..', '..kwwwwwwk..', '..kppppppk..', '...kkkkkk...', '..kllllllk..', '..kwwwwwwk..', '..kllllllk..', '...kkkkkk...', '..kvvvvvvk..', '...kkkkkk...'],
  berliner: ['............', '...kkkkkk...', '..kTTwTTTk..', '.kTwTTTwTTk.', 'kTTTTrTTTwTk', 'kTwTrrrTTTtk', 'kTTTTrTTwTtk', 'kTwTTTTTTttk', '.ktTTwTTttk.', '..kttttttk..', '...kkkkkk...', '............'],
  strudel: ['............', '..kkkkkkkk..', '.kTwTwTwTkk.', 'kTwTwTwTkTTk', 'kTTTTTTTkyTk', 'kTTTTTTTkTyk', 'ktTTtTTtkTTk', '.kkkkkkkkkk.', 'kggggggggggk', '.kkkkkkkkkk.', '............', '............'],
  cookies: ['............', '...kkk......', '..kTwTk.kkk.', '..kwTwkkTyTk', '..kTwTkkyTyk', '.kkkkk.kTyTk', 'kTrTrTk.kkk.', 'kTTTTTk.....', 'kTrTrTk.....', '.kkkkk......', 'kggggggggggk', '.kkkkkkkkkk.'],
  punch: ['..g..g......', '...g..g.....', '.kkkkkkk....', '.kcrrrrkkk..', '.krrorrk.k..', '.krooork.k..', '.krrorrkkk..', '.krrrrrk....', '.kcrrrrk....', '..kkkkk.....', '............', '............'],
  applecider: ['......kk....', '..g...kn....', '...g..kn....', '.kkkkkknk...', '.kTTTTTkkk..', '.kOOOOOk.k..', '.kOOrOOk.k..', '.kOrrrOkkk..', '.kOOOOOk....', '..kkkkk.....', 'kgggggggk...', '.kkkkkkk....'],
  whitechoc: ['....kkk.....', '...kWwWk....', '..kwWwwwk...', '.kkkkkkkkk..', '.kwwwwwwkkk.', '.kwrwrwwk.k.', '.kwrrrwwk.k.', '.kwwrwwwkkk.', '.kwwwwwwk...', '..kkkkkk....', '............', '............'],
  coffee: ['..g..g......', '...g..g.....', '..kkkkkkk...', '.kSSSSSSSk..', '..kwwwwwk...', '..kwwwwwk...', '..knnnnnk...', '..knNNNnk...', '...kwwwk....', '...kwwwk....', '...kkkkk....', '............'],
  herbtea: ['....kk......', '...kGGk.....', '..kkkkkk....', '.kGGGGGGk.kk', 'kGlGGGGGGkGk', 'kGGGlGGGGGk.', 'kGGGGGGGGk..', 'kGGlGGGGGk..', '.kGGGGGGk...', '..kkkkkk....', 'kggggggggk..', '.kkkkkkkk...'],
  honey: ['........kk..', '.......kNk..', '..kkkkkNkk..', '..kSSSNSSk..', '..kkkkNkkk..', '.kyyyyNyyyk.', '.kyhyyyyyYk.', '.kyyywwyyYk.', '.kyyywwyyYk.', '.kyyyyyyyYk.', '..kkkkkkkk..', '............'],
  jam: ['............', '..kkkkkkkk..', '.krwrwrwrwk.', '.kwrwrwrwrk.', '..kkkkkkkk..', '..kRrrrrRk..', '..krwwwwrk..', '..krwrrwrk..', '..krwwwwrk..', '..kRrrrrRk..', '...kkkkkk...', '............'],
  glassbird: ['............', '........kk..', '...kkk.kyyk.', '..krrrkkyk..', '.krWrrrrk...', 'kkrrrrrrrk..', '.kykrrrrrrk.', '..kyrrrrrRk.', '...krrrRRk..', '....kkkkk...', '....kYk.....', '....kYk.....'],
  strawstar: ['............', '.e....e....e', '..e...e...e.', '...e..e..e..', '....e.e.e...', 'eeeeeereeeee', '....e.e.e...', '...e..e..e..', '..e...e...e.', '.e....e....e', '......r.....', '......r.....'],
  beanie: ['....kkkk....', '...kwWwwk...', '...kwwwgk...', '..kkkkkkkk..', '.kbbbbbbbbk.', '.kbwbbwbbwk.', 'kbbbbbbbbbbk', 'kbbwbbbwbbbk', 'kkkkkkkkkkkk', 'kBwBwBwBwBwk', 'kBBBBBBBBBBk', '.kkkkkkkkkk.'],
  slippers: ['............', '............', '..kkk...kkk.', '.krrrk.krrrk', '.krwrk.krwrk', '.krrrk.krrrk', 'kwwwwkkwwwwk', 'krrrrkkrrrrk', 'krrrrkkrrrrk', 'kRRRRkkRRRRk', '.kkkk..kkkk.', '............'],
  nutcracker: ['....kkk.....', '...kRRRk....', '...kRyRk....', '..kkkkkkk...', '...kfkfk....', '...kwwwk....', '..kkwwwkk...', '.krrryrrrk..', '.kfkryrkfk..', '...kbbbk....', '...kbkbk....', '...kkkkk....'],
  smoker: ['.g.g........', 'g.g.........', '.g.kkkk.....', '..kGGGGk....', '..kkkkkk....', '..kffffk....', '.nkfkfkk....', '.nkwwwwk....', '..kGGGGGk...', '..kGyGGGk...', '..knnnnnk...', '..kkkkkkk...'],
  minipyramid: ['kkkk.kk.kkkk', '.kttkYYkttk.', '.....kk.....', 'kkkkkkkkkkkk', '.kyk.kk.kyk.', '.kok.kk.kok.', 'kkkkkkkkkkkk', '.kGk.kk.kwk.', '.kGk.kk.kwk.', 'kkkkkkkkkkkk', 'knnnnnnnnnnk', 'kkkkkkkkkkkk'],
  candlearch: ['.....y......', '..y..w..y...', '..w..w..w...', '.kkkkkkkkk..', 'kknnnnnnnkk.', 'kn.k...k.nk.', 'kn.kGGGk.nk.', 'kn..knk..nk.', 'kn.kbwbk.nk.', 'kkkkkkkkkkk.', 'knnnnnnnnnk.', 'kkkkkkkkkkk.'],
  cuckoo: ['.....k......', '....kRk.....', '...kRRRk....', '..kRRRRRk...', '.kkkkkkkkk..', '.knnnnnnnk..', '.knkwwwknk..', '.knwwkwwnk..', '.knwwkkwnk..', '.knkwwwknk..', '.kkkkkkkkk..', '...kY.kY....'],
  doll: ['...kkkk.....', '..kOOOOk....', '.kOffffOk...', '.kOfkfkOk...', '.kOffffOk...', '..kkffkk....', '.kprpprpk...', 'kfkppppkfk..', '..kpwwpk....', '.kppppppk...', '..kfk.kfk...', '..kk...kk...'],
  puppet: ['kkkkkkkkkk..', '.s...s...s..', '.s..kkk..s..', '.s.kfffk.s..', '.s.kfkfk.s..', '.s..kkk..s..', '.skkbbbkks..', '.kf.kbk.fk..', '....kbk.....', '...kRkRk....', '...kk.kk....', '............'],
  rockhorse: ['..kkk.......', '.ktkTk......', '.kttttk.....', '..kkttkkkk..', '....kttttnk.', '....kttttk.n', '....ktkktk..', '....kk..kk..', '.k.krk..krk.', '..kRRRRRRk.k', '...kkkkkkk..', '............'],
  spintop: ['.....kk.....', '.....kn.....', '...kkkkkk...', '..krrrrrrk..', '.kyyyyyyyyk.', 'krrrrrrrrrrk', '.kyyyyyyyyk.', '..krrrrrrk..', '...kyyyyk...', '....krrk....', '.....kk.....', '............'],
  stocking: ['............', '..kkkkkk....', '..kwwwwwk...', '..kwWwwwk...', '..kkkkkkk...', '..krrrrk....', '..krwrrk....', '..krrrrk....', '..krrrrrkk..', '..krrrrrrrk.', '...krrrrwwk.', '....kkkkkk..'],
  angel: ['....kkk.....', '...kyyyk....', '...kfffk....', 'kk.kfkfk.kk.', 'kwk.kfk.kwk.', 'kwwkwwwkwwk.', '.kwwwwwwwk..', '..kwwywwk...', '..kwwwwwk...', '.kwwwwwwwk..', '.kYYYYYYYk..', '..kkkkkkk...'],
  adventcal: ['.....kk.....', '....kRRk....', '...kRRRRk...', '..kRRRRRRk..', '.kkkkkkkkkk.', '.kGGGGGGGGk.', '.kGykGwkGyk.', '.kGGGGGGGGk.', '.kGwkGykGwk.', '.kGGGGGGGGk.', '.kGykGwkGyk.', '.kkkkkkkkkk.'],
  adventwreath: ['............', '............', '..y.y..y.y..', '..k.k..k.k..', '..V.V..p.V..', '..V.V..p.V..', '.kVkVkkpkVk.', 'kGlGGrGGlGGk', 'kGGlGGGrGGlk', '.kGGrGGlGGk.', '..kkkkkkkk..', '............'],
  holly: ['............', '..kk....kk..', '.kGlk..klGk.', 'kGGGlkklGGGk', '.kGGGlrlGGk.', 'kGGGkrrrkGGk', '.kkk.krk.kk.', '....kGGk....', '...kGllGk...', '...kGGGGk...', '....kGGk....', '.....kk.....'],
  minitree: ['.....y......', '....kGk.....', '...kGlGk....', '...kGrGk....', '..kGlGGGk...', '..kGGGyGk...', '.kGrGGlGGk..', '.kkkkkkkkk..', '....knk.....', '...kRRRk....', '...kRrRk....', '....kkk.....'],
  beeswax: ['...y....y...', '...o....o...', '...k....k...', '..kyk..kyk..', '..kYk..kYk..', '..kyk..kyk..', '..kYk..kYk..', '..kyk..kyk..', '..kYk..kYk..', '.kkkkkkkkkk.', '.knnnnnnnnk.', '.kkkkkkkkkk.'],
  soap: ['............', '............', '....v.v.....', '...vGvG.....', '..kkkkkkkk..', '.kvvvvvvvvk.', '.kvVvvvvvVk.', '.kkkkkkkkkk.', '.kppppppppk.', '.kpwpppppRk.', '.kkkkkkkkkk.', '............'],
  mug: ['............', '..kkkkkkk...', '.kwwwwwwwk..', '.kwrwrwrwkkk', '.kwwwwwwwk.k', '.kwwGwwwwk.k', '.kwGGGwwwk.k', '.kwwnwwwwkkk', '.kwwwwwwwk..', '..kkkkkkk...', '............', '............'],
  cookiecutter: ['............', '....k.......', '...ksk......', 'kkksSskkk...', '.ksS.Ssk....', '..ks.sk.kk..', '.ksSksSkssk.', '.kk..kksSssk', '.......ks.sk', '......ksS.Sk', '.......kkkk.', '............'],
  bratapfel: ['.....kk.....', '....kNk.....', '...kkNlk....', '..krrrrrk...', '.krWrrrrrk..', '.krrrrrrRk..', '.krryrrrRk..', '.kRrrrrRRk..', '..kRRRRRk...', '.kwwwwwwwwk.', 'kggggggggggk', '.kkkkkkkkkk.'],
  kaiserschmarrn: ['............', '..kk.kkk....', '.kTykTwTk.kk', '.kTTkkTTkkTk', '..kkTwkkkTyk', '.kTyTTk.kkk.', '.kTTwTkkVVk.', '..kkkk.kVvk.', '.......kkk..', 'kggggggggggk', '.kkkkkkkkkk.', '............'],
  oliebollen: ['............', '....kkkk....', '...kTwwTk...', '...ktTTtk...', '.kkkkkkkkkk.', 'kTwwTkkTwwTk', 'ktTTtkktTTtk', '.kkkkkkkkkk.', '.kwrwrwrwrk.', '..kwrwrwrk..', '...kkkkkk...', '............'],
  panettone: ['............', '...kkkkkk...', '..kNnNNnNk..', '.kNnNNNNnNk.', '.kkkkkkkkkk.', '..kTrTyTTk..', '..kTTTTrTk..', '..kTyTTTTk..', '..kTTrTyTk..', '..kYYYYYYk..', '..kkkkkkkk..', '............'],
  nougat: ['............', '............', '.kkkkkkkkkk.', 'kwWwwlwwwwwk', 'kwwnwwwwnwwk', 'kwlwwwnwwlwk', 'kwwwnwwwwwgk', '.kkkkkkkkkk.', '.kwwlwwnwwk.', '.kwnwwwwlwk.', '.kkkkkkkkkk.', '............'],
  fondue: ['.........kk.', '........krrk', '.......ks.k.', '......ks....', '..kkkks.....', '.kddddsdk...', 'kdNdddddNk..', 'kkkkkkkkkk..', '.kSSSSSSk...', '..kSSSSk....', '..kokkok....', '...kk.k.....'],
  eggnog: ['............', '...kkkkkk...', '..kwWwwwwk..', '..kwwnwwwk..', '..kkkkkkkk..', '..keeeeeek..', '..keheeeek..', '..keeeeeek..', '...keeeek...', '....kggk....', '...kkkkkk...', '............'],
  ironlantern: ['.....kk.....', '....kSSk....', '...kSSSSk...', '..kkkkkkkk..', '..kSyyyySk..', '..kSyhhySk..', '..kSyhoySk..', '..kSyyyySk..', '..kkkkkkkk..', '...kSSSSk...', '....kkkk....', '............'],
  snowmanplush: ['...kkkkk....', '...kSSSk....', '..kkkkkkk...', '...kwwwk....', '...kwowk....', '..krrrrrk...', '..kwwwwwk...', '.kwwkwwwwk..', '.kwwwwkwwk..', '.kwwwwwwwk..', '..kkkkkkk...', '............'],
  reindeer: ['.n.n...n.n..', '.nnn...nnn..', '..kn...nk...', '...kkkkk....', '..ktttttk...', '..ktktktk...', '..kttttttk..', '...kttrrk...', '..kttttk....', '.kttttttk...', '.ktk..ktk...', '.kk....kk...'],
  earmuffs: ['............', '...kkkkkk...', '..kSk..kSk..', '.kSk....kSk.', '.kSk....kSk.', 'kppk....kppk', 'kpWpk..kpWpk', 'kpppk..kpppk', 'kpppk..kpppk', '.kpk....kpk.', '..k......k..', '............'],
  pinecone: ['.....kk.....', '....kGGk....', '...kkkkkk...', '..kNnNnNk...', '..kNNnNNk...', '.kNnNnNnNk..', '.kNNnNNnNk..', '..kNnNnNk...', '..kNNnNNk...', '...kNnNk....', '....kNk.....', '.....k......'],
  puzzle: ['............', '.kkkkkkkkkk.', '.kbbbbkGGGk.', '.kbbbkkkGGk.', '.kbbbkGGGGk.', '.kkkkkkkkkk.', '.krrrkyykyk.', '.krrkkyyyyk.', '.krrrkyyyyk.', '.kkkkkkkkkk.', '............', '............'],
  pierogi: ['............', '............', '...kkkkkk...', '..kTwTwTwk..', '.kTTTTTTTTk.', 'kTwwwwwwwwTk', 'kTTTTTTTTTTk', '.kkkkkkkkkk.', '..kOOkkOOk..', 'kggggggggggk', '.kkkkkkkkkk.', '............'],
  candyapple: ['......kk....', '.....kn.....', '.....kn.....', '...kkkkkk...', '..krrrrrrk..', '.krWrrrrrrk.', '.krWrrrrrRk.', '.krrrrrrrRk.', '..kRrrrrRk..', '..kyyyyyyk..', '...kkkkkk...', '............'],
  ginghouse: ['.....kk.....', '....kwwk....', '...kwwwwk...', '..kwwwwwwk..', '.kwrwwwwrwk.', 'kkkkkkkkkkkk', '.kttttttttk.', '.ktyktttkyk.', '.ktttkktttk.', '.ktrtkytrtk.', '.kkkkkkkkkk.', '............'],
  storybook: ['............', '.kkkkk.kkkk.', 'kGGGGGkwwwwk', 'kGyGGGkwkkwk', 'kGyyGGkwwwwk', 'kGGGGGkwkkwk', 'kGGrGGkwwwwk', 'kGGGGGkwkkwk', 'kGGGGGkwwwwk', '.kkkkkkkkkk.', '............', '............'],
};
/* vẽ biểu tượng (cache theo id) */
const _iconC = new Map();
/* những màu chính của biểu tượng (để bày hàng nhỏ trên kệ) */
function iconColors(id) {
  const cnt = {}; for (const r of ITEM_ICONS[id] || []) for (const ch of r) if (ch !== '.' && ch !== 'k') cnt[ch] = (cnt[ch] || 0) + 1;
  const L = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 3).map(ch => ICON_PAL[ch]); return L.length ? L : ['#f7f3ea'];
}
function itemIcon(id) {
  const rows = ITEM_ICONS[id] || ITEM_ICONS.gift;
  let c = _iconC.get(id); if (c) return c;
  c = document.createElement('canvas'); c.width = 12; c.height = 12; const g2 = c.getContext('2d');
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = ICON_PAL[r[x]]; if (col) { g2.fillStyle = col; g2.fillRect(x, y, 1, 1); } } });
  _iconC.set(id, c); return c;
}
/* chữ số 3×5 cho bảng giá ("15K") */
const DIGITS = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111', K: '101110100110101' };
function pixText(g, s, x, y, c) { g.fillStyle = c; for (const ch of String(s)) { const d = DIGITS[ch]; if (d) for (let i = 0; i < 15; i++) if (d[i] === '1') g.fillRect(x + i % 3, y + (i / 3 | 0), 1, 1); x += 4; } }
/* ---- gian hàng kiểu châu Âu: hình vẽ tĩnh (cache) ---- */
const TOPPERS = {
  star: ['...y...', '..yhy..', 'yyyhyyy', '.yyyyy.', '..yyy..', '.yy.yy.', 'y.....y'],
  heart: ['.tt.tt.', 'ttttttt', 'twwtwwt', 'ttrtttt', '.ttttt.', '..ttt..', '...t...'],
  candle: ['...y...', '...o...', '..www..', '..wrw..', '..www..', '..www..', '.GGGGG.'],
  tree: ['...y...', '..GGG..', '..GlG..', '.GGrGG.', '.GlGGG.', 'GGGGrGG', '...n...'],
  bell: ['...Y...', '..yyy..', '.yhyyy.', '.yhyyy.', '.yyyyy.', 'yyyyyyy', '...Y...'],
  angel: ['..yyy..', '...f...', 'ww.w.ww', 'wwwwwww', '.wwwww.', '.wwwww.', '..www..'],
};
function topperSprite(name) {
  const rows = TOPPERS[name] || TOPPERS.star;
  return cachedSprite('topper_' + name, 7, 7, g2 => rows.forEach((r, yy) => { for (let xx = 0; xx < 7; xx++) { const c = ICON_PAL[r[xx]]; if (c) { g2.fillStyle = c; g2.fillRect(xx, yy, 1, 1); } } }));
}
/* vị trí bóng đèn dây cho từng kiểu (toạ độ trong sprite 52×60, chân gian hàng ở dòng 24) */
const HUT_LIGHTS = (() => {
  const a = [], b = [], c = [];
  for (let i = 0; i <= 8; i++) { const f = i / 8; a.push([Math.round(4 + 22 * f) - 2, Math.round(40 - 32 * f) + 1], [Math.round(48 - 22 * f) + 2, Math.round(40 - 32 * f) + 1]); }
  for (let xx = 3; xx < 50; xx += 4) a.push([xx, 42]);
  for (let xx = 2; xx < 52; xx += 4) b.push([xx, 43 + ((xx >> 2) % 2)]);
  for (let xx = 18; xx < 36; xx += 4) b.push([xx, 19]);
  for (let xx = 1; xx < 52; xx += 4) c.push([xx, 42]);
  return [a, b, c];
})();
function paintHut(g2, kind, st, top) {
  const P = pp(g2), sh = XSHOPS[kind], C = R(sh.c), Wd = R(st === 2 ? '#9a6a3c' : '#6e4426'), cols = iconColors(kind), SN = '#f4f8fc', SN2 = '#d6e2ee';
  // vách trong, kệ hàng và cột hai bên (chung cho mọi kiểu)
  P('#2e1c12', 4, 40, 44, 20); for (let i = 5; i < 48; i += 4) P('#26170e', i, 40, 1, 20);
  for (const sy of [47, 54]) {
    P(Wd.h, 5, sy + 3, 42, 1); P(Wd.b, 5, sy + 4, 42, 1); P(Wd.d, 5, sy + 5, 42, 1);
    for (let i = 0; i < 10; i++) { const cc = cols[(i + sy) % cols.length], gx = 6 + i * 4 + (i > 4 ? 2 : 0); if (gx > 44) continue; P(shade(cc, -.35), gx, sy, 3, 3); P(cc, gx, sy, 3, 2); P(shade(cc, .35), gx, sy, 1, 1); }
  }
  for (const cx of [2, 47]) { P(Wd.b, cx, 36, 3, 24); P(Wd.h, cx, 36, 1, 24); P(Wd.d, cx + 2, 36, 1, 24); }
  const garland = yy => {   // dây lá thông, quả thông, nơ đỏ
    for (let xx = 0; xx < 52; xx += 2) { P(xx % 4 ? '#2c5e2e' : '#3b7a3a', xx, yy, 2, 3); P('#4f9a48', xx + (xx % 4 ? 1 : 0), yy, 1, 1); }
    for (let xx = 3; xx < 52; xx += 9) { P('#6e4426', xx, yy + 2, 2, 2); P('#9a6a3c', xx, yy + 2, 1, 1); }
    for (const bx of [8, 26, 44]) { P('#c8262c', bx - 2, yy - 1, 5, 3); P('#ff5a5a', bx - 2, yy - 1, 2, 1); P('#8a1a1e', bx, yy, 1, 1); P('#c8262c', bx - 1, yy + 2, 1, 2); P('#c8262c', bx + 1, yy + 2, 1, 2); }
  };
  if (st === 0) {
    const cx = 26, tp = 8, base = 40, half = 22;
    for (let yy = tp; yy < base; yy++) {
      const hw = Math.round((yy - tp) / (base - tp) * half), xl = cx - hw, xr = cx + hw;
      P((yy - tp) % 4 === 3 ? Wd.d : (yy - tp) % 4 === 0 ? Wd.h : Wd.b, xl, yy, xr - xl + 1, 1);
      P(C.b, xl - 3, yy, 3, 1); P(C.b, xr + 1, yy, 3, 1); P(C.d, xl - 1, yy, 1, 1); P(C.d, xr + 1, yy, 1, 1); P(C.h, xl - 3, yy, 1, 1); P(C.h, xr + 3, yy, 1, 1);
      P(SN, xl - 6, yy, 3, 1); P(SN, xr + 4, yy, 3, 1); P(SN2, xl - 4, yy, 1, 1); P(SN2, xr + 4, yy, 1, 1);
    }
    disc(g2, SN, cx, tp - 1, 4); P('#ffffff', cx - 2, tp - 4, 3, 1);
    // vòng lá thông ôm biểu tượng món
    const wy = 29; disc(g2, '#f3e7cc', cx, wy, 7);
    for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) {
      const d = Math.hypot(dx, dy); if (d < 7 || d > 9.6) continue;
      const a = Math.atan2(dy, dx), k = Math.round(a * 4) % 3;
      P(k === 0 ? '#2c5e2e' : k === 1 ? '#3b7a3a' : '#4f9a48', cx + dx, wy + dy, 1, 1);
    }
    for (const a of [0.5, 1.6, 2.7, 3.8, 4.9, 6.0]) P('#e83a3a', cx + Math.round(Math.cos(a) * 8.3), wy + Math.round(Math.sin(a) * 8.3), 1, 1);
    g2.drawImage(itemIcon(kind), cx - 6, wy - 6);
    P(Wd.d, 2, 39, 48, 2); garland(40);
    for (const ix of [1, 6, 46, 51]) { P('#e4eef8', ix, 43, 1, 2); P('#c8dcf0', ix, 45, 1, 1); }
    g2.drawImage(topperSprite(top), cx - 3, 0);
  } else if (st === 1) {
    const stripe = (xx, yy) => { const on = ((xx + 1) >> 2) % 2 === 0; const base = on ? C : R('#f4efe6'); return yy < 25 ? base.h : yy > 36 ? base.s : base.b; };
    for (let yy = 20; yy < 41; yy++) { const hw = yy < 28 ? 18 + (yy - 20) : 26; for (let xx = 26 - hw; xx < 26 + hw; xx++) P(stripe(xx, yy), xx, yy, 1, 1); }
    for (let xx = 0; xx < 52; xx++) { const m = xx % 4; P(stripe(xx, 41), xx, 41, 1, 1); if (m === 1 || m === 2) P(stripe(xx, 42), xx, 42, 1, 1); if (m === 1 || m === 2) P(shade(stripe(xx, 42), -.25), xx, 43, 1, 1); }
    // tuyết đọng trên mái vải
    for (let xx = 8; xx < 44; xx++) { const h = 2 + ((xx * 7) % 5 === 0 ? 1 : 0) + (xx > 14 && xx < 38 ? 1 : 0); const yy = 20 - (xx < 26 ? 0 : 0); P(SN, xx, yy - h + 1, 1, h); P(SN2, xx, yy + 1, 1, 1); }
    P(SN, 2, 27, 6, 2); P(SN, 44, 27, 6, 2);
    // bảng hiệu gỗ trên nóc
    P(Wd.d, 15, 2, 22, 18); P(Wd.h, 15, 2, 22, 1); P('#f3e7cc', 16, 3, 20, 16); P('#e2d2b0', 16, 18, 20, 1);
    P(Wd.d, 18, 20, 2, 2); P(Wd.d, 32, 20, 2, 2);
    g2.drawImage(itemIcon(kind), 20, 5);
    P(SN, 14, 0, 24, 2); P('#ffffff', 16, 0, 8, 1);
    for (const ix of [3, 12, 40, 49]) { P('#e4eef8', ix, 44, 1, 2); }
  } else {
    // mái ván lợp kiểu núi
    const RC = R(mix(sh.c, '#5a3a24', .45));
    for (let yy = 16; yy < 38; yy++) {
      const hw = Math.round(15 + (yy - 16) * 11 / 22), row = (yy - 16) / 3 | 0, ln = (yy - 16) % 3 === 2;
      P(ln ? RC.d : row % 2 ? RC.b : RC.s, 26 - hw, yy, hw * 2, 1);
      if (!ln) for (let xx = 26 - hw + (row % 2) * 2; xx < 26 + hw; xx += 4) P(RC.d, xx, yy, 1, 1);
    }
    // tuyết dày trên mái
    for (let xx = 9; xx < 44; xx++) { const bump = Math.round(Math.sin(xx * .7) * 1.2 + Math.sin(xx * 1.9) * .8), h = 7 + bump - (xx < 12 || xx > 40 ? 2 : 0); P(SN, xx, 18 - h + 3, 1, h); P(SN2, xx, 20 + bump * 0, 1, 1); }
    for (let xx = 4; xx < 48; xx++) if (xx % 6 < 4) P(SN, xx, 24 + (xx % 5 === 0 ? 1 : 0), 1, 1);
    // biển gỗ trên mặt mái
    P(Wd.d, 17, 21, 18, 15); P('#f3e7cc', 18, 22, 16, 13); P('#e2d2b0', 18, 34, 16, 1);
    g2.drawImage(itemIcon(kind), 20, 22);
    // diềm gỗ chạm hình răng cưa và nhũ băng
    P(Wd.h, 0, 38, 52, 3); P(Wd.s, 0, 40, 52, 1);
    for (let xx = 0; xx < 52; xx += 4) { P('#3a2418', xx + 1, 40, 2, 1); P('#3a2418', xx + 2, 39, 1, 1); P(Wd.h, xx + 1, 41, 2, 1); P(Wd.s, xx + 2, 42, 1, 1); }
    for (const ix of [3, 10, 17, 24, 31, 38, 45, 50]) { const l = 2 + (ix % 3); P('#e4eef8', ix, 43, 1, l); P('#ffffff', ix, 43, 1, 1); }
    g2.drawImage(topperSprite(top), 23, 6);
  }
}
function paintHutFront(g2, kind, st) {
  const P = pp(g2), sh = XSHOPS[kind], W = R(st === 2 ? '#c89058' : '#a8703e'), C = R(sh.c);
  P(W.h, 0, 0, 48, 1); P(W.b, 0, 1, 48, 3); P(W.s, 0, 3, 48, 1);
  for (let i = 0; i < 48; i += 3) { P(i % 6 ? '#2c6230' : '#3b7a3a', i, 4, 3, 2); if (i % 9 === 0) P('#e83a3a', i + 1, 5, 1, 1); }
  if (st === 1) { for (let i = 1; i < 47; i += 4) { const c = ((i >> 2) % 2) ? '#f4efe6' : C.b; P(c, i, 6, 4, 11); P(shade(c, -.18), i + 3, 6, 1, 11); } P('#5a3a20', 1, 16, 46, 1); }
  else {
    const pl = st === 2 ? R('#a8703e') : R('#6e4426');
    P(pl.d, 1, 6, 46, 11); for (let i = 2; i < 46; i += 6) { P(pl.b, i, 7, 5, 9); P(pl.h, i, 7, 1, 9); }
    if (st === 2) for (const hx of [6, 40]) { P('#3a2418', hx, 10, 1, 1); P('#3a2418', hx + 2, 10, 1, 1); P('#3a2418', hx, 11, 3, 1); P('#3a2418', hx + 1, 12, 1, 1); }
    else for (const hx of [5, 39]) { P('#c08a58', hx, 9, 2, 1); P('#c08a58', hx + 3, 9, 2, 1); P('#c08a58', hx, 10, 5, 2); P('#c08a58', hx + 1, 12, 3, 1); P('#c08a58', hx + 2, 13, 1, 1); P('#ffffff', hx + 1, 10, 1, 1); P('#e83a3a', hx + 2, 8, 1, 1); }
    P('#3a2418', 1, 16, 46, 1);
  }
  // bảng giá viết phấn
  P('#5a3a20', 15, 7, 18, 9);
  if (sh.price !== undefined) { P('#2f3a34', 16, 8, 16, 7); const s = String(sh.price), x0 = 24 - Math.floor((s.length * 4 + 3) / 2); pixText(g2, s, x0, 9, '#f7f3ea'); const cx = x0 + s.length * 4; P('#ffd84a', cx, 10, 3, 3); P('#fff3b0', cx, 10, 1, 1); P('#b8862a', cx + 2, 12, 1, 1); }
  else { P('#2f5aa8', 16, 8, 16, 7); P('#ffffff', 23, 9, 2, 1); P('#ffffff', 23, 11, 2, 3); }
  P('#d8c8a8', 17, 15, 3, 1);
}
Object.assign(DRAW, {
  /* Gian hàng chợ Giáng Sinh kiểu châu Âu, ba kiểu xen kẽ (p.style):
     0 nhà gỗ đầu hồi tam giác, mép mái phủ tuyết, vòng lá thông ôm biểu tượng món, tượng nhỏ trên nóc;
     1 mái vải sọc kiểu chợ Nuremberg, viền lượn sóng, bảng hiệu gỗ trên nóc;
     2 nhà gỗ kiểu núi Alps: mái ván lợp phủ tuyết dày, diềm gỗ chạm, nhũ băng.
     Phần sau vẽ trước người bán; đèn dây ánh vàng ấm vẽ động. */
  kioskBack(g, p, t, S) {
    const { x, y } = p, st = p.style || 0;
    blit(g, cachedSprite('hutB' + st + p.kind + (p.top || ''), 52, 60, g2 => paintHut(g2, p.kind, st, p.top)), x - 2, y - 24);
    const ox = x - 2, oy = y - 24, pts = HUT_LIGHTS[st], sd = p.seed || 0, glow = S && S.night > .15;
    for (let j = 0; j < pts.length; j++) {
      const [lx, ly] = pts[j], tw = Math.sin(t * 2.3 + j * 1.31 + sd) > -.55;
      if (glow && tw) { g.fillStyle = 'rgba(255,226,150,.28)'; g.fillRect(ox + lx - 1, oy + ly - 1, 3, 3); }
      g.fillStyle = tw ? '#fff4c2' : '#b89a62'; g.fillRect(ox + lx, oy + ly, 1, 1);
    }
  },
  kioskFront(g, p, t, S) {
    const { x, y } = p, sh = XSHOPS[p.kind], st = p.style || 0;
    // hàng bày trên mặt quầy: món ở hai đầu, chừa giữa cho người bán
    const ic = itemIcon(p.kind);
    g.drawImage(ic, x + 2, y + 23); g.drawImage(ic, x + 34, y + 23);
    blit(g, cachedSprite('hutF' + st + p.kind, 48, 18, g2 => paintHutFront(g2, p.kind, st)), x, y + 34);
    if (sh.smoke) for (let i = 0; i < 4; i++) { const sy = (t * 9 + i * 4.5) % 18; g.fillStyle = 'rgba(244,244,250,' + (.5 - sy / 36) + ')'; g.fillRect(x + 5 + i * 2 + Math.round(Math.sin(t * 2 + i) * 1.5), y + 23 - sy, 2 + (sy > 9 ? 1 : 0), 2); }
  },
  /* Vòng quay ngựa gỗ: mái sọc, cột giữa, ngựa nhấp nhô quay quanh; S.xm.riders là người đang cưỡi */
  carousel(g, p, t, S) {
    const { x, y } = p, cx = x + 48, cy = y + 66, rx = 38, ry = 16, ang = t * .9, N = 6;
    g.fillStyle = 'rgba(20,30,40,.28)'; g.fillRect(x + 6, cy + 10, 84, 8);
    blit(g, cachedSprite('carouselBase', 96, 30, g2 => {
      const P = pp(g2);
      for (let yy = 0; yy < 22; yy++) { const u = (yy - 10) / 11, hw = Math.round(46 * Math.sqrt(Math.max(0, 1 - u * u))); P(yy < 18 ? '#c8a070' : '#8a5a32', 48 - hw, yy + 4, hw * 2, 1); if (yy >= 16) P('#6e4626', 48 - hw, yy + 4, hw * 2, 1); }
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI, xx = 48 + Math.cos(a) * 44, yy = 14 + Math.sin(a) * 9; P(i % 2 ? '#e8c45a' : '#c8352e', xx | 0, yy + 6 | 0, 2, 2); }
    }), x, cy - 18);
    const items = [];
    for (let i = 0; i < N; i++) {
      const a = ang + i / N * Math.PI * 2, hx = cx + Math.cos(a) * rx, hy = cy + Math.sin(a) * ry, bob = Math.round(Math.sin(t * 3 + i * 1.3) * 2);
      items.push({ y: hy, f: () => {
        rect(g, '#d7b14a', hx | 0, y + 20, 1, hy - y - 20 + bob - 8 | 0);
        const fl = Math.sin(a) > 0 ? -1 : 1, c = ['#f7f3ea', '#c8a070', '#5a3a2a', '#f7f3ea', '#3a3450', '#e8c45a'][i];
        const hx0 = Math.round(hx), hy0 = Math.round(hy + bob - 10);
        rect(g, OUTLINE, hx0 - 6, hy0 - 1, 13, 6); rect(g, c, hx0 - 5, hy0, 11, 4); rect(g, shade(c, .3), hx0 - 5, hy0, 11, 1);
        rect(g, OUTLINE, hx0 + 4 * fl - 1, hy0 - 4, 4, 5); rect(g, c, hx0 + 4 * fl, hy0 - 3, 2, 4); rect(g, '#c8352e', hx0 - 1, hy0 - 1, 3, 2);
        rect(g, shade(c, -.3), hx0 - 4, hy0 + 4, 1, 3); rect(g, shade(c, -.3), hx0 + 3, hy0 + 4, 1, 3);
        const r = S.xm && S.xm.riders && S.xm.riders[i];
        if (r) { const spr = getSprite(r.look, Math.cos(a) > 0 ? 'down' : 'up', 0, 'sit'); g.drawImage(spr, hx0 - (spr.width >> 1), hy0 - spr.height + 8); }
      } });
    }
    items.push({ y: cy, f: () => { rect(g, OUTLINE, cx - 3, y + 18, 6, cy - y - 16); rect(g, '#e8c45a', cx - 2, y + 18, 4, cy - y - 18); rect(g, '#fff3b0', cx - 2, y + 18, 1, cy - y - 18); } });
    items.sort((a, b) => a.y - b.y).forEach(o => { if (o.y < cy) o.f(); });
    items.forEach(o => { if (o.y >= cy) o.f(); });
    // mái
    blit(g, cachedSprite('carouselRoof', 100, 28, g2 => {
      const P = pp(g2);
      for (let yy = 0; yy < 18; yy++) { const hw = 6 + yy * 2.5 | 0; for (let xx = -hw; xx < hw; xx++) P(((xx + 60) / 8 | 0) % 2 ? '#f7f3ea' : '#c8352e', 50 + xx, yy + 4, 1, 1); }
      for (let xx = 4; xx < 96; xx += 6) { P('#c8352e', xx, 22, 6, 3); P('#f7f3ea', xx + 3, 22, 3, 3); P('#8a2a24', xx, 25, 6, 1); }
      P('#e8c45a', 48, 0, 4, 5); P('#fff3b0', 49, 0, 1, 4);
    }), x - 2, y);
    for (let i = 0; i < 16; i++) bulb(g, x + 2 + i * 6, y + 26, i, t, true);
  },
  /* Cây thông Giáng Sinh lớn giữa chợ (prop 64×100) */
  xtree(g, p, t, S) {
    const { x, y } = p, on = S.xm && S.xm.on;
    g.fillStyle = 'rgba(20,30,40,.28)'; g.fillRect(x + 6, y + 92, 52, 7);
    blit(g, cachedSprite('xtree' + (on ? 1 : 0), 64, 100, g2 => {
      const P = pp(g2), cx = 32;
      P('#4a2e18', cx - 4, 84, 8, 10); P('#6e4626', cx - 3, 84, 4, 10);
      const tiers = [[4, 30, 2, 16], [22, 52, 6, 22], [40, 70, 9, 27], [58, 88, 12, 31]];
      const greens = ['#1f4a26', '#2c6230', '#3b7a3a', '#56984a'];
      for (const [y0, y1, w0, w1] of tiers) for (let yy = y0; yy <= y1; yy++) {
        const u = (yy - y0) / (y1 - y0), hw = Math.round(w0 + (w1 - w0) * u) + ((yy & 1) && u > .8 ? 1 : 0);
        P(greens[1], cx - hw, yy, hw * 2, 1); P(greens[2], cx - hw, yy, Math.round(hw * .9), 1); P(greens[3], cx - hw, yy, Math.max(1, Math.round(hw * .25)), 1); P(greens[0], cx + hw - 2, yy, 2, 1);
        if (yy === y1) { for (let xx = cx - hw; xx < cx + hw; xx += 3) P(greens[0], xx, yy + 1, 2, 1); P('#f7f3ea', cx - hw, yy - 1, Math.round(hw * .6), 1); }
      }
      const rr = mulberry(31);
      for (let i = 0; i < 70; i++) { const yy = 6 + rr() * 82 | 0, ti = tiers.find(q => yy >= q[0] && yy <= q[1]); if (!ti) continue; const u = (yy - ti[0]) / (ti[1] - ti[0]), hw = ti[2] + (ti[3] - ti[2]) * u; const xx = cx + (rr() * 2 - 1) * hw * .9 | 0; P(rr() < .5 ? greens[0] : greens[3], xx, yy, 2, 1); }
      if (!on) return;
      // dây kim tuyến chéo
      for (const [y0, hw0, dir] of [[18, 8, 1], [36, 14, -1], [54, 20, 1], [72, 26, -1]]) for (let i = -hw0; i <= hw0; i++) P(i % 4 ? '#e8c45a' : '#fff3b0', cx + i, y0 + Math.round(i * .28 * dir) + 2, 1, 1);
      // quả châu cố định
      const balls = [[28, 14, '#ff5a5a'], [36, 22, '#58a6ff'], [24, 32, '#e8c45a'], [40, 38, '#ff5a5a'], [20, 46, '#c78bff'], [32, 44, '#f7f3ea'], [44, 50, '#e8c45a'], [16, 62, '#ff5a5a'], [30, 58, '#58a6ff'], [46, 66, '#ff5a5a'], [22, 76, '#e8c45a'], [38, 80, '#c78bff'], [12, 82, '#58a6ff'], [52, 84, '#e8c45a']];
      for (const [bx, by, c] of balls) { P(shade(c, -.45), bx - 1, by - 1, 4, 4); P(c, bx - 1, by - 1, 3, 3); P(shade(c, .5), bx - 1, by - 1, 1, 1); }
      // hộp quà dưới gốc
      const gifts = [[6, 88, 12, 9, '#c8352e', '#ffd84a'], [17, 91, 10, 7, '#3f9a4a', '#f7f3ea'], [38, 90, 11, 8, '#58a6ff', '#ff5a5a'], [48, 87, 12, 10, '#ffd84a', '#c8352e'], [27, 93, 9, 6, '#c78bff', '#ffd84a']];
      for (const [gx, gy, w, h, c, r] of gifts) { const C = R(c); P(C.s, gx, gy, w, h); P(C.b, gx, gy, w - 1, h - 1); P(C.h, gx, gy, w - 1, 1); P(r, gx + (w >> 1), gy, 1, h); P(r, gx, gy + (h >> 1), w, 1); P(r, gx + (w >> 1) - 2, gy - 2, 2, 2); P(r, gx + (w >> 1) + 1, gy - 2, 2, 2); }
    }), x, y);
    if (!on) return;
    // đèn nháy
    const lit = S.xm.treeLit;
    for (let i = 0; i < 34; i++) { const u = i / 34, yy = y + 10 + u * 76, hw = 4 + u * 26, xx = x + 32 + Math.sin(i * 2.4) * hw * .85; bulb(g, xx | 0, yy | 0, i, t, lit); }
    // đồ trang trí người chơi treo
    const spots = [[26, 26], [38, 30], [18, 54], [44, 58], [28, 68], [36, 52], [14, 74], [50, 76], [24, 40], [42, 44], [32, 34], [20, 66]];
    for (let i = 0; i < Math.min(S.xm.orn || 0, spots.length); i++) { const [sx, sy] = spots[i]; rect(g, OUTLINE, x + sx - 1, y + sy - 1, 5, 5); rect(g, i % 2 ? '#ffd84a' : '#e83a5a', x + sx, y + sy, 3, 3); rect(g, '#ffffff', x + sx, y + sy, 1, 1); if (Math.sin(t * 4 + i) > .6) rect(g, '#ffffff', x + sx + 3, y + sy - 2, 1, 1); }
    // ngôi sao đỉnh
    starPx(g, x + 32, y + 4, 6, OUTLINE); starPx(g, x + 32, y + 4, 5, lit ? '#ffe680' : '#d8b44a', lit ? '#fff8d0' : '#e8c45a');
    if (lit) { const a = .18 + Math.sin(t * 2) * .08; g.fillStyle = 'rgba(255,240,160,' + a + ')'; g.fillRect(x + 24, y - 4, 17, 17); }
  },
  /* Lều lớp làm đèn ngôi sao */
  tent(g, p, t, S) {
    const { x, y, w } = p, on = S.xm && S.xm.on;
    blit(g, cachedSprite('tent' + w, w, 46, g2 => {
      const P = pp(g2);
      P('#6e4626', 1, 12, 2, 34); P('#6e4626', w - 3, 12, 2, 34); P('#8a5a32', 1, 12, 1, 34);
      P('#e8e0d0', 3, 14, w - 6, 18); P('#d0c8b8', 3, 14, w - 6, 2); for (let i = 6; i < w - 6; i += 10) P('#d8d0c0', i, 16, 1, 16);
      for (let i = 0; i < 12; i++) { const ins = Math.max(0, 8 - i); P(i < 2 ? '#ffffff' : '#f4f0e6', ins, i, w - ins * 2, 1); }
      for (let i = 0; i < w; i += 8) { P('#c8352e', i, 2, 4, 10); P('#e05a50', i, 2, 1, 10); }
      for (let i = 0; i < w; i += 8) { P(i % 16 ? '#f4f0e6' : '#c8352e', i, 12, 8, 3); P(i % 16 ? '#f4f0e6' : '#c8352e', i + 2, 15, 4, 1); }
      P('#2f3a34', w / 2 - 14, 18, 28, 9); P('#f7f3ea', w / 2 - 11, 20, 22, 1); P('#ffd84a', w / 2 - 9, 23, 6, 1); P('#f7f3ea', w / 2 + 1, 23, 8, 1);
    }), x, y);
    if (!on) return;
    for (let i = 0; i < 4; i++) { const sx = x + 10 + i * ((w - 20) / 3), sw = Math.round(Math.sin(t * 1.5 + i) * 1); rect(g, '#5a4a3a', sx, y + 15, 1, 5); starPx(g, sx + sw, y + 23, 3, ['#ff5a5a', '#ffd84a', '#58a6ff', '#5be08a'][i], '#ffffff'); }
  },
  /* Đống rơm, ván gỗ: vật liệu dựng hang đá */
  straw(g, p, t, S) {
    const { x, y } = p;
    blit(g, cachedSprite('straw', 32, 22, g2 => {
      const P = pp(g2), H = R('#d8b45a');
      for (const [bx, by, w, h] of [[0, 9, 14, 12], [14, 10, 14, 11], [6, 1, 14, 10]]) { P(H.s, bx, by, w, h); P(H.b, bx, by, w - 1, h - 1); P(H.h, bx, by, w - 1, 1); for (let i = 2; i < w - 1; i += 3) P(shade('#d8b45a', -.15), bx + i, by + 2, 1, h - 4); P('#8a6a30', bx + 3, by, 1, h); P('#8a6a30', bx + w - 4, by, 1, h); }
      P('#8a5a32', 24, 2, 7, 18); P('#a8733f', 24, 2, 1, 18); P('#6e4626', 26, 4, 1, 14); P('#6e4626', 29, 6, 1, 12);
    }), x, y);
    if (S.xm && S.xm.buildOn && Math.sin(t * 5) > 0) { rect(g, '#ffcf5a', x + 13, y - 6, 3, 2); }
  },
  snowman(g, p, t) {
    const { x, y } = p;
    g.fillStyle = 'rgba(24,14,36,.2)'; g.fillRect(x + 1, y + 22, 18, 3);
    blit(g, cachedSprite('snowman', 20, 26, g2 => {
      const P = pp(g2); disc(g2, '#c8d4e4', 10, 18, 7); disc(g2, '#f4f8fc', 9, 17, 6); disc(g2, '#c8d4e4', 10, 8, 5); disc(g2, '#f4f8fc', 9, 7, 4);
      P('#1a1420', 6, 0, 8, 1); P('#2b2b33', 7, -2 + 0, 6, 1); P('#2b2b33', 7, 0, 6, 3); P('#1a1420', 5, 3, 10, 1); P('#c8352e', 7, 2, 6, 1);
      P('#1a1420', 7, 6, 1, 1); P('#1a1420', 11, 6, 1, 1); P('#ff8a2a', 9, 8, 3, 1); P('#1a1420', 8, 10, 1, 1); P('#1a1420', 10, 10, 1, 1);
      P('#c8352e', 5, 12, 10, 2); P('#e05a50', 5, 12, 10, 1); P('#c8352e', 12, 14, 2, 4);
      P('#1a1420', 9, 16, 2, 2); P('#1a1420', 9, 20, 2, 2); P('#6e4626', 0, 13, 4, 1); P('#6e4626', 16, 12, 4, 1); P('#6e4626', 19, 11, 1, 1);
    }), x, y);
  },
  santaChair(g, p, t, S) {
    const { x, y } = p;
    blit(g, cachedSprite('santaChair', 30, 28, g2 => {
      const P = pp(g2), V = R('#b8262c'), Gd = R('#d7b14a');
      P(Gd.s, 2, 0, 18, 26); P(V.b, 4, 2, 14, 14); P(V.h, 4, 2, 14, 1); P(V.s, 17, 2, 1, 14); P(Gd.b, 2, 0, 18, 2); P(Gd.h, 9, -0, 4, 1);
      P(V.b, 3, 16, 16, 6); P(V.h, 3, 16, 16, 1); P(Gd.s, 2, 22, 18, 4); P(Gd.b, 3, 22, 1, 4); P(Gd.b, 18, 22, 1, 4);
      P('#8a6a4a', 21, 14, 8, 11); P('#a88a6a', 21, 14, 8, 2); P('#6e4a2c', 23, 12, 4, 3); P('#ff5a5a', 22, 17, 2, 2); P('#58a6ff', 26, 18, 2, 2); P('#ffd84a', 24, 21, 2, 2);
    }), x, y);
  },
  /* Sân khấu: sàn gỗ (vẽ dưới nhân vật) */
  stage(g, p, t, S) {
    const { x, y, w, h } = p;
    blit(g, cachedSprite('stage' + w, w, h, g2 => {
      const P = pp(g2), W = R('#a8733f');
      for (let yy = 0; yy < h - 10; yy += 4) { const c = (yy / 4) % 2 ? '#a8733f' : '#9a6a3a'; P(c, 0, yy, w, 4); P(shade(c, .15), 0, yy, w, 1); P(shade(c, -.25), 0, yy + 3, w, 1); for (let xx = (yy * 7) % 23; xx < w; xx += 23) P(shade(c, -.3), xx, yy, 1, 3); }
      P('#5a3a20', 0, h - 10, w, 10); P('#6e4626', 0, h - 10, w, 1); for (let xx = 4; xx < w; xx += 12) P('#4a2e18', xx, h - 9, 1, 9);
      P('#7a1f24', 0, h - 9, w, 3); P('#9d2a30', 0, h - 9, w, 1); for (let xx = 0; xx < w; xx += 8) P('#7a1f24', xx + 2, h - 6, 4, 2);
      for (let s = 0; s < 3; s++) { P(W.b, -1 - 0, h - 10 + s * 3, 0, 0); }
    }), x, y);
    if (S.xm && S.xm.on) for (let i = 0; i < 10; i++) { const fx = x + 8 + i * ((w - 16) / 9); rect(g, OUTLINE, fx - 1, y + h - 13, 4, 3); rect(g, (S.xm.carolOn || S.xm.playOn) ? '#fff3b0' : '#8a7a5a', fx, y + h - 12, 2, 1); }
    if (S.xm && S.xm.playOn) {   // máng cỏ đạo cụ giữa sân khấu
      const mx = x + w / 2 - 8, my = y + 22;
      rect(g, OUTLINE, mx - 1, my - 1, 18, 9); rect(g, '#8a5a32', mx, my, 16, 7); rect(g, '#d8b45a', mx, my, 16, 2); rect(g, '#6e4626', mx + 2, my + 7, 2, 3); rect(g, '#6e4626', mx + 12, my + 7, 2, 3);
      if (S.xm.playBaby) { rect(g, '#f7f3ea', mx + 5, my - 2, 7, 3); rect(g, '#f0d6b4', mx + 10, my - 3, 3, 3); g.fillStyle = 'rgba(255,240,170,.35)'; g.fillRect(mx + 2, my - 6, 13, 9); }
    }
  },
  backdrop(g, p, t, S) {
    const { x, y, w } = p, on = S.xm && S.xm.on;
    blit(g, cachedSprite('backdrop' + w + (on ? 1 : 0), w, 50, g2 => {
      const P = pp(g2), Cu = R('#9d2428');
      P('#4a2e18', 0, 0, w, 50); P('#141a3a', 6, 4, w - 12, 44);
      const rr = mulberry(7); for (let i = 0; i < 40; i++) P(rr() < .7 ? '#c8d0f0' : '#ffe680', 8 + rr() * (w - 16) | 0, 6 + rr() * 30 | 0, 1, 1);
      P('#2a3050', 6, 36, w - 12, 12); for (let xx = 6; xx < w - 6; xx += 2) P('#202848', xx, 36 + (xx * 13 % 5), 2, 12);
      // nhà trọ (bên phải) và chuồng bò (giữa)
      P('#8a6a4a', w - 40, 22, 26, 26); P('#a88a6a', w - 40, 22, 26, 1); P('#5a3a20', w - 32, 32, 9, 16); P('#ffd84a', w - 36, 26, 4, 4); P('#ffd84a', w - 21, 26, 4, 4); P('#6e4626', w - 43, 18, 32, 4);
      P('#6e4626', w / 2 - 20, 24, 40, 3); P('#8a5a32', w / 2 - 18, 27, 2, 21); P('#8a5a32', w / 2 + 16, 27, 2, 21); for (let i = 0; i < 40; i += 3) P('#c8a25a', w / 2 - 20 + i, 21 + Math.abs(20 - i) / 7, 2, 3);
      // màn nhung hai bên
      for (const side of [0, 1]) for (let i = 0; i < 14; i++) { const xx = side ? w - 6 - i : i, c = i % 3 === 0 ? Cu.s : i % 3 === 1 ? Cu.b : Cu.h; P(c, xx, 0, 1, 48 - (i > 9 ? (i - 9) * 3 : 0)); }
      P(Cu.b, 0, 0, w, 4); for (let xx = 0; xx < w; xx += 6) P(Cu.s, xx, 4, 4, 2); P('#d7b14a', 0, 3, w, 1);
      P('#f7f3ea', w / 2 - 50, 7, 100, 9); P('#c8352e', w / 2 - 50, 7, 100, 1); P('#c8352e', w / 2 - 50, 15, 100, 1);
    }), x, y);
    const big = S.xm && (S.xm.playOn || S.xm.carolOn); starPx(g, x + w / 2, y + 23, 4, big ? '#fff3b0' : '#e8c45a', '#ffffff');
    if (big) { g.fillStyle = 'rgba(255,240,170,' + (.18 + Math.sin(t * 3) * .06) + ')'; g.fillRect(x + w / 2 - 8, y + 15, 17, 17); }
    g.fillStyle = '#9d2428'; g.font = '7px monospace'; g.textAlign = 'center'; g.fillText(on ? 'MỪNG CHÚA GIÁNG SINH' : 'GIÁO XỨ BÌNH AN', x + w / 2, y + 14); g.textAlign = 'left';
  },
  /* Cây thông nhỏ (vườn thông) */
  pine(g, p, t, S) {
    const { x, y } = p, on = S.xm && S.xm.on, v = (hash(x, y, 9) * 2) | 0;
    g.fillStyle = 'rgba(20,40,20,.26)'; g.fillRect(x + 3, y + 30, 20, 4);
    blit(g, cachedSprite('pine' + v, 26, 36, g2 => {
      const P = pp(g2), gr = v ? ['#21502c', '#2f6a3a', '#3f8448', '#5aa05a'] : ['#1f4a26', '#2c6230', '#3b7a3a', '#56984a'];
      P('#4a2e18', 11, 28, 4, 8); P('#6e4626', 12, 28, 2, 8);
      for (const [y0, y1, w1] of [[0, 12, 7], [8, 21, 10], [16, 30, 12]]) for (let yy = y0; yy <= y1; yy++) { const hw = Math.round(1 + (w1 - 1) * (yy - y0) / (y1 - y0)); P(gr[1], 13 - hw, yy, hw * 2, 1); P(gr[2], 13 - hw, yy, hw, 1); P(gr[3], 13 - hw, yy, 1, 1); P(gr[0], 13 + hw - 1, yy, 1, 1); }
    }), x, y);
    if (!on) return;
    for (let i = 0; i < 8; i++) bulb(g, x + 13 + Math.round(Math.sin(i * 2.1) * (2 + i * 1.3)), y + 5 + i * 3, i + x, t, S.xm.lightsOn);
    starPx(g, x + 13, y + 1, 2, '#ffd84a');
  },
  /* Vòng hoa Mùa Vọng: 3 nến tím, 1 nến hồng (CN III), nến trắng ở giữa từ Giáng Sinh */
  wreath(g, p, t, S) {
    if (!S.xm || !S.xm.on) return;
    const { x, y } = p, n = S.xm.wreath || 0;
    blit(g, cachedSprite('wreath', 22, 18, g2 => {
      const P = pp(g2); P('#6e4626', 9, 10, 4, 8); P('#8a5a32', 5, 16, 12, 2);
      for (let a = 0; a < 24; a++) { const an = a / 24 * Math.PI * 2, xx = 11 + Math.cos(an) * 9, yy = 7 + Math.sin(an) * 4; P(a % 2 ? '#2c6230' : '#3b7a3a', xx - 1 | 0, yy - 1 | 0, 3, 2); }
      for (const [xx, yy] of [[4, 6], [17, 8], [9, 10], [14, 4]]) P('#c8352e', xx, yy, 1, 1);
    }), x, y);
    const pos = [[3, 3, '#7b3fa8'], [17, 3, '#7b3fa8'], [7, 7, '#e88fb4'], [14, 7, '#7b3fa8']];   // thứ tự thắp: 1 tím, 2 tím, 3 hồng, 4 tím
    const order = [0, 1, 2, 3];
    pos.forEach(([cx, cy, c], i) => { rect(g, OUTLINE, x + cx - 1, y + cy - 6, 4, 7); rect(g, c, x + cx, y + cy - 5, 2, 6); rect(g, shade(c, .4), x + cx, y + cy - 5, 1, 6); if (order.indexOf(i) < n) flame(g, x + cx + 1, y + cy - 6, t + i); });
    if (S.xm.christ) { rect(g, OUTLINE, x + 9, y - 1, 4, 9); rect(g, '#f7f3ea', x + 10, y, 2, 8); flame(g, x + 11, y - 1, t * 1.1); }
  },
  poinsettia(g, p, t, S) {
    if (!S.lit || S.lit.season !== 'christmas') return;
    blit(g, cachedSprite('poinsettia', 14, 14, g2 => {
      const P = pp(g2); P('#d7b14a', 4, 9, 6, 5); P('#b8902e', 4, 13, 6, 1); disc(g2, '#2c6230', 7, 6, 5); for (const [a, b] of [[3, 3], [9, 2], [6, 6], [2, 7], [11, 6], [7, 1]]) { P('#c8352e', a, b, 3, 2); P('#e85a50', a, b, 1, 1); } P('#ffd84a', 7, 4, 1, 1);
    }), p.x, p.y);
  },
  /* Bảng chỉ đường vào chợ */
  marketSign(g, p, t, S) {
    const { x, y, w } = p, on = S.xm && S.xm.on;
    blit(g, cachedSprite('mktSign' + w, w, 26, g2 => {
      const P = pp(g2); P('#5e3b1f', 4, 12, 3, 14); P('#5e3b1f', w - 7, 12, 3, 14);
      sbox(g2, '#3f6a3a', 0, 0, w, 15); P('#2f5a2c', 2, 2, w - 4, 11); P('#e8c45a', 0, 0, w, 1);
      P('#f7f3ea', w - 9, 6, 5, 3); P('#f7f3ea', w - 6, 5, 1, 5); P('#f7f3ea', w - 5, 6, 1, 3);
    }), x, y);
    g.fillStyle = on ? '#ffe680' : '#cfe8c8'; g.font = '7px monospace'; g.textAlign = 'center'; g.fillText(on ? 'CHỢ GIÁNG SINH' : 'SÂN HỘI CHỢ', x + w / 2 - 3, y + 9); g.textAlign = 'left';
    if (on) for (let i = 0; i < 9; i++) bulb(g, x + 2 + i * ((w - 4) / 8), y - 1, i, t, S.xm.lightsOn);
  },
  /* Trụ cổng chào có đèn ngôi sao */
  pillar(g, p, t, S) {
    const { x, y } = p, on = S.xm && S.xm.on;
    blit(g, cachedSprite('pillar', 10, 36, g2 => { const P = pp(g2), St = R('#e8dcc2'); P(St.b, 1, 6, 8, 30); P(St.h, 1, 6, 1, 30); P(St.s, 8, 6, 1, 30); P(St.h, 0, 4, 10, 3); P('#c8b890', 0, 32, 10, 4); for (let yy = 12; yy < 32; yy += 6) P(St.s, 1, yy, 8, 1); }), x, y);
    if (on) { starPx(g, x + 5, y - 3, 4, OUTLINE); starPx(g, x + 5, y - 3, 3, '#e83a3a', '#ff8a7a'); if (S.xm.lightsOn) { g.fillStyle = 'rgba(255,120,90,.25)'; g.fillRect(x - 2, y - 10, 14, 14); } rect(g, '#3f7a3a', x, y + 6, 10, 2); rect(g, '#c8352e', x + 4, y + 6, 2, 3); }
  },
});
/* ---- KHU TRÒ CHƠI: gian trò chơi (mái sọc, bảng tên, tranh trò chơi, quầy), bảng kỷ lục, biển hiệu ---- */
function paintArcadeBooth(g2, c, icon) {
  const P = pp(g2), C = R(c), W = 80;
  // cột và vách sau
  P('#5e3b1f', 2, 14, 4, 46); P('#7a5030', 2, 14, 1, 46); P('#5e3b1f', W - 6, 14, 4, 46); P('#7a5030', W - 6, 14, 1, 46);
  P('#2a2238', 6, 18, W - 12, 26); P('#3a3050', 6, 18, W - 12, 2);
  for (let i = 8; i < W - 8; i += 6) P('#322a46', i, 21, 1, 22);
  // khung tranh trò chơi ở giữa vách
  P(C.d, 24, 20, 32, 22); P(C.s, 25, 21, 30, 20); P('#1a1628', 26, 22, 28, 18);
  const ic = itemIcon(icon); g2.drawImage(ic, 28, 25, 24, 24);
  // mái sọc cong
  for (let i = 0; i < 14; i++) { const ins = Math.max(0, 6 - i) ; P(i < 2 ? C.h : C.b, ins, i, W - ins * 2, 1); }
  for (let i = 0; i < W; i += 10) { P('#f7f3ea', i + 5, 2, 5, 12); P('#ffffff', i + 5, 2, 1, 12); }
  for (let i = 0; i < W; i += 10) { P(C.b, i, 14, 5, 3); P(C.s, i + 1, 17, 3, 1); P('#f7f3ea', i + 5, 14, 5, 3); P('#d8d0c0', i + 6, 17, 3, 1); }
  // bảng tên trên nóc
  P('#3a2418', 14, -8, 52, 11); P('#e8c45a', 15, -7, 50, 9); P('#5e3b1f', 16, -6, 48, 7);
  // quầy trước
  P('#6e4426', 4, 44, W - 8, 14); P('#8a5a32', 4, 44, W - 8, 2); P('#4e301a', 4, 56, W - 8, 2);
  for (let i = 8; i < W - 8; i += 8) P('#5e3a20', i, 47, 1, 9);
  P(C.b, 4, 47, W - 8, 3); P(C.h, 4, 47, W - 8, 1);
  for (let i = 6; i < W - 6; i += 6) { P(i % 12 ? '#f7f3ea' : C.b, i, 50, 3, 2); }
  // phần thưởng bày hai đầu quầy: đồng vàng xếp chồng
  for (const ox of [10, W - 18]) for (let k = 0; k < 3; k++) { P('#b8862a', ox, 41 - k * 2, 8, 2); P('#ffd84a', ox, 41 - k * 2, 8, 1); }
}
Object.assign(DRAW, {
  arcadeBooth(g, p, t, S) {
    const { x, y } = p, def = p.game;
    g.fillStyle = 'rgba(20,14,30,.28)'; g.fillRect(x + 4, y + 58, 72, 5);
    blit(g, cachedSprite('arcB' + def.id, 80, 68, g2 => { g2.translate(0, 10); paintArcadeBooth(g2, def.c, def.icon); }), x, y - 10);
    // tên trò chơi vẽ ở canvas chữ (main.js drawText) cho sắc nét
    // tranh trò chơi nhấp nháy nhẹ, đèn dây chạy quanh mái
    const glow = (Math.sin(t * 3 + p.seed) + 1) / 2;
    g.fillStyle = 'rgba(255,240,180,' + (.05 + glow * .1) + ')'; g.fillRect(x + 26, y + 22, 28, 18);
    for (let i = 0; i < 13; i++) bulb(g, x + 3 + i * 6, y + 17, i + Math.floor(p.seed * 3), t, true);
    // đồng vàng nảy trên quầy
    const by = Math.abs(Math.sin(t * 4 + p.seed)) * 4;
    rect(g, '#b8862a', x + 38, y + 40 - by, 4, 4); rect(g, '#ffd84a', x + 38, y + 40 - by, 3, 3); rect(g, '#fff3b0', x + 38, y + 40 - by, 1, 1);
  },
  arcadeBoard(g, p, t, S) {
    const { x, y, w } = p;
    g.fillStyle = 'rgba(20,14,30,.25)'; g.fillRect(x + 4, y + 44, w - 8, 4);
    blit(g, cachedSprite('arcBoard' + w, w, 46, g2 => {
      const P = pp(g2); P('#5e3b1f', 6, 30, 4, 16); P('#5e3b1f', w - 10, 30, 4, 16);
      sbox(g2, '#3a2a5a', 0, 0, w, 32); P('#2a1e44', 3, 9, w - 6, 20); P('#e8c45a', 0, 0, w, 1); P('#e8c45a', 0, 31, w, 1);
      for (let i = 0; i < 5; i++) { P('#ffd84a', 6, 12 + i * 3, 3, 2); P('#6a5a8a', 12, 12 + i * 3, w - 34, 1); P('#cfc6e0', w - 18, 12 + i * 3, 10, 1); }
    }), x, y);
    for (let i = 0; i < 10; i++) bulb(g, x + 2 + i * ((w - 4) / 9), y - 1, i, t, true);
  },
  arcadeSign(g, p, t, S) {
    const { x, y, w } = p;
    blit(g, cachedSprite('arcSign' + w, w, 28, g2 => {
      const P = pp(g2); P('#5e3b1f', 5, 14, 3, 14); P('#5e3b1f', w - 8, 14, 3, 14);
      sbox(g2, '#8a2a2a', 0, 0, w, 16); P('#6e1e22', 2, 2, w - 4, 12); P('#e8c45a', 0, 0, w, 1); P('#e8c45a', 0, 15, w, 1);
    }), x, y);
    for (let i = 0; i < 9; i++) bulb(g, x + 2 + i * ((w - 4) / 8), y - 1, i, t, true);
  },
});
/* Trang trí thêm cho đồ vật cũ khi đang mùa */
(function () {
  const gate0 = DRAW.gate, lamp0 = DRAW.lamppost, nat0 = DRAW.nativity;
  DRAW.gate = function (g, p, t, S) {
    gate0(g, p, t, S);
    if (!S.xm || !S.xm.on) return;
    const { x, y, w } = p;
    for (let i = 0; i < 26; i++) bulb(g, x - 2 + i * ((w + 4) / 25), y - 50 + Math.round(Math.sin(i / 25 * Math.PI) * -2), i, t, S.xm.lightsOn);
    disc(g, OUTLINE, x + w / 2, y - 26, 6); disc(g, '#2c6230', x + w / 2, y - 26, 5); disc(g, '#7a1f24', x + w / 2, y - 26, 3); rect(g, '#c8352e', x + w / 2 - 2, y - 21, 5, 2); rect(g, '#ffd84a', x + w / 2 - 4, y - 30, 1, 1); rect(g, '#ff5a5a', x + w / 2 + 3, y - 27, 1, 1);
  };
  DRAW.lamppost = function (g, p, t, S) {
    lamp0(g, p, t, S);
    if (!S.xm || !S.xm.on) return;
    const sw = Math.round(Math.sin(t * 1.4 + p.x) * 1), lx = p.x + 12 + sw, ly = p.y - 14;
    rect(g, '#24242c', p.x + 8, p.y - 18, 5, 1); rect(g, '#5a4a3a', lx, ly - 3, 1, 3);
    starPx(g, lx, ly + 2, 3, OUTLINE); starPx(g, lx, ly + 2, 2, (p.x / 16 | 0) % 2 ? '#ff5a5a' : '#ffd84a', '#fff3b0');
    if (S.xm.lightsOn) { g.fillStyle = 'rgba(255,200,120,.22)'; g.fillRect(lx - 4, ly - 2, 9, 9); }
  };
  DRAW.nativity = function (g, p, t, S) {
    nat0(g, p, t, S);
    if (!S.xm) return;
    const { x, y } = p;
    if (S.xm.crecheLights) for (let i = 0; i < 20; i++) bulb(g, x + 1 + i * 4, y - 3 + Math.abs(10 - i) * .4 | 0, i, t, S.xm.lightsOn || S.lit.season === 'christmas');
    const L = [[x + 12, y + 44], [x + 22, y + 46], [x + 56, y + 45], [x + 48, y + 47]];
    for (let i = 0; i < Math.min(4, S.xm.lambs || 0); i++) { const [lx, ly] = L[i]; rect(g, OUTLINE, lx - 1, ly - 1, 9, 6); rect(g, '#f4f0e6', lx, ly, 7, 4); rect(g, '#ffffff', lx, ly, 3, 1); rect(g, '#2b2b33', lx + 6, ly, 2, 2); rect(g, '#2b2b33', lx + 1, ly + 4, 1, 1); rect(g, '#2b2b33', lx + 5, ly + 4, 1, 1); }
    if (S.xm.strawN) for (let i = 0; i < Math.min(6, S.xm.strawN); i++) { rect(g, '#c79a3a', x + 10 + i * 11, y + 42 - (i % 2) * 2, 6, 1); rect(g, '#e8c45a', x + 11 + i * 11, y + 41 - (i % 2) * 2, 4, 1); }
  };
})();

/* ---- sân trượt băng, tháp quay Giáng Sinh (Weihnachtspyramide), bàn đứng ---- */
Object.assign(DRAW, {
  rink(g, p, t) {
    const c = cachedSprite('rinkIce' + p.w + 'x' + p.h, p.w, p.h, g2 => {
      const P = pp(g2), r = mulberry(7);
      P('#cfe6f2', 0, 0, p.w, p.h);
      for (let i = 0; i < 40; i++) { const x0 = r() * p.w, y0 = r() * p.h, l = 10 + r() * 40; for (let k = 0; k < l; k++) P(r() < .5 ? '#e6f4fb' : '#b8d8ea', Math.round(x0 + k), Math.round(y0 + Math.sin((x0 + k) * .05) * 6), 1, 1); }
      for (let i = 0; i < 6; i++) { const x0 = 20 + i * 52, w = 18; for (let k = 0; k < p.h; k += 1) P('rgba(255,255,255,.35)', x0 + k * .6, k, w, 1); }
      P('#b0d0e4', 0, 0, p.w, 3); P('#e8f5fc', 0, p.h - 2, p.w, 2);
      // vòng tròn giữa sân
      for (let a = 0; a < 6.283; a += .02) P('#9ec4dc', Math.round(p.w / 2 + Math.cos(a) * 30), Math.round(p.h / 2 + Math.sin(a) * 18), 1, 1);
    });
    g.drawImage(c, p.x - 1, p.y - 1);
  },
  rinkBoard(g, p, t) {
    const c = cachedSprite('rinkB' + p.side + p.w + 'x' + p.h, p.w, p.h, g2 => {
      const P = pp(g2);
      if (p.side === 'n' || p.side === 's') {
        P('#f4f6f8', 0, 0, p.w, p.h); P('#c8352e', 0, 0, p.w, 2); P('#d8dee6', 0, p.h - 1, p.w, 1);
        for (let x = 12; x < p.w - 20; x += 44) { P(['#2f5aa8', '#3f7a3a', '#c8a020'][(x / 44 | 0) % 3], x, 3, 24, p.h - 5); P('#ffffff', x + 3, 4 + ((p.h - 5) >> 1) - 1, 18, 1); }
        P('#f4f8fc', 0, -1, p.w, 1);
      } else { P('#f4f6f8', 0, 0, p.w, p.h); P('#c8352e', 0, 0, 2, p.h); P('#d8dee6', p.w - 1, 0, 1, p.h); }
    });
    g.drawImage(c, p.x - 1, p.y - 1);
  },
  pyramid(g, p, t, S) {
    const cx = p.x + 36, base = p.y + 118, night = S && S.night > .15;
    // nền bát giác và hàng rào gỗ thấp
    disc(g, '#3a2418', cx, base - 4, 7, 6); disc(g, '#6e4426', cx, base - 6, 6, 6.2); disc(g, '#8a5a32', cx, base - 7, 5, 6.6);
    const tiers = [[base - 16, 38, 7], [base - 50, 30, 6], [base - 82, 21, 5]];
    // vòng đèn quanh chân tháp
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, tw = Math.sin(t * 2 + k) > -.5; g.fillStyle = tw ? '#fff4c2' : '#b89a62'; g.fillRect(Math.round(cx + Math.cos(a) * 34), Math.round(base - 6 + Math.sin(a) * 5), 1, 1); }
    const fig = (kind, x, y, dark) => {
      const P = (c, a, b, w = 1, h = 1) => { g.fillStyle = dark ? shade(c, -.35) : c; g.fillRect(Math.round(x + a), Math.round(y + b), w, h); };
      if (kind === 'sheep') { P('#1a1420', -2, -4, 5, 4); P('#f4f0e6', -1, -4, 3, 3); P('#3a3448', 2, -4, 1, 2); }
      else if (kind === 'shep') { P('#1a1420', -1, -8, 3, 8); P('#8a5a32', -1, -5, 3, 5); P('#f0d6b4', -1, -8, 3, 2); P('#c8a060', -1, -9, 3, 1); P('#6e4426', 2, -9, 1, 9); }
      else if (kind === 'angel') { P('#ffd84a', -1, -10, 3, 1); P('#f0d6b4', -1, -9, 3, 2); P('#ffffff', -1, -7, 3, 7); P('#e8eef8', -3, -7, 2, 3); P('#e8eef8', 2, -7, 2, 3); }
      else if (kind === 'mary') { P('#5c8fd6', -1, -9, 3, 9); P('#f0d6b4', 0, -8, 1, 2); P('#f4f0e6', 0, -4, 1, 2); }
      else if (kind === 'joseph') { P('#8a5a32', -1, -9, 3, 9); P('#f0d6b4', -1, -8, 3, 2); P('#6e4426', 2, -10, 1, 10); }
      else if (kind === 'manger') { P('#c8a040', -2, -3, 5, 3); P('#f4f0e6', -1, -4, 3, 1); P('#ffe9a8', 0, -5, 1, 1); }
      else if (kind === 'king') { P('#a8262c', -1, -9, 3, 9); P('#f0d6b4', -1, -8, 3, 2); P('#ffd84a', -1, -10, 3, 1); P('#ffd84a', 1, -4, 1, 1); }
    };
    const sets = [['sheep', 'shep', 'sheep', 'king', 'sheep', 'shep', 'king', 'sheep'], ['angel', 'angel', 'angel', 'angel', 'angel'], ['mary', 'manger', 'joseph']];
    const spin = t * .55;
    tiers.forEach(([ty, rx, ry], i) => {
      const L = sets[i], items = L.map((k, j) => { const a = spin * (i % 2 ? -1 : 1) + j / L.length * Math.PI * 2; return { k, x: cx + Math.cos(a) * (rx - 5), y: ty + Math.sin(a) * (ry - 1), z: Math.sin(a) }; });
      disc(g, '#3a2418', cx, ty + 2, ry, rx / ry); disc(g, '#a8262c', cx, ty + 1, ry, rx / ry); disc(g, '#ffd84a', cx, ty, ry, rx / ry); disc(g, '#9a6a3c', cx, ty - 1, ry, rx / ry); disc(g, '#c89058', cx, ty - 2, ry - 2, (rx - 3) / (ry - 2));
      for (const f of items) if (f.z < 0) fig(f.k, f.x, f.y, true);
      // trụ gỗ đỡ tầng trên
      if (i < 2) { const up = tiers[i + 1][0]; for (const s of [-1, 1]) for (const k of [.55, .95]) { const px = Math.round(cx + s * (rx - 2) * k), py = Math.round(ty + ry * (k - .75)); g.fillStyle = '#3a2418'; g.fillRect(px - 1, up, 3, py - up); g.fillStyle = '#c89058'; g.fillRect(px, up, 1, py - up); } }
      for (const f of items) if (f.z >= 0) fig(f.k, f.x, f.y, false);
      // nến ở mép tầng
      for (const s of [-1, 1]) { const nx = Math.round(cx + s * (rx - 1)), ny = ty - 1; g.fillStyle = '#f4f0e6'; g.fillRect(nx, ny - 6, 2, 6); g.fillStyle = '#d8d0c4'; g.fillRect(nx + 1, ny - 6, 1, 6); const fl = Math.sin(t * 12 + s + i) > 0; g.fillStyle = fl ? '#ffe9a8' : '#ffb84a'; g.fillRect(nx, ny - 8, 2, 2); if (night) { g.fillStyle = 'rgba(255,220,140,.3)'; g.fillRect(nx - 2, ny - 10, 6, 6); } }
    });
    // trục và cánh quạt trên đỉnh
    const top = base - 110;
    g.fillStyle = '#3a2418'; g.fillRect(cx - 1, top, 3, tiers[2][0] - top); g.fillStyle = '#c89058'; g.fillRect(cx, top, 1, tiers[2][0] - top);
    for (let k = 0; k < 6; k++) {
      const a = t * 1.3 + k * Math.PI / 3, ex = Math.cos(a) * 40, ey = Math.sin(a) * 7, w = 1 + Math.round(Math.abs(Math.sin(a)) * 2), back = Math.sin(a) < 0;
      for (let s = 4; s <= 40; s++) { const f = s / 40; g.fillStyle = back ? '#6e4426' : (s > 35 ? '#e8b878' : '#c89058'); g.fillRect(Math.round(cx + ex * f), Math.round(top + ey * f - (s > 10 ? w + 1 : 1)), 1, s > 10 ? w * 2 + 2 : 2); }
    }
    disc(g, '#3a2418', cx, top, 3); disc(g, '#ffd84a', cx, top, 2);
    // ngôi sao trên cùng
    g.fillStyle = '#ffd84a'; g.fillRect(cx - 1, top - 9, 3, 7); g.fillRect(cx - 3, top - 7, 7, 3); g.fillStyle = '#fff2b0'; g.fillRect(cx, top - 8, 1, 4);
    if (night) { g.fillStyle = 'rgba(255,230,150,.25)'; g.fillRect(cx - 6, top - 12, 13, 13); }
  },
  xtable(g, p, t) {
    blit(g, cachedSprite('xtable', 16, 22, g2 => {
      const P = pp(g2);
      P('#3a2418', 7, 6, 2, 14); P('#6e4426', 7, 6, 1, 14); P('#3a2418', 4, 19, 8, 2);
      disc(g2, '#6e4426', 8, 5, 3, 2.4); disc(g2, '#9a6a3c', 8, 4, 2, 3);
      P('#f4f0e6', 3, 1, 3, 3); P('#c8352e', 3, 2, 3, 1); P('#f4f0e6', 10, 2, 3, 3); P('#3f7a3a', 10, 3, 3, 1); P('#5a3a24', 4, 1, 1, 1); P('#5a3a24', 11, 2, 1, 1);
      P('#3b7a3a', 6, 3, 4, 1); P('#e83a3a', 7, 3, 1, 1);
    }), p.x, p.y);
  },
});

/* ---- công trình điểm nhấn của chợ: đài phun nước đóng băng, vòng đu quay, tượng lính kẹp hạt dẻ, cổng vòm đèn ---- */
Object.assign(DRAW, {
  fountain(g, p, t, S) {
    const cx = p.x + 32, base = p.y + 58;
    blit(g, cachedSprite('fountain', 64, 60, g2 => {
      const P = pp(g2), X = 32, B = 58;
      disc(g2, '#5e5a52', X, B - 9, 9, 3.4); disc(g2, '#a8a498', X, B - 11, 9, 3.4); disc(g2, '#c8c4b8', X, B - 12, 8, 3.5);
      disc(g2, '#9ec4dc', X, B - 12, 6, 4.1); disc(g2, '#cfe6f2', X, B - 13, 5, 4.4); P('#ffffff', X - 14, B - 15, 6, 1); P('#e8f5fc', X + 6, B - 12, 8, 1);
      for (let a = 0; a < 6.283; a += .5) P('#f4f8fc', Math.round(X + Math.cos(a) * 29), Math.round(B - 12 + Math.sin(a) * 9) - 2, 3, 1);
      // trụ đá kiểu Gothic nhiều tầng
      P('#8e8a80', X - 4, B - 40, 9, 28); P('#b8b4a8', X - 4, B - 40, 2, 28); P('#6e6a60', X + 3, B - 40, 2, 28);
      for (const yy of [B - 40, B - 30, B - 20]) { P('#c8c4b8', X - 6, yy, 13, 2); P('#f4f8fc', X - 6, yy - 1, 13, 1); }
      for (const yy of [B - 37, B - 27, B - 17]) { P('#3a3640', X - 2, yy, 2, 5); P('#3a3640', X + 1, yy, 2, 5); P('#ffd84a', X - 2, yy + 1, 1, 1); }
      for (let i = 0; i < 12; i++) { const w = Math.max(1, 6 - (i >> 1)); P(i % 3 ? '#a8a498' : '#c8c4b8', X - (w >> 1), B - 41 - i, w, 1); }
      P('#f4f8fc', X - 1, B - 46, 3, 2);
      // vòng lá thông và nơ quanh trụ
      for (let i = 0; i < 9; i++) P(i % 2 ? '#2c5e2e' : '#3b7a3a', X - 5 + i, B - 33 + (i % 3), 2, 2);
      P('#c8262c', X - 2, B - 35, 5, 2);
      // vòi nước đóng băng thành nhũ
      for (const s of [-1, 1]) { P('#e4eef8', X + s * 7, B - 22, 1, 6); P('#e4eef8', X + s * 9, B - 21, 1, 5); P('#ffffff', X + s * 7, B - 22, 1, 1); }
    }), p.x, p.y);
    // ngôi sao vàng và đèn quanh mép bể
    const tw = Math.sin(t * 3) > 0; g.fillStyle = tw ? '#fff2b0' : '#ffd84a'; g.fillRect(cx - 1, base - 56, 3, 7); g.fillRect(cx - 3, base - 54, 7, 3);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, on = Math.sin(t * 2 + k * 1.3) > -.4; g.fillStyle = on ? '#fff4c2' : '#b89a62'; g.fillRect(Math.round(cx + Math.cos(a) * 28), Math.round(base - 13 + Math.sin(a) * 8), 1, 1); }
    if (S && S.night > .15) { g.fillStyle = 'rgba(255,230,150,.25)'; g.fillRect(cx - 5, base - 59, 11, 11); }
  },
  ferris(g, p, t, S) {
    const cx = p.x + 52, base = p.y + p.h, hy = base - 62, r = 46, night = S && S.night > .15;
    // chân đỡ chữ A
    for (const s of [-1, 1]) for (let i = 0; i <= 62; i++) { const x = Math.round(cx + s * (26 - i * 26 / 62)), y = base - i; g.fillStyle = '#2b2b33'; g.fillRect(x - 1, y, 3, 1); g.fillStyle = '#5a5a68'; g.fillRect(x, y, 1, 1); }
    g.fillStyle = '#3a2418'; g.fillRect(cx - 34, base - 3, 68, 4); g.fillStyle = '#6e4426'; g.fillRect(cx - 34, base - 3, 68, 1);
    // vành bánh xe và nan hoa
    const rot = t * .22;
    for (let k = 0; k < 16; k++) { const a = rot + k / 16 * Math.PI * 2; for (let s = 6; s < r; s += 2) { g.fillStyle = '#c8c4d8'; g.fillRect(Math.round(cx + Math.cos(a) * s), Math.round(hy + Math.sin(a) * s), 1, 1); } }
    for (let a = 0; a < 6.283; a += .025) { g.fillStyle = '#e8e4f4'; g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(hy + Math.sin(a) * r), 1, 1); g.fillStyle = '#8a86a0'; g.fillRect(Math.round(cx + Math.cos(a) * (r - 3)), Math.round(hy + Math.sin(a) * (r - 3)), 1, 1); }
    for (let k = 0; k < 32; k++) { const a = rot + k / 32 * Math.PI * 2, on = Math.sin(t * 3 + k) > -.3; g.fillStyle = on ? (k % 2 ? '#fff4c2' : '#ff9ac0') : '#7a6a5a'; g.fillRect(Math.round(cx + Math.cos(a) * (r + 1)), Math.round(hy + Math.sin(a) * (r + 1)), 1, 1); }
    disc(g, '#2b2b33', cx, hy, 4); disc(g, '#ffd84a', cx, hy, 2);
    // cabin treo luôn thẳng đứng
    const cols = ['#c8352e', '#2f6aa8', '#3f9a4a', '#e8a030', '#9a6ad8', '#e88fb4', '#2f8a9a', '#a8733f'];
    for (let k = 0; k < 8; k++) {
      const a = rot + k / 8 * Math.PI * 2, gx = Math.round(cx + Math.cos(a) * r), gy = Math.round(hy + Math.sin(a) * r), c = R(cols[k]);
      g.fillStyle = '#2b2b33'; g.fillRect(gx, gy, 1, 4);
      const rd = S && S.xm && S.xm.wheel && S.xm.wheel[k];
      g.fillStyle = OUTLINE; g.fillRect(gx - 8, gy + 3, 17, 16);
      g.fillStyle = c.b; g.fillRect(gx - 7, gy + 4, 15, 14); g.fillStyle = c.h; g.fillRect(gx - 7, gy + 4, 15, 2);
      g.fillStyle = '#f4f8fc'; g.fillRect(gx - 8, gy + 2, 17, 2);
      g.fillStyle = night ? '#ffe9a8' : '#cfe6f2'; g.fillRect(gx - 6, gy + 7, 13, 7);
      if (rd) { const spr = getSprite(rd.look, 'down', 0, 'sit'); g.save(); g.beginPath(); g.rect(gx - 6, gy + 7, 13, 7); g.clip(); g.drawImage(spr, gx - (spr.width >> 1), gy - 3 - SPRITE_TOP); g.restore(); }
      g.fillStyle = c.d; g.fillRect(gx - 7, gy + 14, 15, 4); g.fillStyle = c.h; g.fillRect(gx - 7, gy + 14, 15, 1);
    }
  },
  bigNutcracker(g, p) {
    blit(g, cachedSprite('bigNut', 20, 58, g2 => {
      const P = pp(g2);
      P('#3a2418', 0, 50, 20, 8); P('#6e4426', 1, 50, 18, 2); P('#f4f8fc', 0, 49, 20, 2);
      P('#1a1420', 6, 0, 8, 12); P('#2b2b33', 7, 1, 2, 10); P('#ffd84a', 6, 9, 8, 2); P('#c8262c', 8, 3, 4, 4); P('#ffd84a', 9, 4, 2, 2); P('#f4f8fc', 5, 11, 10, 1);
      P('#f0d6b4', 6, 12, 8, 6); P('#1a1420', 7, 14, 2, 1); P('#1a1420', 11, 14, 2, 1); P('#e87a7a', 7, 16, 1, 1); P('#e87a7a', 12, 16, 1, 1);
      P('#f4f4f4', 5, 17, 10, 4); P('#ffffff', 6, 17, 3, 1); P('#1a1420', 8, 17, 4, 1); P('#c8262c', 9, 18, 2, 1);
      P('#c8262c', 4, 21, 12, 13); P('#ff5a5a', 4, 21, 2, 13); P('#a8262c', 14, 21, 2, 13);
      for (let y = 23; y < 33; y += 3) P('#ffd84a', 9, y, 2, 1);
      P('#ffd84a', 3, 21, 3, 2); P('#ffd84a', 14, 21, 3, 2); P('#1a1420', 4, 31, 12, 2); P('#ffd84a', 9, 31, 2, 2);
      P('#c8262c', 1, 22, 3, 10); P('#c8262c', 16, 22, 3, 10); P('#f0d6b4', 1, 32, 3, 2); P('#f0d6b4', 16, 32, 3, 2);
      P('#6e4426', 17, 14, 1, 20); P('#ffd84a', 16, 13, 3, 2);
      P('#2f5aa8', 5, 33, 4, 12); P('#2f5aa8', 11, 33, 4, 12); P('#4a7ad8', 5, 33, 1, 12); P('#1a1420', 4, 45, 5, 4); P('#1a1420', 11, 45, 5, 4);
    }), p.x, p.y);
  },
  lightArch(g, p, t, S) {
    const x0 = p.x, x1 = p.x + p.w, y = p.y + p.h, top = y - 44, night = S && S.night > .15;
    for (const x of [x0, x1 - 3]) { g.fillStyle = OUTLINE; g.fillRect(x - 1, top, 5, y - top); g.fillStyle = '#2b2b33'; g.fillRect(x, top, 3, y - top); for (let yy = top + 2; yy < y; yy += 4) { g.fillStyle = '#3b7a3a'; g.fillRect(x - 1, yy, 5, 2); } g.fillStyle = '#c8262c'; g.fillRect(x - 1, top + 6, 5, 2); }
    const n = 34;
    for (let i = 0; i <= n; i++) {
      const u = i / n, ax = Math.round(x0 + 1 + (x1 - x0 - 2) * u), ay = Math.round(top - Math.sin(Math.PI * u) * 16);
      g.fillStyle = '#2c5e2e'; g.fillRect(ax - 1, ay, 3, 2);
      const on = Math.sin(t * 2.6 - u * 9) > -.35;
      if (night && on) { g.fillStyle = 'rgba(255,226,150,.3)'; g.fillRect(ax - 1, ay - 2, 3, 3); }
      g.fillStyle = on ? '#fff4c2' : '#b89a62'; g.fillRect(ax, ay - 1, 1, 1);
    }
    const sx = Math.round((x0 + x1) / 2), sy = top - 22;
    g.fillStyle = OUTLINE; g.fillRect(sx - 4, sy - 4, 9, 9); g.fillStyle = '#ffd84a'; g.fillRect(sx - 1, sy - 4, 3, 9); g.fillRect(sx - 4, sy - 1, 9, 3); g.fillStyle = '#fff2b0'; g.fillRect(sx, sy - 2, 1, 5);
    if (night) { g.fillStyle = 'rgba(255,230,150,.25)'; g.fillRect(sx - 7, sy - 7, 15, 15); }
  },
});

/* nhà bánh gừng khổng lồ ở góc tây quảng trường */
Object.assign(DRAW, {
  gingerHouse(g, p, t, S) {
    blit(g, cachedSprite('gingerHouse', 80, 90, g2 => {
      const P = pp(g2), T1 = '#a8692e', T2 = '#c88a4a', IC = '#fffaf0';
      // tường bánh gừng
      P(T1, 6, 44, 68, 44); P(T2, 6, 44, 68, 2); for (let y = 50; y < 88; y += 7) P('#94582a', 6, y, 68, 1);
      // mái kẹo phủ kem
      for (let y = 6; y < 46; y++) { const hw = Math.round((y - 6) / 40 * 40); P(y % 6 < 3 ? '#e85a8a' : '#ffffff', 40 - hw, y, hw * 2, 1); }
      for (let y = 6; y < 46; y++) { const hw = Math.round((y - 6) / 40 * 40); P(IC, 40 - hw - 3, y, 3, 1); P(IC, 40 + hw, y, 3, 1); }
      disc(g2, IC, 40, 6, 4); P('#f4f8fc', 30, 1, 20, 4);
      for (let x = 2; x < 78; x += 6) { P(IC, x, 45, 6, 3); P(IC, x + 2, 48, 2, 2); }
      // kẹo dẻo trên mái
      [[30, 22, '#ff5a5a'], [48, 26, '#5be08a'], [38, 34, '#58a6ff'], [22, 38, '#ffd84a'], [56, 38, '#c78bff'], [40, 16, '#ff9a3c']].forEach(([x, y, c]) => { disc(g2, c, x, y, 2); P('#ffffff', x - 1, y - 1, 1, 1); });
      // cửa và cửa sổ sáng đèn, viền kem
      P('#5a3020', 33, 62, 14, 26); P(IC, 32, 61, 16, 2); P(IC, 32, 61, 2, 27); P(IC, 46, 61, 2, 27); P('#ffd84a', 43, 75, 2, 2);
      for (const wx of [12, 54]) { P(IC, wx - 1, 54, 16, 16); P('#ffe08a', wx, 55, 14, 14); P(IC, wx + 6, 55, 2, 14); P(IC, wx, 61, 14, 2); P('#ffb84a', wx + 1, 64, 4, 4); }
      // cột kẹo gậy hai bên
      for (const cx of [2, 74]) for (let y = 44; y < 88; y++) P(((y >> 2) % 2) ? '#e83a3a' : '#ffffff', cx, y, 4, 1);
      // nút kẹo trên tường
      for (const [x, y] of [[20, 76], [60, 76], [28, 50], [52, 50]]) { disc(g2, '#e83a3a', x, y, 2); P('#ffffff', x - 1, y - 1, 1, 1); }
      P('#f4f8fc', 0, 87, 80, 3);
    }), p.x, p.y);
    if (S && S.night > .15) { g.fillStyle = 'rgba(255,220,140,.25)'; g.fillRect(p.x + 10, p.y + 52, 18, 18); g.fillRect(p.x + 52, p.y + 52, 18, 18); }
  },
});
