'use strict';
/* =====================================================================
   CÔNG VIÊN GIÁNG SINH (cột 186–298): 11 trò cưỡi, lâu đài, xe đồ ăn, linh vật
   Nạp sau world.js. Mỗi trò chạy theo chu kỳ: [0, run) đang chạy, [run, cycle) dừng cho khách lên xuống.
   RIDE_GEO[id](p, i, t, S) trả về vị trí ghế i: { x, y (đáy sprite), dir, hide }.
   S.park.r[id] = mảng chỗ ngồi { look, me?, peer? }.
   ===================================================================== */
const PARK_X0 = 186, PARK_GATE = [23, 25];
const PK = { rides: {}, carts: [], sign: null, map: null, castle: null, decor: [] };
const RIDES = [
  { id: 'coaster', name: 'Tàu lượn Bắc Cực', short: 'TÀU LƯỢN', icon: '🎢', price: 30, slots: 8, load: 10, off: 0, peace: 6, desc: 'Tàu lượn siêu tốc: kéo lên dốc cao rồi lao vút qua những vòng cua phủ tuyết.', done: 'Tim đập thình thịch! Muốn đi thêm vòng nữa quá.' },
  { id: 'drop', name: 'Tháp rơi Ngôi Sao', short: 'THÁP RƠI', icon: '🗼', price: 25, slots: 6, run: 16, load: 8, off: 3, peace: 5, desc: 'Lên chầm chậm tới đỉnh tháp, ngắm cả lễ hội… rồi rơi tự do!', done: 'Rơi xuống mà như bay! Chân vẫn còn run.' },
  { id: 'ship', name: 'Thuyền lắc Cướp Biển Tuyết', short: 'THUYỀN LẮC', icon: '🏴', price: 20, slots: 8, run: 26, load: 8, off: 5, peace: 5, desc: 'Con thuyền khổng lồ đung đưa mỗi lúc một cao.', done: 'Lắc cao quá trời, vui ghê!' },
  { id: 'swing', name: 'Đu dây xoay Bông Tuyết', short: 'ĐU DÂY XOAY', icon: '🎐', price: 15, slots: 12, run: 26, load: 8, off: 9, peace: 4, desc: 'Ngồi ghế treo, xoay tròn và bay ra xa như bông tuyết.', done: 'Bay vòng vòng như bông tuyết!' },
  { id: 'bumper', name: 'Xe điện đụng', short: 'XE ĐIỆN ĐỤNG', icon: '🚗', price: 20, slots: 10, run: 30, load: 8, off: 2, peace: 4, desc: 'Tự lái xe điện đụng (dùng phím đi hoặc cần điều khiển) và tông vui vẻ!', done: 'Đụng xe đã tay quá!' },
  { id: 'cups', name: 'Tách trà xoay', short: 'TÁCH TRÀ XOAY', icon: '☕', price: 15, slots: 12, run: 24, load: 8, off: 7, peace: 4, desc: 'Những tách trà khổng lồ vừa quay quanh ấm trà vừa tự xoay tít.', done: 'Chóng mặt mà vui!' },
  { id: 'octo', name: 'Bạch tuộc Vui Vẻ', short: 'BẠCH TUỘC', icon: '🐙', price: 20, slots: 12, run: 24, load: 8, off: 11, peace: 4, desc: 'Tám xúc tu nâng xe lên xuống trong khi xoay vòng.', done: 'Bạch tuộc nhấc lên cao vèo vèo!' },
  { id: 'train', name: 'Tàu hỏa Tuần Lộc', short: 'TÀU HỎA', icon: '🚂', price: 10, slots: 6, run: 32, load: 8, off: 4, peace: 3, desc: 'Chuyến tàu nhỏ chạy vòng quanh quảng trường cây thông ánh sáng.', done: 'Tu tu! Một vòng thong thả thật dễ chịu.' },
  { id: 'ice', name: 'Lâu đài Băng Tuyết', short: 'LÂU ĐÀI BĂNG', icon: '🏰', price: 25, slots: 6, run: 30, load: 8, off: 6, peace: 6, desc: 'Ngồi xe nhỏ đi xuyên qua lâu đài băng: hang pha lê, rừng thông, xưởng đồ chơi.', done: 'Bên trong lâu đài băng đẹp như mơ!' },
  { id: 'tube', name: 'Đồi trượt phao tuyết', short: 'TRƯỢT PHAO', icon: '🛟', price: 15, slots: 8, run: 9, load: 7, off: 1, peace: 4, desc: 'Ngồi phao tròn trượt từ đỉnh đồi tuyết xuống, vừa trượt vừa xoay.', done: 'Vèo một cái đã xuống chân đồi!' },
  { id: 'bounce', name: 'Lâu đài hơi nhún nhảy', short: 'NHÀ HƠI', icon: '🎈', price: 10, slots: 8, run: 20, load: 6, off: 8, peace: 3, desc: 'Nhún nhảy thật cao trong lâu đài hơi đầy màu sắc.', done: 'Nhảy mệt nghỉ luôn!' },
];
const RIDE = {}; RIDES.forEach(r => { RIDE[r.id] = r; });
const PARK_PASS = 120;   // vé trọn ngày
/* trạng thái chu kỳ của một trò ở thời điểm t */
function rideClock(id, t) {
  const r = RIDE[id], cyc = r.run + r.load, c = ((t + r.off) % cyc + cyc) % cyc;
  return c < r.run ? { run: true, u: c, left: r.run - c } : { run: false, u: 0, wait: cyc - c };
}
/* đồng hồ của trò chơi: giây chung của phòng (S.showSec), để mọi người thấy cùng một lượt */
const pkTime = (S, t) => (S && typeof S.showSec === 'number') ? S.showSec : t;
const pkClamp = (v, a, b) => v < a ? a : v > b ? b : v;
const easeIO = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
function pkRider(g, look, x, y, dir) { const s = getSprite(look, dir || 'down', 0, 'sit'); g.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height)); }
function pkRiders(S, id) { return (S && S.park && S.park.r[id]) || []; }
/* lớp nền lớn (sàn, ray, hàng rào) không cần viền tối như sprite */
const _pkC = new Map();
function pkFlat(key, w, h, paint) {
  let c = _pkC.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2;
  const g = c.getContext('2d'); g.translate(1, 1); paint(g); _pkC.set(key, c); return c;
}
/* hàng rào thấp quanh trò chơi */
function pkFence(P, x0, y0, x1, y1, gap) {
  for (let x = x0; x <= x1; x += 1) { if (gap && x > gap[0] && x < gap[1]) continue; P('#e8e4dc', x, y1 - 6, 1, 1); P('#e8e4dc', x, y1 - 3, 1, 1); if ((x - x0) % 6 === 0) { P('#f7f3ea', x, y1 - 8, 2, 8); P('#c8352e', x, y1 - 9, 2, 1); } }
  for (let x = x0; x <= x1; x += 1) { P('#c8c4bc', x, y0 - 4, 1, 1); if ((x - x0) % 6 === 0) P('#d8d4cc', x, y0 - 6, 2, 6); }
  for (let y = y0; y <= y1; y += 1) { P('#d8d4cc', x0, y - 4, 1, 1); P('#d8d4cc', x1, y - 4, 1, 1); if ((y - y0) % 6 === 0) { P('#e8e4dc', x0, y - 7, 2, 7); P('#e8e4dc', x1 - 1, y - 7, 2, 7); } }
}
/* đèn bóng tròn dọc một đường */
function pkBulbs(g, pts, t, on) { pts.forEach(([x, y], i) => bulb(g, Math.round(x), Math.round(y), i, t, on)); }

/* ---------------------------------------------------------------- bố cục */
function buildPark() {
  const X0 = PARK_X0;
  // hàng rào giữa khu trò chơi và công viên, cổng chính
  map.fill(185, 0, 185, MAP_H - 1, T.FENCE);
  map.fill(185, PARK_GATE[0], 185, PARK_GATE[1], T.BRICK);
  // lối đi lát đá: 3 đại lộ ngang, 3 đường dọc, sân trước lâu đài, cổng nam
  map.fill(X0, 23, MAP_W - 2, 25, T.BRICK);       // H1
  map.fill(X0, 43, MAP_W - 2, 45, T.BRICK);       // H2
  map.fill(X0, 60, MAP_W - 2, 62, T.BRICK);       // H3
  map.fill(210, 23, 212, 62, T.BRICK);            // V1
  map.fill(240, 17, 243, 62, T.BRICK);            // V2 (trục chính tới lâu đài)
  map.fill(266, 1, 268, 62, T.BRICK);             // V3
  map.fill(232, 17, 251, 22, T.BRICK);            // sân trước lâu đài

  map.fill(240, MAP_H - 1, 243, MAP_H - 1, T.BRICK);   // cổng nam
  const ride = (id, o) => {
    const r = RIDE[id];
    PK.rides[id] = addProp(Object.assign({ k: 'pk_' + id, id: 'ride_' + id, ride: id, act: 'ride', label: r.name + ' — ' + r.price + ' đồng vàng', ir: 26 }, o));
  };
  ride('coaster', { x: 2992, y: 16, w: 672, h: 352, sy: 356, solidBox: [2992, 16, 672, 340], ix: 3172, iy: 386, sign: [3172, 296] });
  PK.castle = addProp({ k: 'pkCastle', id: 'pkCastle', x: 3712, y: 16, w: 320, h: 256, sy: 262, solidBox: [3720, 120, 304, 140], act: 'castle', label: 'Lâu đài Giáng Sinh', ix: 3872, iy: 290, ir: 30 });
  ride('drop', { x: 4064, y: 16, w: 192, h: 352, sy: 352, solidBox: [4100, 270, 120, 82], ix: 4160, iy: 386, sign: [4160, 312] });
  ride('ship', { x: 4304, y: 16, w: 480, h: 352, sy: 352, solidBox: [4320, 150, 448, 202], ix: 4544, iy: 386, sign: [4544, 362] });
  ride('bounce', { x: 3016, y: 452, w: 184, h: 200, sy: 640, solidBox: [3020, 548, 176, 92], ix: 3108, iy: 668, sign: [3108, 470] });
  ride('swing', { x: 3408, y: 416, w: 432, h: 272, sy: 672, solidBox: [3496, 452, 256, 220], ix: 3624, iy: 706, sign: [3624, 664] });
  ride('train', { x: 3904, y: 416, w: 352, h: 272, sy: 430, solidBox: [3908, 424, 344, 258], ix: 4080, iy: 708, ir: 30, sign: [4080, 682] });
  ride('bumper', { x: 4304, y: 416, w: 480, h: 272, sy: 672, solidBox: [4320, 430, 448, 244], ix: 4544, iy: 706, sign: [4544, 690] });
  ride('ice', { x: 2976, y: 736, w: 384, h: 224, sy: 952, solidBox: [3000, 790, 336, 160], ix: 3168, iy: 978, sign: [3168, 820] });
  ride('octo', { x: 3408, y: 736, w: 432, h: 224, sy: 948, solidBox: [3500, 770, 248, 178], ix: 3624, iy: 978, sign: [3624, 942] });
  ride('cups', { x: 3904, y: 736, w: 352, h: 224, sy: 948, solidBox: [3920, 766, 320, 182], ix: 4080, iy: 978, sign: [4080, 942] });
  ride('tube', { x: 4304, y: 736, w: 480, h: 224, sy: 948, solidBox: [4316, 740, 456, 208], ix: 4544, iy: 978, sign: [4544, 944] });
  // cây thông ánh sáng giữa quảng trường (vòng tàu hỏa chạy quanh)
  addProp({ k: 'xtree', id: 'pkTree', x: 4048, y: 470, w: 64, h: 100, sy: 570, noSolid: true });
  // biển cổng, bản đồ công viên, tượng kẹp hạt dẻ hai bên cổng
  PK.sign = addProp({ k: 'pkSign', id: 'pkSign', x: 3018, y: 300, w: 120, h: 60, sy: 362, solidBox: [3026, 354, 6, 4] });
  PK.map = addProp({ k: 'pkMap', id: 'pkMap', x: 3008, y: 418, w: 40, h: 34, sy: 452, solidBox: [3010, 440, 36, 12], act: 'parkMap', label: 'Bản đồ công viên · vé trọn ngày', ix: 3028, iy: 462, ir: 22 });
  for (const y of [350, 436]) addProp({ k: 'bigNutcracker', x: 2990, y: y - 58, w: 20, h: 58, sy: y, solidBox: [2992, y - 8, 16, 8] });
  // xe bán đồ ăn
  [['popcorn', 3240, 470], ['cotton', 3296, 560], ['churros', 3250, 630], ['candyapple', 3770, 300], ['cocoa', 3990, 300], ['popcorn', 3800, 660], ['cotton', 3300, 768]].forEach(([item, x, y], i) => {
    PK.carts.push(addProp({ k: 'pkCart', id: 'pkCart' + i, item, x: x - 18, y: y - 34, w: 36, h: 34, sy: y, solidBox: [x - 16, y - 10, 32, 10], act: 'pkCart', label: 'Xe ' + XITEMS[item].name.toLowerCase(), ix: x, iy: y + 14, ir: 20 }));
  });
  // ghế, đèn, cây thông nhỏ dọc lối đi
  const lamp = (x, y) => addProp({ k: 'lamppost', x, y, w: 16, h: 14, solidBox: [x + 5, y + 8, 6, 6], light: true });
  const top = l => [l.x + 8, l.y - 26];
  const row = pts => { const L = pts.map(([x, y]) => lamp(x, y)); for (let i = 1; i < L.length; i++) GARLANDS.push([top(L[i - 1]), top(L[i])]); };
  row([[3240, 418], [3330, 418]]); row([[3420, 418], [3560, 418], [3700, 418], [3816, 418]]); row([[4300, 418], [4440, 418], [4580, 418], [4720, 418]]);
  row([[3240, 738], [3330, 738]]); row([[3420, 738], [3560, 738], [3700, 738], [3816, 738]]); row([[4300, 738], [4440, 738], [4580, 738], [4720, 738]]); row([[3920, 738], [4236, 738]]);
  row([[3340, 470], [3340, 590], [3340, 800], [3340, 900]]); row([[3826, 470], [3826, 590]]); row([[4308, 140], [4308, 250]]);
  for (const [x, y] of [[3236, 652], [3416, 940], [3766, 940], [3696, 300], [4040, 300], [3420, 760]]) addProp({ k: 'bench', x, y, w: 32, h: 12, act: 'restbench', label: 'Ngồi nghỉ', ir: 18 });
  for (const [x, y] of [[3230, 590], [3262, 510], [3770, 590], [3780, 474], [3762, 776], [3792, 870], [3426, 860], [3196, 744]]) addProp({ k: 'pine', x, y, w: 26, h: 34, sy: y + 32, solidBox: [x + 9, y + 26, 8, 8] });
}

/* ================================================================ HÌNH VẼ + VỊ TRÍ GHẾ */
const RIDE_GEO = {};

/* ---------- 1. Tàu lượn: đường ray spline khép kín, tốc độ theo độ cao ---------- */
const COASTER = (() => {
  const pts = [[70, 318, 0], [180, 318, 0], [290, 316, 0], [380, 308, 46], [452, 300, 122], [520, 292, 10], [590, 272, 16], [640, 212, 52], [638, 122, 70], [600, 66, 40],
    [500, 52, 98], [400, 48, 28], [300, 54, 86], [200, 62, 24], [110, 80, 52], [44, 150, 30], [38, 240, 10], [50, 300, 0]];
  const N = 80, L = pts.length, smp = [];
  for (let i = 0; i < L; i++) {
    const p0 = pts[(i - 1 + L) % L], p1 = pts[i], p2 = pts[(i + 1) % L], p3 = pts[(i + 2) % L];
    for (let k = 0; k < N; k++) {
      const t = k / N, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      smp.push({ x: f(0), gy: f(1), h: Math.max(0, f(2)), lift: i >= 2 && i < 4, slow: i === 0 || i === L - 1 });
    }
  }
  const M = smp.length; let cum = 0, tm = 0;
  for (let i = 0; i < M; i++) {
    const a = smp[i], b = smp[(i + 1) % M], ds = Math.hypot(b.x - a.x, b.gy - a.gy, b.h - a.h);
    let v = a.lift ? 36 : pkClamp(Math.sqrt(900 + 2 * 58 * (122 - a.h)), 30, 150); if (a.slow) v = Math.min(v, 46);
    a.s = cum; a.t = tm; cum += ds; tm += ds / v;
  }
  return { smp, M, len: cum, T: tm };
})();
RIDE.coaster.run = Math.ceil(COASTER.T);
function coasterAt(sArc) {   // điểm trên ray theo quãng đường
  const C = COASTER, s = ((sArc % C.len) + C.len) % C.len; let lo = 0, hi = C.M - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (C.smp[m].s <= s) lo = m; else hi = m - 1; }
  const a = C.smp[lo], b = C.smp[(lo + 1) % C.M], f = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0;
  return { x: a.x + (b.x - a.x) * f, gy: a.gy + (b.gy - a.gy) * f, h: a.h + (b.h - a.h) * f, dx: b.x - a.x, dy: (b.gy - b.h) - (a.gy - a.h) };
}
function coasterHead(t) {
  const rc = rideClock('coaster', t), C = COASTER;
  if (!rc.run) return 0;
  let lo = 0, hi = C.M - 1; const u = Math.min(rc.u, C.T - .001);
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (C.smp[m].t <= u) lo = m; else hi = m - 1; }
  const a = C.smp[lo], b = C.smp[(lo + 1) % C.M], tb = lo + 1 < C.M ? b.t : C.T, f = tb > a.t ? (u - a.t) / (tb - a.t) : 0;
  return a.s + ((lo + 1 < C.M ? b.s : C.len) - a.s) * f;
}
const COASTER_STATION = 150;   // vị trí đầu tàu khi đậu ở ga (quãng đường)
RIDE_GEO.coaster = (p, i, t) => {
  const car = i >> 1, seat = i & 1, q = coasterAt(COASTER_STATION + coasterHead(t) - car * 17 - seat * 7);
  const dir = Math.abs(q.dx) >= Math.abs(q.dy) * .6 ? (q.dx < 0 ? 'left' : 'right') : (q.dy < 0 ? 'up' : 'down');
  return { x: p.x + q.x, y: p.y + q.gy - q.h + 2, dir, sort: q.gy };
};
DRAW.pk_coaster = (g, p, t0, S) => {
  const t = pkTime(S, t0);
  const C = COASTER, night = S && S.night > .2;
  blit(g, pkFlat('pkCoaster', 672, 352, g2 => {
    const P = pp(g2);
    // nền tuyết và hàng rào
    for (let i = 0; i < 260; i++) { const r = mulberry(i * 7 + 3); P('#eef4fa', r() * 668 | 0, 10 + r() * 330 | 0, 3 + (r() * 6 | 0), 1); }
    pkFence(P, 2, 8, 669, 345, [150, 210]);
    // núi tuyết và rừng thông giữa vòng ray
    for (let yy = 0; yy < 150; yy++) { const hw = Math.round(30 + yy * 1.25 + Math.sin(yy * .3) * 3), cx = 330 + Math.round(Math.sin(yy * .05) * 6); P(yy < 40 ? '#f4f8fc' : yy < 70 ? '#dce6f0' : '#9aa8b8', cx - hw, 120 + yy, hw * 2, 1); P(yy < 40 ? '#ffffff' : '#c0ccd8', cx - hw, 120 + yy, Math.max(2, hw * .35 | 0), 1); P('#7a8898', cx + hw - 8, 120 + yy, 8, 1); }
    for (let yy = 0; yy < 40; yy++) { const hw = Math.round(yy * .8); P('#ffffff', 330 - hw, 80 + yy, hw * 2, 1); P('#dce6f0', 330 + hw - 3, 80 + yy, 3, 1); }
    for (let i = 0; i < 26; i++) { const r = mulberry(i * 5 + 77), x = 120 + r() * 420 | 0, y = 240 + r() * 50 | 0; for (let k = 0; k < 14; k++) P(k % 4 < 2 ? '#2c6230' : '#3b7a3a', x - (k >> 1), y + k, k + 1, 1); P('#f4f8fc', x - 1, y, 3, 2); P('#5a3a1a', x, y + 14, 2, 3); }
    // bóng ray trên mặt đất
    for (let i = 0; i < C.M; i += 2) { const a = C.smp[i]; if (a.h > 3) P('rgba(30,40,60,.16)', a.x - 1 | 0, a.gy + 1 | 0, 3, 1); }
    // cột đỡ + đoạn ray, sắp theo chiều sâu
    const items = [];
    for (let i = 0; i < C.M; i += 14) { const a = C.smp[i]; if (a.h > 6) items.push({ z: a.gy, f: () => { P('#7a7690', a.x - 1 | 0, a.gy - a.h | 0, 3, a.h | 0); P('#c8c4d8', a.x - 1 | 0, a.gy - a.h | 0, 1, a.h | 0); P('#4a4660', a.x - 2 | 0, a.gy - 1 | 0, 5, 2); for (let yy = 8; yy < a.h - 4; yy += 14) P('#9894ac', a.x - 3 | 0, a.gy - a.h + yy | 0, 7, 1); } }); }
    for (let i = 0; i < C.M; i++) { const a = C.smp[i]; items.push({ z: a.gy + .5, f: () => { const x = a.x | 0, y = a.gy - a.h | 0; P('#3a2e3a', x, y + 2, 2, 2); P(i % 5 ? '#d83a3a' : '#8a2a2a', x, y, 2, 2); P('#ff8a7a', x, y, 1, 1); } }); }
    items.sort((a, b) => a.z - b.z).forEach(o => o.f());
    // sân ga
    P('#8a6a4a', 100, 322, 160, 12); P('#a88a62', 100, 322, 160, 2); for (let x = 104; x < 260; x += 8) P('#6e5038', x, 324, 1, 10);
    P('#c8a070', 150, 334, 60, 6); P('#e8c890', 150, 334, 60, 1);
  }), p.x, p.y);
  // đoàn tàu 4 toa
  const R = pkRiders(S, 'coaster'), cars = [];
  for (let c = 0; c < 4; c++) {
    const q = coasterAt(COASTER_STATION + coasterHead(t) - c * 17 - 3.5), x = Math.round(p.x + q.x), y = Math.round(p.y + q.gy - q.h);
    cars.push({ z: q.gy, f: () => {
      const right = q.dx >= 0, col = ['#c8262c', '#2f6aa8', '#3f9a4a', '#e8a030'][c];
      for (let s = 1; s >= 0; s--) { const r = R[c * 2 + s]; if (r) pkRider(g, r.look, x + (right ? (s ? -4 : 3) : (s ? 4 : -3)), y + 2, q.dx < 0 ? 'left' : 'right'); }
      rect(g, OUTLINE, x - 9, y - 6, 18, 9); rect(g, col, x - 8, y - 5, 16, 7); rect(g, shade(col, .35), x - 8, y - 5, 16, 1); rect(g, '#ffd84a', x - 8, y - 1, 16, 1);
      rect(g, '#2b2b33', x - 6, y + 2, 3, 2); rect(g, '#2b2b33', x + 3, y + 2, 3, 2);
      if (c === 0) { rect(g, '#ffd84a', x + (right ? 7 : -9), y - 4, 2, 2); }
    } });
  }
  cars.sort((a, b) => a.z - b.z).forEach(o => o.f());
  // mái ga (che tàu khi đậu)
  blit(g, cachedSprite('pkStation', 160, 40, g2 => {
    const P = pp(g2);
    for (let x = 0; x < 160; x++) P(((x >> 3) & 1) ? '#f7f3ea' : '#2f6aa8', x, 6, 1, 12);
    P('#1f4a78', 0, 18, 160, 3); for (let x = 2; x < 160; x += 8) P('#f7f3ea', x, 21, 4, 3);
    for (const x of [4, 152]) { P('#6e4426', x, 22, 4, 18); P('#8a5a32', x, 22, 1, 18); }
    P('#ffd84a', 72, 0, 16, 6); P('#c8262c', 74, 1, 12, 4);
  }), p.x + 100, p.y + 280);
  if (night || (S && S.xm && S.xm.on)) pkBulbs(g, Array.from({ length: 26 }, (_, i) => [p.x + 102 + i * 6, p.y + 302]), t, true);
};

/* ---------- 2. Tháp rơi ---------- */
function dropHeight(u) {
  if (u < 1.5) return 0;
  if (u < 9.5) return 232 * easeIO((u - 1.5) / 8);
  if (u < 12.5) return 232;
  if (u < 13.7) { const k = (u - 12.5) / 1.2; return 232 * (1 - k * k); }
  if (u < 14.4) return Math.sin((u - 13.7) / .7 * Math.PI) * 6;
  return 0;
}
RIDE_GEO.drop = (p, i, t) => {
  const rc = rideClock('drop', t), h = rc.run ? dropHeight(rc.u) : 0;
  return { x: p.x + 71 + i * 10, y: p.y + 318 - h, dir: 'down', sort: 0 };
};
DRAW.pk_drop = (g, p, t0, S) => {
  const t = pkTime(S, t0);
  const cx = p.x + 96, base = p.y + 318;
  blit(g, pkFlat('pkDrop', 192, 352, g2 => {
    const P = pp(g2);
    pkFence(P, 30, 252, 162, 340, [86, 108]);
    P('#5a5668', 60, 300, 72, 22); P('#7a7690', 60, 300, 72, 2);           // bệ
    for (let y = 30; y < 306; y++) { P('#c8c4d8', 88, y, 2, 1); P('#8a86a0', 102, y, 2, 1); if (y % 10 === 0) { P('#a8a4bc', 88, y, 16, 1); } if (y % 20 === 0) { for (let k = 0; k < 14; k++) P('#9894ac', 89 + k, y + (k >> 1), 1, 1); } }
    P('#2f6aa8', 76, 6, 40, 26); P('#4a8ad8', 76, 6, 40, 3); P('#1f4a78', 76, 28, 40, 4);   // đỉnh tháp
    P('#ffd84a', 92, 0, 8, 6); P('#fff3b0', 94, 0, 2, 4);
    for (let k = 0; k < 5; k++) P('#ffd84a', 80 + k * 8, 14, 3, 3);
  }), p.x, p.y);
  const rc = rideClock('drop', t), h = rc.run ? dropHeight(rc.u) : 0, cy = base - h, R = pkRiders(S, 'drop');
  // vòng ghế
  rect(g, OUTLINE, cx - 34, cy - 30, 68, 10); rect(g, '#c8262c', cx - 33, cy - 29, 66, 8); rect(g, '#ff6a5a', cx - 33, cy - 29, 66, 1);
  for (let i = 0; i < 6; i++) { const x = p.x + 71 + i * 10; rect(g, '#2b2b33', x - 4, cy - 22, 8, 10); if (R[i]) pkRider(g, R[i].look, x, cy, 'down'); rect(g, '#ffd84a', x - 4, cy - 14, 8, 2); }
  rect(g, '#3a3450', cx - 34, cy - 4, 68, 3);
  for (let i = 0; i < 12; i++) bulb(g, cx - 32 + i * 6, cy - 27, i, t, true);
  // đèn đỉnh tháp
  for (let i = 0; i < 6; i++) bulb(g, p.x + 78 + i * 7, p.y + 34, i, t, true);
};

/* ---------- 3. Thuyền lắc ---------- */
function shipAngle(u) {
  const A = u < 12 ? 1.05 * u / 12 : u < 18 ? 1.05 : u < 26 ? 1.05 * (26 - u) / 8 : 0;
  return A * Math.sin(u / 4.4 * Math.PI * 2);
}
const SHIP_PIV = [240, 136], SHIP_L = 150;
RIDE_GEO.ship = (p, i, t) => {
  const rc = rideClock('ship', t), a = rc.run ? shipAngle(rc.u) : 0, bx = p.x + SHIP_PIV[0] + Math.sin(a) * SHIP_L, by = p.y + SHIP_PIV[1] + Math.cos(a) * SHIP_L;
  const lx = -56 + i * 16, ly = -6, c = Math.cos(a), s = Math.sin(a);
  return { x: bx + lx * c - ly * s, y: by + lx * s + ly * c, dir: 'down', sort: 0 };
};
DRAW.pk_ship = (g, p, t0, S) => {
  const t = pkTime(S, t0);
  const px = p.x + SHIP_PIV[0], py = p.y + SHIP_PIV[1];
  blit(g, pkFlat('pkShipBase', 480, 352, g2 => {
    const P = pp(g2);
    pkFence(P, 14, 140, 466, 344, [228, 252]);
    P('#5a5668', 60, 316, 360, 16); P('#7a7690', 60, 316, 360, 2);
    for (const sx of [-1, 1]) for (let i = 0; i <= 180; i++) { const x = 240 + sx * (8 + i * .7), y = 136 + i; P('#3a3450', x - 2 | 0, y, 5, 1); P('#7a7690', x | 0, y, 1, 1); if (i % 30 === 0 && i) P('#5a5668', 240 - Math.abs(x - 240) | 0, y, Math.abs(x - 240) * 2 | 0, 2); }
  }), p.x, p.y);
  const rc = rideClock('ship', t), a = rc.run ? shipAngle(rc.u) : 0, bx = px + Math.sin(a) * SHIP_L, by = py + Math.cos(a) * SHIP_L, R = pkRiders(S, 'ship');
  // tay đòn
  for (const off of [-40, 40]) { const ex = bx + off * Math.cos(a), ey = by + off * Math.sin(a), n = 60; for (let k = 0; k <= n; k++) rect(g, k % 2 ? '#c8c4d8' : '#7a7690', px + (ex - px) * k / n, py + (ey - py) * k / n, 2, 2); }
  g.save(); g.translate(Math.round(bx), Math.round(by)); g.rotate(a);
  g.drawImage(cachedSprite('pkShipBack', 150, 20, g2 => { const P = pp(g2); P('#6e4426', 4, 8, 142, 10); P('#8a5a32', 4, 8, 142, 2); for (let x = 8; x < 144; x += 8) P('#4a2e18', x, 2, 2, 8); P('#8a5a32', 4, 2, 142, 2); }), -76, -22);
  for (let i = 0; i < 8; i++) if (R[i]) { const sp = getSprite(R[i].look, 'down', 0, 'sit'); g.drawImage(sp, -56 + i * 16 - (sp.width >> 1), -6 - sp.height); }
  g.drawImage(cachedSprite('pkShipHull', 160, 40, g2 => {
    const P = pp(g2);
    for (let y = 0; y < 30; y++) { const ins = Math.round(Math.pow(y / 30, 2) * 34); P(y < 4 ? '#c8a070' : '#8a3a2a', ins, y, 160 - ins * 2, 1); if (y > 4) P('#a84a36', ins, y, 160 - ins * 2, 1 + (y % 6 === 0 ? 0 : 0)); if (y % 7 === 5) P('#6e2a20', ins, y, 160 - ins * 2, 1); }
    P('#ffd84a', 6, 4, 148, 2); for (let x = 20; x < 140; x += 20) { P('#1a1420', x, 10, 6, 6); P('#ffd84a', x + 1, 11, 4, 4); }
    P('#f7f3ea', 0, 0, 10, 4); P('#f7f3ea', 150, 0, 10, 4);
    P('#e8e4dc', 70, 30, 20, 10); P('#c8262c', 74, 33, 12, 4);
  }), -81, -9);
  g.restore();
  disc(g, '#2b2b33', px, py, 5); disc(g, '#ffd84a', px, py, 2);
};

/* ---------- 4. Đu dây xoay ---------- */
function spinPhase(u, run, up, down, w) {   // góc quay tích luỹ và mức xoay 0..1 (tăng tốc, giữ, giảm tốc)
  const hold = run - up - down;
  if (u < up) return { a: w * u * u / (2 * up), s: u / up };
  if (u < up + hold) return { a: w * up / 2 + w * (u - up), s: 1 };
  const k = Math.min(down, u - up - hold); return { a: w * up / 2 + w * hold + w * (k - k * k / (2 * down)), s: 1 - k / down };
}
RIDE_GEO.swing = (p, i, t) => {
  const rc = rideClock('swing', t), sp = rc.run ? spinPhase(rc.u, 26, 6, 6, 1.5) : { a: 0, s: 0 }, cx = p.x + 216, top = p.y + 120;
  const a = sp.a + i / 12 * Math.PI * 2, r = 30 + 52 * sp.s, drop = 66 - 26 * sp.s;
  return { x: cx + Math.cos(a) * r, y: top + 22 + drop + Math.sin(a) * r * .34 + 6, dir: 'down', sort: Math.sin(a) };
};
DRAW.pk_swing = (g, p, t0, S) => {
  const t = pkTime(S, t0);
  const cx = p.x + 216, top = p.y + 120, base = p.y + 252, R = pkRiders(S, 'swing');
  blit(g, pkFlat('pkSwingBase', 432, 272, g2 => { const P = pp(g2); pkFence(P, 88, 46, 344, 254, [204, 228]); for (let a = 0; a < 6.283; a += .02) P('#c8c0b0', 216 + Math.cos(a) * 110 | 0, 236 + Math.sin(a) * 18 | 0, 2, 2); P('#a8a090', 186, 240, 60, 10); }), p.x, p.y);
  const rc = rideClock('swing', t), sp = rc.run ? spinPhase(rc.u, 26, 6, 6, 1.5) : { a: 0, s: 0 };
  const chairs = [];
  for (let i = 0; i < 12; i++) {
    const q = RIDE_GEO.swing(p, i, t), a = sp.a + i / 12 * Math.PI * 2, tx = cx + Math.cos(a) * 46, ty = top + 18 + Math.sin(a) * 46 * .34;
    chairs.push({ z: q.sort, f: () => {
      g.fillStyle = '#9894ac'; const n = 20; for (let k = 0; k <= n; k++) g.fillRect(Math.round(tx + (q.x - tx) * k / n), Math.round(ty + (q.y - 14 - ty) * k / n), 1, 1);
      if (R[i]) pkRider(g, R[i].look, q.x, q.y, 'down');
      rect(g, OUTLINE, q.x - 5, q.y - 12, 10, 4); rect(g, ['#c8262c', '#2f6aa8', '#ffd84a', '#3f9a4a'][i % 4], q.x - 4, q.y - 11, 8, 2);
    } });
  }
  chairs.filter(c => c.z < 0).sort((a, b) => a.z - b.z).forEach(c => c.f());
  // cột giữa
  rect(g, OUTLINE, cx - 6, top + 10, 12, base - top - 8); rect(g, '#e8e4f4', cx - 5, top + 10, 10, base - top - 10); rect(g, '#a8a4bc', cx + 2, top + 10, 3, base - top - 10);
  for (let y = top + 20; y < base; y += 14) rect(g, '#c8262c', cx - 5, y, 10, 3);
  // mái xoay
  const ang = sp.a;
  for (let yy = 0; yy < 22; yy++) { const hw = 8 + yy * 2.4 | 0; for (let xx = -hw; xx < hw; xx++) { const seg = ((Math.atan2(yy * 2.2, xx) + ang) / (Math.PI / 6) | 0) & 1; rect(g, seg ? '#f7f3ea' : '#2f6aa8', cx + xx, top - 8 + yy, 1, 1); } }
  rect(g, '#1f4a78', cx - 62, top + 13, 124, 4);
  for (let i = 0; i < 20; i++) bulb(g, cx - 60 + i * 6, top + 14, i, t, true);
  rect(g, '#ffd84a', cx - 3, top - 16, 6, 8); rect(g, '#fff3b0', cx - 2, top - 16, 1, 6);
  chairs.filter(c => c.z >= 0).sort((a, b) => a.z - b.z).forEach(c => c.f());
};

/* ---------- 5. Xe điện đụng (mô phỏng va chạm; người chơi tự lái) ---------- */
const BUMP_A = { x: 40, y: 34, w: 400, h: 214 };
function bumperState(S, p) {
  const B = S.park.bump = S.park.bump || { cars: Array.from({ length: 10 }, (_, i) => ({ x: 0, y: 0, vx: 0, vy: 0, a: Math.random() * 6, park: true })), was: false };
  return B;
}
function bumperStep(S, p, dt, t, input) {
  const B = bumperState(S, p), rc = rideClock('bumper', t), A = BUMP_A;
  if (!rc.run) {   // xếp xe vào hàng cho khách lên
    B.cars.forEach((c, i) => { c.x = A.x + 26 + i * 38; c.y = A.y + A.h - 18; c.vx = c.vy = 0; c.a = -Math.PI / 2; });
    B.was = false; return;
  }
  B.was = true;
  const R = S.park.r.bumper || [];
  for (let i = 0; i < B.cars.length; i++) {
    const c = B.cars[i], r = R[i];
    let ax = 0, ay = 0;
    if (r && r.me && input) { ax = input[0]; ay = input[1]; }
    else if (r && r.peer) { /* xe của người chơi khác: chạy như khách */ c.a += (Math.random() - .5) * dt * 2; ax = Math.cos(c.a); ay = Math.sin(c.a); }
    else if (r) { c.a += (Math.random() - .5) * dt * 3; ax = Math.cos(c.a) * .8; ay = Math.sin(c.a) * .8; }
    c.vx += ax * 160 * dt; c.vy += ay * 160 * dt;
    const sp = Math.hypot(c.vx, c.vy), mx = 70; if (sp > mx) { c.vx *= mx / sp; c.vy *= mx / sp; }
    c.vx *= 1 - dt * 1.2; c.vy *= 1 - dt * 1.2;
    c.x += c.vx * dt; c.y += c.vy * dt;
    if (c.x < A.x + 10) { c.x = A.x + 10; c.vx = Math.abs(c.vx) * .8; c.a = Math.random() * 2 - 1; c.hit = .2; }
    if (c.x > A.x + A.w - 10) { c.x = A.x + A.w - 10; c.vx = -Math.abs(c.vx) * .8; c.a = Math.PI + Math.random() * 2 - 1; c.hit = .2; }
    if (c.y < A.y + 10) { c.y = A.y + 10; c.vy = Math.abs(c.vy) * .8; c.a = Math.PI / 2 + Math.random() - .5; c.hit = .2; }
    if (c.y > A.y + A.h - 8) { c.y = A.y + A.h - 8; c.vy = -Math.abs(c.vy) * .8; c.a = -Math.PI / 2 + Math.random() - .5; c.hit = .2; }
    if (Math.hypot(c.vx, c.vy) > 4) c.face = Math.atan2(c.vy, c.vx);
    if (c.hit > 0) c.hit -= dt;
  }
  for (let i = 0; i < B.cars.length; i++) for (let j = i + 1; j < B.cars.length; j++) {
    const a = B.cars[i], b = B.cars[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d < 16 && d > .01) {
      const nx = dx / d, ny = dy / d, push = (16 - d) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) { a.vx += rel * nx; a.vy += rel * ny; b.vx -= rel * nx; b.vy -= rel * ny; a.hit = b.hit = .25; B.bonk = (B.bonk || 0) + 1; B.bonkAt = [p.x + (a.x + b.x) / 2, p.y + (a.y + b.y) / 2, i, j]; }
    }
  }
}
RIDE_GEO.bumper = (p, i, t, S) => {
  const B = S && S.park && S.park.bump, c = B && B.cars[i];
  if (!c) return { x: p.x + BUMP_A.x + 26 + i * 38, y: p.y + BUMP_A.y + BUMP_A.h - 14, dir: 'up' };
  const f = c.face || -Math.PI / 2, dir = Math.abs(Math.cos(f)) > Math.abs(Math.sin(f)) ? (Math.cos(f) < 0 ? 'left' : 'right') : (Math.sin(f) < 0 ? 'up' : 'down');
  return { x: p.x + c.x, y: p.y + c.y + 4, dir };
};
DRAW.pk_bumper = (g, p, t0, S) => {
  const t = pkTime(S, t0);
  const A = BUMP_A;
  blit(g, pkFlat('pkBumper', 480, 272, g2 => {
    const P = pp(g2);
    P('#2a2438', A.x - 8, A.y - 8, A.w + 16, A.h + 16);
    for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x += 1) if (((x >> 4) + (y >> 4)) & 1) P('#3a3450', A.x + x, A.y + y, 1, 1); else P('#332c44', A.x + x, A.y + y, 1, 1);
    for (let i = 0; i < 60; i++) { const r = mulberry(i * 11 + 5); P('#ffd84a', A.x + r() * A.w | 0, A.y + r() * A.h | 0, 1, 1); }
    // tường cao su
    P('#ffd84a', A.x - 8, A.y - 8, A.w + 16, 3); P('#ffd84a', A.x - 8, A.y + A.h + 5, A.w + 16, 3);
    for (let x = A.x - 8; x < A.x + A.w + 8; x += 12) { P('#1a1420', x, A.y - 8, 6, 3); P('#1a1420', x, A.y + A.h + 5, 6, 3); }
    P('#c8262c', A.x - 8, A.y - 5, 3, A.h + 10); P('#c8262c', A.x + A.w + 5, A.y - 5, 3, A.h + 10);
    // mái hiên phía sau có cột
    for (let x = 0; x < 480; x++) P(((x >> 4) & 1) ? '#f7f3ea' : '#c8262c', x, 4, 1, 16);
    P('#8a1e22', 0, 20, 480, 3); for (let x = 4; x < 480; x += 16) { P('#c8262c', x, 23, 8, 4); P('#f7f3ea', x + 8, 23, 8, 4); }
    for (const x of [12, 460]) { P('#5a5668', x, 26, 6, 236); P('#7a7690', x, 26, 2, 236); }
  }), p.x, p.y);
  const B = S && S.park && S.park.bump, R = pkRiders(S, 'bumper'), list = [];
  for (let i = 0; i < 10; i++) {
    const c = B ? B.cars[i] : { x: A.x + 26 + i * 38, y: A.y + A.h - 18 }, x = Math.round(p.x + c.x), y = Math.round(p.y + c.y), col = ['#c8262c', '#2f6aa8', '#3f9a4a', '#e8a030', '#9a6ad8', '#e88fb4', '#2f8a9a', '#ffd84a', '#f7f3ea', '#ff7a3a'][i];
    list.push({ z: y, f: () => {
      rect(g, '#1a1420', x - 10, y - 4, 20, 10); rect(g, '#3a3a40', x - 10, y + 3, 20, 3);
      rect(g, col, x - 9, y - 3, 18, 7); rect(g, shade(col, .35), x - 9, y - 3, 18, 1);
      const r = R[i]; if (r) { const sp = getSprite(r.look, RIDE_GEO.bumper(p, i, t, S).dir, 0, 'sit'); g.save(); g.beginPath(); g.rect(x - 10, y - 30, 20, 30); g.clip(); g.drawImage(sp, x - (sp.width >> 1), y + 6 - sp.height); g.restore(); }
      rect(g, shade(col, -.3), x - 9, y + 1, 18, 3);
      rect(g, '#7a7690', x + 4, y - 26, 1, 24);
      if (c.hit > 0 || Math.random() < .02) { rect(g, '#fff3b0', x + 2, y - 28, 5, 2); rect(g, '#9fd2ee', x + 3, y - 29, 3, 1); }
    } });
  }
  list.sort((a, b) => a.z - b.z).forEach(o => o.f());
  for (let i = 0; i < 40; i++) bulb(g, p.x + 4 + i * 12, p.y + 22, i, t, true);
};

/* ---------- 6. Tách trà xoay ---------- */
RIDE_GEO.cups = (p, i, t) => {
  const rc = rideClock('cups', t), sp = rc.run ? spinPhase(rc.u, 24, 4, 5, .6) : { a: 0, s: 0 }, cx = p.x + 176, cy = p.y + 118;
  const k = i >> 1, a = sp.a + k / 6 * Math.PI * 2, ux = cx + Math.cos(a) * 96, uy = cy + Math.sin(a) * 42;
  const b = sp.a * (k % 2 ? 4 : -4.6) + (i & 1) * Math.PI;
  return { x: ux + Math.cos(b) * 5, y: uy + Math.sin(b) * 2 + 3, dir: Math.sin(b) > 0 ? 'up' : 'down', sort: uy, cup: [ux, uy, k] };
};
DRAW.pk_cups = (g, p, t0, S) => {
  const t = pkTime(S, t0);
  const cx = p.x + 176, cy = p.y + 118, R = pkRiders(S, 'cups');
  blit(g, pkFlat('pkCupsBase', 352, 224, g2 => {
    const P = pp(g2);
    pkFence(P, 14, 28, 338, 212, [164, 188]);
    for (let yy = -66; yy <= 66; yy++) { const hw = Math.round(158 * Math.sqrt(1 - (yy / 66) * (yy / 66))); P(yy < 60 ? '#e8d8f0' : '#a890b8', 176 - hw, 118 + yy * .74 | 0, hw * 2, 1); }
    for (let a = 0; a < 6.283; a += .01) P(((a * 8 | 0) & 1) ? '#c78bff' : '#ffffff', 176 + Math.cos(a) * 150 | 0, 118 + Math.sin(a) * 46 | 0, 2, 1);
    // ấm trà ở giữa
    P('#f7f3ea', 160, 92, 32, 24); P('#ffffff', 160, 92, 32, 3); P('#c78bff', 160, 104, 32, 3); P('#f7f3ea', 192, 98, 10, 4); P('#f7f3ea', 150, 96, 10, 10); P('#e8e0f0', 152, 98, 6, 6); P('#c78bff', 172, 86, 8, 6); P('#ffd84a', 174, 82, 4, 4);
  }), p.x, p.y);
  const rc = rideClock('cups', t), sp = rc.run ? spinPhase(rc.u, 24, 4, 5, .6) : { a: 0, s: 0 }, cups = [];
  for (let k = 0; k < 6; k++) {
    const a = sp.a + k / 6 * Math.PI * 2, ux = Math.round(cx + Math.cos(a) * 96), uy = Math.round(cy + Math.sin(a) * 42), col = ['#e88fb4', '#5c8fd6', '#ffd84a', '#5be08a', '#c78bff', '#ff8a5a'][k];
    cups.push({ z: uy, f: () => {
      disc(g, OUTLINE, ux, uy + 4, 15, 1); disc(g, '#f7f3ea', ux, uy + 4, 14, 1);   // đĩa lót
      rect(g, OUTLINE, ux - 12, uy - 9, 24, 14); rect(g, col, ux - 11, uy - 8, 22, 12);
      const seats = [k * 2, k * 2 + 1].map(i => ({ i, q: RIDE_GEO.cups(p, i, t) })).sort((a, b) => a.q.y - b.q.y);
      for (const s of seats) if (R[s.i]) { const sprt = getSprite(R[s.i].look, s.q.dir, 0, 'sit'); g.save(); g.beginPath(); g.rect(ux - 14, uy - 40, 28, 36); g.clip(); g.drawImage(sprt, Math.round(s.q.x - sprt.width / 2), Math.round(s.q.y + 2 - sprt.height)); g.restore(); }
      rect(g, shade(col, .35), ux - 11, uy - 8, 22, 2); rect(g, shade(col, -.25), ux - 11, uy - 1, 22, 5);
      for (let d = 0; d < 4; d++) rect(g, '#ffffff', ux - 8 + d * 5, uy - 4, 2, 2);
      rect(g, OUTLINE, ux + 11, uy - 6, 5, 7); rect(g, col, ux + 12, uy - 5, 3, 5);
    } });
  }
  cups.sort((a, b) => a.z - b.z).forEach(o => o.f());
};

/* ---------- 7. Bạch tuộc ---------- */
RIDE_GEO.octo = (p, i, t) => {
  const rc = rideClock('octo', t), sp = rc.run ? spinPhase(rc.u, 24, 4, 5, 1) : { a: 0, s: 0 }, cx = p.x + 216, cy = p.y + 150;
  const k = i >> 1, a = sp.a + k / 6 * Math.PI * 2, h = rc.run ? 14 + 22 * sp.s * (.5 + .5 * Math.sin(rc.u * 1.7 + k * 1.05)) : 4;
  const ex = cx + Math.cos(a) * 92, ey = cy + Math.sin(a) * 40;
  return { x: ex + ((i & 1) ? 4 : -4), y: ey - h + 2, dir: 'down', sort: ey, end: [ex, ey, h, k] };
};
DRAW.pk_octo = (g, p, t0, S) => {
  const t = pkTime(S, t0);
  const cx = p.x + 216, cy = p.y + 150, R = pkRiders(S, 'octo');
  blit(g, pkFlat('pkOctoBase', 432, 224, g2 => { const P = pp(g2); pkFence(P, 90, 30, 342, 212, [204, 228]); for (let yy = -50; yy <= 50; yy++) { const hw = Math.round(118 * Math.sqrt(1 - (yy / 50) * (yy / 50))); P('#d8e4f0', 216 - hw, 150 + yy, hw * 2, 1); } for (let a = 0; a < 6.283; a += .012) P('#9fd2ee', 216 + Math.cos(a) * 112 | 0, 150 + Math.sin(a) * 47 | 0, 2, 1); }), p.x, p.y);
  const arms = [];
  for (let k = 0; k < 6; k++) {
    const q = RIDE_GEO.octo(p, k * 2, t), [ex, ey, h] = q.end;
    arms.push({ z: ey, f: () => {
      const n = 26; for (let j = 0; j <= n; j++) { const u = j / n, x = cx + (ex - cx) * u, y = cy - 34 + (ey - h - 6 - (cy - 34)) * u - Math.sin(u * Math.PI) * 14; rect(g, '#9a4ad8', x - 2, y - 2, 4, 4); if (j % 4 === 0) rect(g, '#e8b8ff', x - 1, y + 1, 2, 1); }
      for (const s of [1, 0]) { const r = R[k * 2 + s]; if (r) pkRider(g, r.look, ex + (s ? 4 : -4), ey - h + 2, 'down'); }
      rect(g, OUTLINE, ex - 10, ey - h - 6, 20, 10); rect(g, '#ffd84a', ex - 9, ey - h - 5, 18, 8); rect(g, '#fff3b0', ex - 9, ey - h - 5, 18, 1); rect(g, '#e8a030', ex - 9, ey - h, 18, 3);
      g.fillStyle = 'rgba(30,40,60,.18)'; g.fillRect(ex - 9, ey + 4, 18, 3);
    } });
  }
  arms.filter(a => a.z < cy).sort((a, b) => a.z - b.z).forEach(o => o.f());
  // đầu bạch tuộc dễ thương
  disc(g, OUTLINE, cx, cy - 46, 21); disc(g, '#9a4ad8', cx, cy - 46, 20); disc(g, '#b878f0', cx - 6, cy - 54, 8);
  rect(g, '#ffffff', cx - 10, cy - 46, 7, 7); rect(g, '#ffffff', cx + 3, cy - 46, 7, 7); rect(g, '#1a1420', cx - 7, cy - 44, 3, 4); rect(g, '#1a1420', cx + 6, cy - 44, 3, 4);
  rect(g, '#ff9ac0', cx - 14, cy - 37, 4, 2); rect(g, '#ff9ac0', cx + 10, cy - 37, 4, 2); rect(g, '#1a1420', cx - 3, cy - 36, 6, 1);
  rect(g, '#c8262c', cx - 8, cy - 70, 16, 6); rect(g, '#f7f3ea', cx - 9, cy - 65, 18, 3); rect(g, '#f7f3ea', cx + 6, cy - 74, 4, 4);   // mũ Noel
  rect(g, OUTLINE, cx - 6, cy - 28, 12, 30); rect(g, '#7a3ab8', cx - 5, cy - 28, 10, 30);
  arms.filter(a => a.z >= cy).sort((a, b) => a.z - b.z).forEach(o => o.f());
};

/* ---------- 8. Tàu hỏa quanh quảng trường ---------- */
const TRAIN_R = { x: 26, y: 26, w: 300, h: 222, r: 30 };
function trainAt(s) {   // điểm trên đường ray hình chữ nhật bo góc, đi ngược chiều kim đồng hồ từ ga (giữa cạnh dưới)
  const { x, y, w, h, r } = TRAIN_R, sw = w - 2 * r, sh = h - 2 * r, arc = Math.PI * r / 2, L = 2 * sw + 2 * sh + 4 * arc;
  let d = ((s % L) + L) % L;
  const seg = [[sw / 2, (q) => [x + w / 2 + q, y + h, 'right']], [arc, q => { const a = Math.PI / 2 - q / r; return [x + w - r + Math.cos(a) * r, y + h - r + Math.sin(a) * r, 'up']; }], [sh, q => [x + w, y + h - r - q, 'up']],
    [arc, q => { const a = -q / r; return [x + w - r + Math.cos(a) * r, y + r + Math.sin(a) * r, 'left']; }], [sw, q => [x + w - r - q, y, 'left']], [arc, q => { const a = -Math.PI / 2 - q / r; return [x + r + Math.cos(a) * r, y + r + Math.sin(a) * r, 'down']; }],
    [sh, q => [x, y + r + q, 'down']], [arc, q => { const a = Math.PI - q / r; return [x + r + Math.cos(a) * r, y + h - r + Math.sin(a) * r, 'right']; }], [sw / 2, q => [x + r + q, y + h, 'right']]];
  for (const [len, f] of seg) { if (d <= len) return f(d); d -= len; }
  return [x + w / 2, y + h, 'right'];
}
const TRAIN_LEN = (() => { const { w, h, r } = TRAIN_R; return 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * Math.PI * r; })();
function trainHead(t) { const rc = rideClock('train', t); return rc.run ? TRAIN_LEN * easeIO(rc.u / RIDE.train.run) : 0; }
RIDE_GEO.train = (p, i, t) => { const [x, y, dir] = trainAt(trainHead(t) - 24 - (i >> 1) * 20 - (i & 1) * 8); return { x: p.x + x, y: p.y + y + 2, dir, sort: y }; };
DRAW.pk_train = (g, p, t0, S) => {
  const t = pkTime(S, t0);
  blit(g, pkFlat('pkTrainTrack', 352, 272, g2 => {
    const P = pp(g2);
    for (let s = 0; s < TRAIN_LEN; s += 1) { const [x, y] = trainAt(s); P('#7a5a3a', x - 3 | 0, y - 1 | 0, 7, 3); }
    for (let s = 0; s < TRAIN_LEN; s += 1) { const [x, y, d] = trainAt(s); if (d === 'left' || d === 'right') { P('#9894ac', x | 0, y - 2 | 0, 1, 1); P('#9894ac', x | 0, y + 2 | 0, 1, 1); } else { P('#9894ac', x - 2 | 0, y | 0, 1, 1); P('#9894ac', x + 2 | 0, y | 0, 1, 1); } }
    // vườn hoa tuyết trong vòng ray, nhà ga
    for (let i = 0; i < 80; i++) { const r = mulberry(i * 13 + 1); P(r() < .5 ? '#ff9ac0' : '#f7f3ea', 50 + r() * 250 | 0, 50 + r() * 170 | 0, 2, 2); }
    P('#8a5a32', 140, 252, 72, 12); P('#a87a4a', 140, 252, 72, 2);
  }), p.x, p.y);
  const head = trainHead(t), R = pkRiders(S, 'train'), parts = [];
  for (let c = 0; c < 4; c++) {
    const [x0, y0, dir] = trainAt(head - c * 20), x = Math.round(p.x + x0), y = Math.round(p.y + y0);
    parts.push({ z: y, f: () => {
      if (c === 0) {   // đầu máy
        rect(g, OUTLINE, x - 9, y - 12, 18, 14); rect(g, '#c8262c', x - 8, y - 11, 16, 12); rect(g, '#1a1420', x - 8, y - 3, 16, 2);
        rect(g, '#2b2b33', x + (dir === 'left' ? -8 : 2), y - 18, 5, 7); rect(g, '#ffd84a', x - 6, y - 9, 4, 4);
        const sm = (t * 2) % 1; g.fillStyle = 'rgba(240,240,250,' + (.6 - sm * .5) + ')'; g.fillRect(x + (dir === 'left' ? -7 : 3), y - 22 - sm * 10, 4, 3);
        rect(g, '#8a5a32', x - 10, y - 14, 4, 4);   // gạc tuần lộc trang trí
      } else {
        const col = ['#2f6aa8', '#3f9a4a', '#e8a030'][c - 1];
        for (let s = 1; s >= 0; s--) { const r = R[(c - 1) * 2 + s]; if (r) { const q = RIDE_GEO.train(p, (c - 1) * 2 + s, t); pkRider(g, r.look, q.x, q.y, 'down'); } }
        rect(g, OUTLINE, x - 8, y - 6, 16, 8); rect(g, col, x - 7, y - 5, 14, 6); rect(g, shade(col, .35), x - 7, y - 5, 14, 1); rect(g, '#ffd84a', x - 7, y - 1, 14, 1);
      }
      rect(g, '#1a1420', x - 6, y + 1, 3, 2); rect(g, '#1a1420', x + 3, y + 1, 3, 2);
    } });
  }
  parts.sort((a, b) => a.z - b.z).forEach(o => o.f());
};

/* ---------- 9. Lâu đài băng (trò đi trong nhà: người chơi xem cảnh trên khung lớn) ---------- */
RIDE_GEO.ice = (p, i, t) => {
  const rc = rideClock('ice', t);
  if (rc.run && rc.u > 2.5 && rc.u < RIDE.ice.run - 2.5) return { x: p.x + 192, y: p.y + 160, dir: 'up', hide: true };
  const k = rc.run ? (rc.u < 2.5 ? rc.u / 2.5 : 0) : 0, x = p.x + 130 + (i >> 1) * 26 + (i & 1) * 8 + k * 50;
  return { x, y: p.y + 214 - k * 30, dir: 'up', hide: rc.run && rc.u < 2.5 && k > .8 };
};
DRAW.pk_ice = (g, p, t0, S) => {
  const t = pkTime(S, t0);
  const night = S && S.night > .2;
  blit(g, cachedSprite('pkIce', 384, 224, g2 => {
    const P = pp(g2);
    // thân lâu đài băng
    P('#bfe0f4', 40, 70, 304, 130); P('#dff0fa', 40, 70, 304, 6); P('#9fc8e4', 40, 190, 304, 10);
    for (let y = 80; y < 190; y += 12) for (let x = 44 + ((y / 12) & 1) * 10; x < 340; x += 20) P('#a8d0ea', x, y, 18, 1);
    for (const [x, w, h] of [[30, 44, 150], [150, 84, 190], [310, 44, 150], [96, 36, 120], [252, 36, 120]]) {
      P('#cfe8f8', x, 200 - h, w, h); P('#f0f8ff', x, 200 - h, 4, h); P('#9fc8e4', x + w - 4, 200 - h, 4, h);
      for (let k = 0; k < w; k += 8) P('#cfe8f8', x + k, 200 - h - 6, 5, 6);   // răng cưa
      for (let k = 0; k < 18; k++) P('#e8f4ff', x + w / 2 - k * .9 | 0, 200 - h - 6 - k * 1.6 | 0, k * 1.8 | 0, 2);   // mái nhọn
      P('#7ab8e0', x + w / 2 - 4 | 0, 200 - h + 20, 8, 14);
    }
    // cửa vào hình vòm
    for (let yy = 0; yy < 46; yy++) { const hw = yy < 16 ? Math.round(Math.sqrt(256 - (16 - yy) * (16 - yy)) * 1.4) : 22; P('#1f3a5a', 192 - hw, 154 + yy, hw * 2, 1); }
    for (let x = 160; x < 226; x += 6) P('#ffffff', x, 150, 3, 4);
    // nhũ băng
    for (let x = 42; x < 340; x += 7) P('#ffffff', x, 76, 2, 4 + (x * 7 % 5));
    // sân chờ
    P('#a8a4b8', 110, 204, 170, 16); P('#c8c4d8', 110, 204, 170, 2);
    pkFence(P, 16, 200, 368, 218, [104, 286]);
  }), p.x, p.y);
  // ánh sáng cửa sổ, cửa vào lung linh
  for (let i = 0; i < 12; i++) { const on = night || Math.sin(t * 2 + i) > 0; rect(g, on ? '#bfe8ff' : '#7ab8e0', p.x + 50 + i * 24, p.y + 110 + (i % 2) * 20, 6, 8); }
  for (let i = 0; i < 18; i++) bulb(g, p.x + 162 + i * 4, p.y + 152, i, t, true);
  // xe nhỏ chờ ở cửa
  const R = pkRiders(S, 'ice'), rc = rideClock('ice', t);
  for (let c = 0; c < 3; c++) {
    const q = RIDE_GEO.ice(p, c * 2, t); if (q.hide) continue;
    const x = Math.round(q.x + 4), y = Math.round(q.y);
    for (const s of [0, 1]) { const r = R[c * 2 + s]; if (r) pkRider(g, r.look, x - 4 + s * 8, y, 'up'); }
    rect(g, OUTLINE, x - 10, y - 6, 20, 8); rect(g, '#5c8fd6', x - 9, y - 5, 18, 6); rect(g, '#bfe8ff', x - 9, y - 5, 18, 1);
  }
};

/* ---------- 10. Đồi trượt phao ---------- */
RIDE_GEO.tube = (p, i, t) => {
  const rc = rideClock('tube', t), lane = i >> 1, k = rc.run ? Math.min(1, Math.pow(rc.u / (RIDE.tube.run * .8), 1.6)) : 0;
  const x = p.x + 108 + lane * 88 + (i & 1) * 12 - 6 + (rc.run ? Math.sin(rc.u * 3 + lane) * 6 * k : 0), y = p.y + 58 + k * 140;
  const dirs = ['down', 'right', 'up', 'left'];
  return { x, y: y + 4, dir: rc.run && k < 1 ? dirs[((rc.u * 4 + i) | 0) % 4] : 'down', sort: y };
};
DRAW.pk_tube = (g, p, t0, S) => {
  const t = pkTime(S, t0);
  blit(g, pkFlat('pkTube', 480, 224, g2 => {
    const P = pp(g2);
    pkFence(P, 8, 10, 470, 214, [214, 266]);
    for (let y = 30; y < 210; y++) { const k = (y - 30) / 180; P(k < .15 ? '#e8eef6' : '#f4f8fc', 70, y, 340, 1); P('#d0dce8', 70, y, 4, 1); P('#d0dce8', 406, y, 4, 1); }
    for (let l = 0; l <= 4; l++) for (let y = 40; y < 205; y += 2) P('#b8c8dc', 70 + l * 88 - (l === 4 ? 4 : 0), y, 3, 1);
    P('#8a6a4a', 70, 24, 340, 22); P('#a88a62', 70, 24, 340, 3); for (let x = 74; x < 410; x += 10) P('#6e5038', x, 27, 1, 19);
    // băng chuyền kéo phao lên (bên phải)
    for (let y = 40; y < 205; y += 3) { P('#5a5668', 420, y, 14, 2); P('#2b2b33', 420, y + 2, 14, 1); }
    P('#ff9ac0', 66, 200, 348, 6);
    for (const x of [90, 380]) { P('#2c6230', x, 4, 14, 22); P('#3b7a3a', x + 2, 6, 6, 16); }
  }), p.x, p.y);
  const R = pkRiders(S, 'tube'), list = [];
  for (let i = 0; i < 8; i++) {
    const q = RIDE_GEO.tube(p, i, t), x = Math.round(q.x), y = Math.round(q.y), col = ['#ff5a5a', '#2f8ad8', '#ffd84a', '#3fb85a'][i >> 1];
    list.push({ z: y, f: () => { disc(g, OUTLINE, x, y - 2, 7, 1.2); disc(g, col, x, y - 2, 6, 1.2); disc(g, shade(col, -.3), x, y - 2, 3, 1.2); if (R[i]) pkRider(g, R[i].look, x, y + 2, q.dir); } });
  }
  list.sort((a, b) => a.z - b.z).forEach(o => o.f());
  for (let i = 0; i < 28; i++) bulb(g, p.x + 72 + i * 12, p.y + 26, i, t, true);
};

/* ---------- 11. Lâu đài hơi ---------- */
RIDE_GEO.bounce = (p, i, t) => {
  const rc = rideClock('bounce', t), h = rc.run ? Math.abs(Math.sin(rc.u * 3.3 + i * 1.3)) * 16 : 0;
  return { x: p.x + 40 + (i % 4) * 34, y: p.y + 158 + (i >> 2) * 18 - h, dir: 'down', sort: i >> 2 };
};
DRAW.pk_bounce = (g, p, t0, S) => {
  const t = pkTime(S, t0);
  blit(g, cachedSprite('pkBounceBack', 184, 200, g2 => {
    const P = pp(g2);
    P('#c8262c', 10, 70, 164, 110); for (let x = 10; x < 174; x += 16) P('#e84a4a', x, 70, 8, 110);
    for (const x of [4, 148]) { P('#2f6aa8', x, 30, 32, 150); P('#4a8ad8', x, 30, 6, 150); disc(g2, '#ffd84a', x + 16, 30, 16, 1); }
    for (let x = 30; x < 154; x += 12) { P('#ffd84a', x, 62, 10, 10); P('#fff3b0', x, 62, 10, 2); }
    P('#5be08a', 20, 140, 144, 40);
    for (let yy = 0; yy < 40; yy += 6) P('#3fb86a', 20, 140 + yy, 144, 1);
  }), p.x, p.y);
  const R = pkRiders(S, 'bounce'), rows = [[], []];
  for (let i = 0; i < 8; i++) { const q = RIDE_GEO.bounce(p, i, t); rows[i >> 2].push(() => { if (R[i]) pkRider(g, R[i].look, q.x, q.y, 'down'); else if (Math.sin(t * 2 + i) > .3) { const sp = getSprite(pkKid(i), 'down', 0, 'stand'); g.drawImage(sp, Math.round(q.x - sp.width / 2), Math.round(q.y - sp.height + 2)); } }); }
  rows[0].forEach(f => f()); rows[1].forEach(f => f());
  blit(g, cachedSprite('pkBounceFront', 184, 30, g2 => { const P = pp(g2); P('#2f6aa8', 6, 4, 172, 22); for (let x = 6; x < 178; x += 12) P('#4a8ad8', x, 4, 6, 22); P('#ffd84a', 6, 2, 172, 3); }), p.x, p.y + 170);
};

const _pkKids = [];
function pkKid(i) { return _pkKids[i] || (_pkKids[i] = randomLook(mulberry(900 + i), 'kid')); }
/* ---------- Lâu đài Giáng Sinh (biểu tượng công viên) ---------- */
DRAW.pkCastle = (g, p, t, S) => {
  const night = S && S.night > .2;
  blit(g, cachedSprite('pkCastle', 320, 256, g2 => {
    const P = pp(g2), W = '#f4f0fa', Ws = '#cfc8e0', Wd = '#a8a0c0', B = '#3a6ad8', Bh = '#6a9af0', Bd = '#24489a', Gd = '#ffd84a';
    const tower = (x, w, top, bot, roof) => {
      P(W, x, top, w, bot - top); P('#ffffff', x, top, 3, bot - top); P(Ws, x + w - 5, top, 5, bot - top);
      for (let y = top + 6; y < bot; y += 10) P(Ws, x + 3, y, w - 8, 1);
      for (let k = 0; k < w; k += 6) P(W, x + k, top - 5, 4, 5);
      const rh = roof || w * 1.4;
      for (let k = 0; k < rh; k++) { const hw = Math.round((w / 2 + 2) * (1 - k / rh)); P(k % 7 < 2 ? Bd : B, x + w / 2 - hw, top - 5 - k, hw * 2, 1); P(Bh, x + w / 2 - hw, top - 5 - k, Math.max(1, hw * .5 | 0), 1); }
      P(Gd, x + w / 2 - 1, top - 5 - rh - 8, 2, 8); P('#c8262c', x + w / 2 + 1, top - 5 - rh - 8, 6, 4);
      P('#3a3450', x + w / 2 - 3, top + 16, 6, 10); P('#ffe9a8', x + w / 2 - 2, top + 17, 4, 8);
    };
    // tường thành
    P(Wd, 20, 160, 280, 84); P(W, 20, 150, 280, 90); P('#ffffff', 20, 150, 280, 3);
    for (let y = 156; y < 240; y += 10) for (let x = 22 + ((y / 10) & 1) * 8; x < 298; x += 16) P(Ws, x, y, 14, 1);
    for (let k = 20; k < 300; k += 10) P(W, k, 144, 6, 6);
    tower(4, 34, 118, 244); tower(282, 34, 118, 244);
    tower(56, 40, 86, 160); tower(224, 40, 86, 160);
    tower(126, 68, 44, 160, 96);           // tháp chính
    tower(104, 26, 70, 150); tower(190, 26, 70, 150);
    // cổng vòm
    for (let yy = 0; yy < 64; yy++) { const hw = yy < 22 ? Math.round(Math.sqrt(484 - (22 - yy) * (22 - yy))) : 22; P('#3a2a4a', 160 - hw, 180 + yy, hw * 2, 1); }
    P(Gd, 136, 176, 48, 3); for (let x = 140; x < 182; x += 6) P('#c8262c', x, 179, 3, 3);
    // vòng hoa trên cổng, tuyết phủ
    disc(g2, '#2c6230', 160, 132, 12); disc(g2, W, 160, 132, 7); P('#c8262c', 156, 140, 8, 4);
    for (let x = 18; x < 302; x += 3) P('#ffffff', x, 148 + (x % 7 === 0 ? 1 : 0), 3, 2);
    // cửa sổ
    for (const [x, y] of [[40, 190], [80, 196], [232, 196], [272, 190], [70, 110], [240, 110], [150, 80], [164, 80]]) { P('#3a3450', x, y, 8, 12); P('#9fd2ee', x + 1, y + 1, 6, 10); P(Gd, x, y - 2, 8, 2); }
    // cờ đuôi nheo
    for (let x = 20; x < 300; x += 8) P(['#c8262c', '#ffd84a', '#3f9a4a', '#5c8fd6'][(x / 8) % 4], x, 160, 4, 3);
  }), p.x, p.y);
  // cửa sổ sáng ban đêm, đèn viền
  if (night) for (const [x, y] of [[40, 190], [80, 196], [232, 196], [272, 190], [70, 110], [240, 110], [150, 80], [164, 80]]) { rect(g, '#ffe9a8', p.x + x + 1, p.y + y + 1, 6, 10); g.fillStyle = 'rgba(255,230,160,.25)'; g.fillRect(p.x + x - 2, p.y + y - 2, 12, 16); }
  for (let i = 0; i < 46; i++) bulb(g, p.x + 22 + i * 6, p.y + 150, i, t, true);
  for (let i = 0; i < 20; i++) bulb(g, p.x + 130 + (i % 10) * 6, p.y + 44 + (i / 10 | 0) * 40, i, t, true);
};

/* ---------- biển cổng, bản đồ, xe đồ ăn ---------- */
DRAW.pkSign = (g, p, t) => {
  blit(g, cachedSprite('pkSign', 120, 60, g2 => {
    const P = pp(g2);
    for (const x of [8, 106]) { P('#6e4426', x, 20, 6, 40); P('#8a5a32', x, 20, 2, 40); }
    P('#1f4a78', 0, 4, 120, 26); P('#2f6aa8', 2, 6, 116, 22); P('#ffd84a', 0, 4, 120, 2); P('#ffd84a', 0, 28, 120, 2);
    for (let x = 4; x < 118; x += 8) P('#ffffff', x, 0, 4, 4);
    P('#c8262c', 52, 0, 16, 6);
  }), p.x, p.y);
  for (let i = 0; i < 20; i++) bulb(g, p.x + 2 + i * 6, p.y + 33, i, t, true);
};
DRAW.pkMap = (g, p) => {
  blit(g, cachedSprite('pkMap', 40, 34, g2 => {
    const P = pp(g2);
    P('#6e4426', 4, 20, 3, 14); P('#6e4426', 33, 20, 3, 14);
    P('#3a2418', 0, 0, 40, 24); P('#f4ecd8', 2, 2, 36, 20);
    P('#9fd2ee', 4, 4, 8, 6); P('#ffd84a', 14, 4, 10, 6); P('#ff9ac0', 26, 4, 10, 6); P('#5be08a', 4, 12, 8, 7); P('#c78bff', 14, 12, 10, 7); P('#ff8a5a', 26, 12, 10, 7);
    P('#c8a070', 2, 10, 36, 1); P('#c8a070', 12, 2, 1, 20); P('#c8a070', 25, 2, 1, 20);
  }), p.x, p.y);
};
DRAW.pkCart = (g, p, t) => {
  const it = p.item, col = { popcorn: '#c8262c', cotton: '#e88fb4', churros: '#e8a030', candyapple: '#c8262c', cocoa: '#6e4426' }[it] || '#2f6aa8';
  blit(g, cachedSprite('pkCart' + it, 36, 34, g2 => {
    const P = pp(g2);
    for (let x = 0; x < 36; x++) P(((x >> 2) & 1) ? '#f7f3ea' : col, x, 0, 1, 7);
    P(shade(col, -.3), 0, 7, 36, 2); P('#9894ac', 3, 9, 1, 12); P('#9894ac', 32, 9, 1, 12);
    P(col, 2, 18, 32, 11); P(shade(col, .3), 2, 18, 32, 2); P('#ffd84a', 2, 24, 32, 1);
    P('#2b2b33', 5, 29, 6, 5); P('#2b2b33', 25, 29, 6, 5); P('#7a7690', 7, 31, 2, 1); P('#7a7690', 27, 31, 2, 1);
  }), p.x, p.y);
  const ic = itemIcon(it); g.drawImage(ic, p.x + 12, p.y + 7);
  if (it === 'cocoa' || it === 'popcorn' || it === 'churros') for (let i = 0; i < 3; i++) { const sy = (t * 8 + i * 5) % 14; g.fillStyle = 'rgba(244,244,250,' + (.5 - sy / 28) + ')'; g.fillRect(p.x + 14 + i * 3, p.y + 6 - sy, 2, 2); }
};
/* linh vật mặc đồ: tuần lộc, người tuyết, bánh gừng (20×30) */
function drawMascot(g, n, t) {
  const kind = n.mascot, x = Math.round(n.x), y = Math.round(n.y), bob = n.moving ? Math.abs(Math.sin(t * 8)) * 2 | 0 : 0, wave = !n.moving && Math.sin(t * 4 + x) > .6;
  g.fillStyle = 'rgba(20,30,40,.25)'; g.fillRect(x - 8, y - 2, 16, 3);
  const spr = cachedSprite('mascot' + kind + (wave ? 1 : 0), 22, 32, g2 => {
    const P = pp(g2);
    if (kind === 'reindeer') {
      P('#8a5a32', 5, 12, 12, 14); P('#a87a4a', 5, 12, 4, 14); P('#e8d8c0', 8, 16, 6, 8);
      P('#8a5a32', 4, 2, 14, 12); P('#a87a4a', 4, 2, 4, 12); P('#1a1420', 7, 6, 2, 2); P('#1a1420', 13, 6, 2, 2); P('#e83a3a', 9, 9, 4, 3); P('#ff8a8a', 10, 9, 1, 1);
      P('#5a3a1a', 2, 0, 2, 4); P('#5a3a1a', 0, 0, 2, 2); P('#5a3a1a', 18, 0, 2, 4); P('#5a3a1a', 20, 0, 2, 2);
      P('#c8262c', 6, 13, 10, 2); P('#ffd84a', 10, 15, 2, 2);
      P('#6e4426', 6, 26, 4, 6); P('#6e4426', 12, 26, 4, 6);
      P('#8a5a32', 1, wave ? 6 : 14, 4, wave ? 8 : 10); P('#8a5a32', 17, 14, 4, 10);
    } else if (kind === 'snowman') {
      P('#f7f8fc', 3, 14, 16, 16); P('#dfe6f0', 14, 14, 5, 16); P('#1a1420', 10, 18, 2, 2); P('#1a1420', 10, 23, 2, 2);
      P('#f7f8fc', 5, 3, 12, 12); P('#dfe6f0', 14, 3, 3, 12); P('#1a1420', 7, 7, 2, 2); P('#1a1420', 13, 7, 2, 2); P('#ff8a3a', 10, 9, 4, 2);
      P('#1a1420', 5, 0, 12, 3); P('#1a1420', 3, 3, 16, 1); P('#c8262c', 4, 13, 14, 3); P('#c8262c', 14, 16, 3, 5);
      P('#6e4426', 0, wave ? 6 : 16, 3, 2); P('#6e4426', 19, 16, 3, 2); P('#2b2b33', 5, 29, 5, 3); P('#2b2b33', 12, 29, 5, 3);
    } else {
      P('#c8803a', 4, 2, 14, 12); P('#e8a050', 4, 2, 4, 12); P('#1a1420', 7, 6, 2, 2); P('#1a1420', 13, 6, 2, 2); P('#f7f3ea', 8, 10, 6, 1); P('#ff9ac0', 6, 9, 2, 1); P('#ff9ac0', 14, 9, 2, 1);
      P('#c8803a', 4, 14, 14, 13); P('#f7f3ea', 9, 16, 4, 1); P('#c8262c', 10, 18, 2, 2); P('#5be08a', 10, 22, 2, 2); P('#f7f3ea', 4, 26, 14, 1);
      P('#c8803a', 0, wave ? 4 : 14, 4, wave ? 10 : 8); P('#c8803a', 18, 14, 4, 8); P('#c8803a', 5, 27, 5, 5); P('#c8803a', 12, 27, 5, 5);
    }
  });
  g.drawImage(spr, x - 12, y - 33 - bob);
}

/* ---------- pháo hoa trên lâu đài (ban đêm) ---------- */
function drawFireworks(g, list) {
  for (const f of list) {
    if (f.st === 'up') { rect(g, '#fff3b0', f.x, f.y, 1, 3); g.fillStyle = 'rgba(255,220,150,.35)'; g.fillRect(Math.round(f.x), Math.round(f.y) + 3, 1, 6); continue; }
    const a = Math.max(0, 1 - f.age / f.life);
    if (f.age < .15) { g.globalAlpha = (1 - f.age / .15) * .5; g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(f.x, f.y, 8, 0, 7); g.fill(); }
    const fall = f.age * f.age * 8;
    for (const s of f.sp) {
      const x = Math.round(f.x + s[0] * f.r), y = Math.round(f.y + s[1] * f.r + fall);
      g.globalAlpha = a; g.fillStyle = f.c; g.fillRect(x, y, 2, 2); g.fillStyle = '#ffffff'; if (f.age < .5) g.fillRect(x, y, 1, 1);
      g.globalAlpha = a * .45; g.fillStyle = f.c; g.fillRect(Math.round(f.x + s[0] * f.r * .78), Math.round(f.y + s[1] * f.r * .78 + fall), 1, 1); g.fillRect(Math.round(f.x + s[0] * f.r * .56), Math.round(f.y + s[1] * f.r * .56 + fall), 1, 1);
    }
    g.globalAlpha = 1;
  }
}
