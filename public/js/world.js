'use strict';
/* =====================================================================
   BẢN ĐỒ KHUÔN VIÊN GIÁO XỨ
   ===================================================================== */
const MAP_W = 72, MAP_H = 64;
const WORLD_W = MAP_W * TILE, WORLD_H = MAP_H * TILE;

const map = {
  t: new Uint8Array(MAP_W * MAP_H),
  get(x, y) { if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return T.FENCE; return this.t[y * MAP_W + x]; },
  set(x, y, v) { if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) this.t[y * MAP_W + x] = v; },
  fill(x0, y0, x1, y1, v) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, v); },
};

/* Các khu vực (tile), dùng để biết người chơi đang ở đâu */
const AREAS = [
  { id: 'sacristy', name: 'Phòng Thánh', x0: 48, y0: 9, x1: 52, y1: 15 },
  { id: 'church', name: 'Nhà Thờ', x0: 25, y0: 9, x1: 46, y1: 40 },
  { id: 'tower', name: 'Tháp Chuông', x0: 19, y0: 32, x1: 21, y1: 36 },
  { id: 'office', name: 'Văn Phòng Giáo Xứ', x0: 55, y0: 21, x1: 64, y1: 28 },
  { id: 'hall', name: 'Nhà Giáo Lý', x0: 53, y0: 39, x1: 67, y1: 52 },
  { id: 'grotto', name: 'Hang Đá Đức Mẹ', x0: 3, y0: 5, x1: 15, y1: 19 },
  { id: 'parking', name: 'Bãi Giữ Xe', x0: 2, y0: 46, x1: 18, y1: 61 },
  { id: 'yard', name: 'Sân Nhà Thờ', x0: 0, y0: 0, x1: MAP_W, y1: MAP_H },
];
function areaAt(px, py) { const tx = px / TILE | 0, ty = py / TILE | 0; for (const a of AREAS) if (tx >= a.x0 && tx <= a.x1 && ty >= a.y0 && ty <= a.y1) return a; return AREAS[AREAS.length - 1]; }

function building(x0, y0, x1, y1, floor, wall = T.WALL) {
  map.fill(x0, y0, x1, y1, wall); map.fill(x0 + 1, y0 + 1, x1 - 1, y1 - 1, floor);
}

/* Hằng số bố cục nhà thờ */
const CH = { x0: 24, y0: 8, x1: 47, y1: 41, aisleX0: 34, aisleX1: 37, sanctY1: 16, stepY: 17, narthexY: 37, doorY: 41 };
const PEW_ROWS = [20, 22, 24, 26, 28, 30, 32, 34];
const PEW_L = [26, 33], PEW_R = [38, 45];

const props = [];
let propId = 0;
function addProp(o) { o.id = o.id || ('p' + (propId++)); o.w = o.w || 16; o.h = o.h || 16; if (o.sy === undefined) o.sy = o.y + o.h; props.push(o); return o; }
const T16 = v => v * TILE;

function buildWorld() {
  map.fill(0, 0, MAP_W - 1, MAP_H - 1, T.GRASS);
  // hàng rào
  map.fill(0, 0, MAP_W - 1, 0, T.FENCE); map.fill(0, MAP_H - 1, MAP_W - 1, MAP_H - 1, T.FENCE);
  map.fill(0, 0, 0, MAP_H - 1, T.FENCE); map.fill(MAP_W - 1, 0, MAP_W - 1, MAP_H - 1, T.FENCE);
  map.fill(33, MAP_H - 1, 38, MAP_H - 1, T.PATH);

  // ---- đường đi
  map.fill(34, 42, 37, 62, T.PATH);                 // lối chính từ cổng
  map.fill(18, 42, 60, 44, T.PATH);                 // quảng trường trước nhà thờ
  map.fill(31, 46, 40, 53, T.PATH);                 // bùng binh tượng Thánh Tâm
  map.fill(33, 48, 38, 51, T.FLOWER);
  map.fill(17, 54, 62, 55, T.PATH);                 // đường ngang phía nam
  map.fill(9, 18, 10, 44, T.PATH); map.fill(9, 42, 18, 43, T.PATH);   // tới hang đá
  map.fill(20, 37, 20, 41, T.PATH);                 // tới tháp chuông
  map.fill(57, 29, 58, 43, T.PATH);                 // tới văn phòng
  map.fill(48, 16, 50, 41, T.PATH);                 // lối phòng thánh
  map.fill(59, 53, 60, 54, T.PATH);
  map.fill(18, 54, 18, 55, T.PATH);

  // ---- nhà thờ
  building(CH.x0, CH.y0, CH.x1, CH.y1, T.FLOOR);
  map.fill(25, 9, 46, CH.sanctY1, T.MARBLE);
  map.fill(29, CH.stepY, 42, CH.stepY, T.STEP);
  map.fill(CH.aisleX0, CH.stepY + 1, CH.aisleX1, 40, T.CARPET);
  map.fill(CH.aisleX0, CH.doorY, CH.aisleX1, CH.doorY, T.DOOR);
  // phòng thánh
  building(47, 8, 53, 16, T.WOOD); map.set(47, 12, T.DOOR); map.set(50, 16, T.DOOR);
  // tháp chuông
  building(18, 31, 22, 37, T.WOOD, T.TWALL); map.set(20, 37, T.DOOR);
  // văn phòng
  building(54, 20, 65, 29, T.WOOD); map.fill(57, 29, 58, 29, T.DOOR);
  // nhà giáo lý
  building(52, 38, 68, 53, T.WOOD); map.fill(59, 53, 60, 53, T.DOOR);
  // bãi xe
  map.fill(2, 46, 17, 61, T.ASPHALT);
  // hang đá Đức Mẹ (vòm đá)
  map.fill(4, 5, 14, 7, T.ROCK); map.fill(4, 8, 5, 11, T.ROCK); map.fill(13, 8, 14, 11, T.ROCK);
  map.fill(6, 8, 12, 18, T.PATH); map.fill(3, 16, 5, 18, T.FLOWER); map.fill(13, 16, 15, 18, T.FLOWER);
  // bồn hoa
  map.fill(24, 45, 29, 46, T.FLOWER); map.fill(42, 52, 46, 53, T.FLOWER); map.fill(20, 57, 30, 58, T.FLOWER); map.fill(45, 57, 51, 58, T.FLOWER); map.set(32, 62, T.FENCE); map.set(39, 62, T.FENCE);

  /* ------------------------------------------------ PROPS: nhà thờ */
  addProp({ k: 'crucifix', x: T16(35) + 3, y: T16(8) - 6, w: 26, h: 48, sy: T16(9), noSolid: true });
  addProp({ k: 'tabernacle', id: 'tabernacle', x: T16(35) + 4, y: T16(10) + 4, w: 24, h: 20, act: 'adore', label: 'Viếng Thánh Thể', ir: 30 });
  addProp({ k: 'lamp', x: T16(38) + 4, y: T16(9) + 8, w: 8, h: 8, noSolid: true });
  addProp({ k: 'altar', id: 'altar', x: T16(33), y: T16(13), w: 96, h: 24 });
  addProp({ k: 'ambo', id: 'ambo', x: T16(30) - 2, y: T16(14), w: 20, h: 16 });
  addProp({ k: 'chair', x: T16(40), y: T16(10), w: 16, h: 18 });
  addProp({ k: 'organ', id: 'organ', x: T16(25) + 2, y: T16(9) + 2, w: 40, h: 16, act: 'organ', label: 'Đàn organ', ir: 26 });
  addProp({ k: 'bench', x: T16(25) + 2, y: T16(12), w: 60, h: 12 });
  addProp({ k: 'statue', kind: 'mary', x: T16(27), y: T16(17) - 18, w: 16, h: 30, label: 'Tượng Đức Mẹ', act: 'pray', ir: 22 });
  addProp({ k: 'candles', id: 'candlesL', x: T16(25), y: T16(18) + 2, w: 28, h: 10, act: 'candle', label: 'Thắp nến khấn', ir: 22 });
  addProp({ k: 'statue', kind: 'joseph', x: T16(44), y: T16(17) - 18, w: 16, h: 30, label: 'Tượng Thánh Giuse', act: 'pray', ir: 22 });
  addProp({ k: 'candles', id: 'candlesR', x: T16(45) - 8, y: T16(18) + 2, w: 28, h: 10, act: 'candle', label: 'Thắp nến khấn', ir: 22 });
  // ghế
  for (const py of PEW_ROWS) for (const [a, b] of [PEW_L, PEW_R]) {
    addProp({ k: 'pewBase', x: T16(a), y: T16(py), w: T16(b - a + 1), h: 16, flat: true, noSolid: true });
    addProp({ k: 'pewBack', x: T16(a), y: T16(py), w: T16(b - a + 1), h: 16, solidBox: [T16(a), T16(py) + 3, T16(b - a + 1), 13], sy: T16(py) + 15, pew: { row: py, x0: a, x1: b } });
  }
  // cửa sổ kính màu
  let seed = 0;
  for (let y = 20; y <= 36; y += 4) { addProp({ k: 'glass', x: T16(24) + 5, y: T16(y), h: 14, w: 6, noSolid: true, flat: true, seed: seed++ }); addProp({ k: 'glass', x: T16(47) + 5, y: T16(y), h: 14, w: 6, noSolid: true, flat: true, seed: seed++ }); }
  // Đàng Thánh Giá: 1–7 tường trái (trước → sau), 8–14 tường phải (sau → trước)
  for (let i = 0; i < 14; i++) {
    const left = i < 7, row = left ? 21 + i * 2 : 21 + (13 - i) * 2;
    addProp({ k: 'station', n: i + 1, x: left ? T16(24) + 3 : T16(47) + 3, y: T16(row) + 2, w: 10, h: 10, noSolid: true, flat: true,
      act: 'station', label: 'Chặng ' + (i + 1), ix: left ? T16(25) + 8 : T16(46) + 8, iy: T16(row) + 8, ir: 14 });
  }
  // tiền đình
  addProp({ k: 'font', x: T16(33), y: T16(39), act: 'holywater', label: 'Làm dấu nước thánh', ir: 20 });
  addProp({ k: 'font', x: T16(38), y: T16(39), act: 'holywater', label: 'Làm dấu nước thánh', ir: 20 });
  addProp({ k: 'box', x: T16(31), y: T16(39), act: 'donate', label: 'Hòm tiền giúp nhà thờ', ir: 20 });
  addProp({ k: 'confessional', main: true, x: T16(25), y: T16(37), w: 48, h: 32, act: 'confess', label: 'Tòa giải tội', ix: T16(26) + 8, iy: T16(39) + 10, ir: 20 });
  addProp({ k: 'confessional', x: T16(43), y: T16(37), w: 48, h: 32, act: 'confess2', label: 'Tòa giải tội', ix: T16(44) + 8, iy: T16(39) + 10, ir: 20 });

  /* ------------------------------------------------ phòng thánh */
  addProp({ k: 'cabinet', x: T16(48), y: T16(10), w: 16, h: 14 });
  addProp({ k: 'cabinet', x: T16(49), y: T16(10), w: 16, h: 14 });
  addProp({ k: 'desk', x: T16(51), y: T16(12), w: 24, h: 12, paper: true, act: 'sacristy', label: 'Áo lễ & sách lễ', ir: 22 });

  /* ------------------------------------------------ tháp chuông */
  addProp({ k: 'tower', x: T16(19), y: T16(32), w: 32, h: 32, noSolid: true, flat: true });
  addProp({ k: 'rope', id: 'rope', x: T16(20), y: T16(35), w: 16, h: 8, act: 'bell', label: 'Kéo chuông', ir: 18, noSolid: true });

  /* ------------------------------------------------ hang đá Đức Mẹ */
  addProp({ k: 'grottoStatue', x: T16(9) - 8 + 8, y: T16(8) + 2, w: 16, h: 32, act: 'rosaryGrotto', label: 'Lần chuỗi trước Đức Mẹ', ir: 30 });
  addProp({ k: 'candles', id: 'candlesG1', x: T16(6), y: T16(11), w: 28, h: 10, act: 'candle', label: 'Thắp nến', ir: 22 });
  addProp({ k: 'candles', id: 'candlesG2', x: T16(11) + 4, y: T16(11), w: 28, h: 10, act: 'candle', label: 'Thắp nến', ir: 22 });
  for (const y of [13, 15]) addProp({ k: 'kneeler', x: T16(7), y: T16(y), w: T16(5), h: 12, solidBox: [T16(7), T16(y) + 8, T16(5), 4] });

  /* ------------------------------------------------ văn phòng */
  addProp({ k: 'desk', x: T16(58), y: T16(24), w: 48, h: 12, paper: true, act: 'office', label: 'Bàn văn phòng', ir: 28, ix: T16(59) + 8, iy: T16(26) + 4 });
  addProp({ k: 'cabinet', x: T16(55), y: T16(21) + 4, w: 16, h: 14 }); addProp({ k: 'cabinet', x: T16(56), y: T16(21) + 4, w: 16, h: 14 });
  addProp({ k: 'flowerpot', x: T16(64), y: T16(21) }); addProp({ k: 'flowerpot', x: T16(55), y: T16(27) });
  addProp({ k: 'sign', x: T16(60), y: T16(30) + 2, w: 40, h: 14, act: 'notice', label: 'Bảng thông báo', ir: 24, solidBox: [T16(60), T16(30) + 10, 40, 6] });

  /* ------------------------------------------------ nhà giáo lý */
  addProp({ k: 'board', x: T16(57), y: T16(39), w: 64, h: 12, noSolid: true });
  addProp({ k: 'desk', x: T16(59), y: T16(41), w: 32, h: 12, act: 'class', label: 'Lớp giáo lý', ir: 30, ix: T16(60), iy: T16(43) + 4 });
  addProp({ k: 'piano', x: T16(65), y: T16(40), w: 32, h: 16, act: 'choir', label: 'Tập hát ca đoàn', ir: 28, ix: T16(66), iy: T16(42) + 4 });
  for (const y of [45, 48, 51]) for (const x0 of [54, 62]) addProp({ k: 'table', x: T16(x0), y: T16(y), w: 48, h: 12 });

  /* ------------------------------------------------ sân */
  addProp({ k: 'statue', kind: 'heart', x: T16(35) + 8, y: T16(48), w: 16, h: 30, label: 'Tượng Thánh Tâm', act: 'pray', ir: 30 });
  addProp({ k: 'nativity', x: T16(42), y: T16(45) + 8, w: 80, h: 56, act: 'nativity', label: 'Hang đá Giáng Sinh', ir: 50, ix: T16(44) + 8, iy: T16(50) + 4, solidBox: [T16(42), T16(45) + 8, 80, 48] });
  addProp({ k: 'gate', x: T16(32), y: T16(62), w: T16(8), h: 16, noSolid: true, sy: T16(64) });
  addProp({ k: 'stall', id: 'stall', x: T16(40), y: T16(59), w: 64, h: 16, act: 'shop', label: 'Quầy đồ đạo đức', ir: 34, ix: T16(42), iy: T16(60) + 10 });
  addProp({ k: 'booth', x: T16(14), y: T16(59), w: 32, h: 16 });
  const bikeCols = ['#c8352e', '#2b2b33', '#5c8fd6', '#f7f3ea', '#3f9a4a', '#ff9a3c'];
  for (let i = 0; i < 18; i++) { const x = 3 + (i % 9) * 1.5, y = i < 9 ? 47 : 52; addProp({ k: 'bike', x: T16(x), y: T16(y), w: 12, h: 22, color: bikeCols[i % 6] }); }
  addProp({ k: 'bike', id: 'mybike', x: T16(11), y: T16(57), w: 12, h: 22, color: '#ffd84a', act: 'bike', label: 'Xe của bạn', ir: 20 });
  const trees = [[2, 2], [16, 3], [20, 10], [18, 20], [3, 24], [14, 28], [2, 36], [55, 3], [62, 6], [66, 12], [58, 14], [67, 32], [62, 57], [68, 58], [24, 59], [47, 61], [5, 41], [15, 37], [22, 25], [51, 24], [44, 3], [30, 2]];
  for (const [x, y] of trees) addProp({ k: 'tree', x: T16(x), y: T16(y), w: 32, h: 30, solidBox: [T16(x) + 11, T16(y) + 22, 10, 8] });
  for (const [x, y] of [[26, 47], [26, 51], [22, 43], [48, 51], [12, 40]]) addProp({ k: 'bench', x: T16(x), y: T16(y), w: 32, h: 12, act: 'restbench', label: 'Ngồi nghỉ', ir: 18 });
  // bụi cây quanh các tòa nhà
  for (const [x, y] of [[22, 12], [22, 16], [22, 20], [51, 19], [51, 30], [51, 34], [51, 38], [54, 31], [63, 31], [3, 21], [15, 21], [19, 47], [19, 51], [64, 56], [67, 56], [53, 31], [16, 40], [27, 61], [42, 62], [23, 49]])
    addProp({ k: 'bush', x: T16(x), y: T16(y), w: 18, h: 14, solidBox: [T16(x) + 2, T16(y) + 6, 14, 7] });
  addProp({ k: 'cat', x: T16(55) + 4, y: T16(31) + 4, w: 14, h: 8, act: 'cat', label: 'Vuốt ve chú mèo', ir: 18, noSolid: true });
  for (const [x, y] of [[33, 44], [38, 44], [33, 56], [38, 56], [21, 44], [52, 44], [10, 30]]) addProp({ k: 'lamppost', x: T16(x), y: T16(y), w: 16, h: 14, solidBox: [T16(x) + 5, T16(y) + 8, 6, 6], light: true });
}

/* ------------------------------------------------ va chạm */
function solidAt(px, py) {
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  if (SOLID.has(map.get(tx, ty))) return true;
  for (const p of props) {
    if (p.noSolid || p.flat) continue;
    const b = p.solidBox || [p.x, p.y + p.h * .4, p.w, p.h * .6];
    if (px >= b[0] && px < b[0] + b[2] && py >= b[1] && py < b[1] + b[3]) return true;
  }
  return false;
}
function boxFree(x, y, hw = 4, hh = 3) {
  return !solidAt(x - hw, y - hh) && !solidAt(x + hw, y - hh) && !solidAt(x - hw, y) && !solidAt(x + hw, y);
}

/* Ghế: chỗ ngồi theo hàng, tọa độ chân nhân vật */
const seats = [];
function buildSeats() {
  for (const py of PEW_ROWS) for (const [a, b] of [PEW_L, PEW_R]) for (let x = a; x <= b; x++)
    seats.push({ x: T16(x) + 8, y: T16(py) + 11, row: py, side: a < 34 ? 'L' : 'R', tx: x, taken: null });
}
function seatNear(px, py, maxD = 20) {
  let best = null, bd = maxD * maxD;
  for (const s of seats) { if (s.taken && s.taken !== 'me') continue; const d = (s.x - px) ** 2 + ((s.y - 4) - py) ** 2; if (d < bd) { bd = d; best = s; } }
  return best;
}

/* Bản đồ tĩnh đã vẽ sẵn */
let mapCanvas = null;
function renderMapCanvas() {
  mapCanvas = document.createElement('canvas'); mapCanvas.width = WORLD_W; mapCanvas.height = WORLD_H;
  const g = mapCanvas.getContext('2d');
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) drawTile(g, map, x, y);
  // bóng tường đổ xuống sàn / cỏ (nắng từ phía trên)
  const wallAt = (x, y) => { const v = map.get(x, y); return v === T.WALL || v === T.TWALL; };
  for (let y = 1; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    if (SOLID.has(map.get(x, y))) continue;
    if (wallAt(x, y - 1)) for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(34,22,54,' + (.24 - i * .045) + ')'; g.fillRect(x * 16, y * 16 + i, 16, 1); }
    if (wallAt(x - 1, y)) for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(34,22,54,' + (.15 - i * .05) + ')'; g.fillRect(x * 16 + i, y * 16, 1, 16); }
    if (wallAt(x + 1, y)) for (let i = 0; i < 2; i++) { g.fillStyle = 'rgba(34,22,54,' + (.1 - i * .04) + ')'; g.fillRect(x * 16 + 15 - i, y * 16, 1, 16); }
  }
  // ánh nắng kính màu trên sàn: vệt xiên theo hình cửa sổ
  const cols = ['#5c8fd6', '#c8352e', '#ffd84a', '#5be08a', '#c78bff'];
  for (let y = 20, i = 0; y <= 36; y += 4, i++) for (const side of [0, 1]) {
    const x0 = side ? T16(46) + 12 : T16(25) + 2, dir = side ? -1 : 1;
    for (let k = 0; k < 4; k++) { g.globalAlpha = .2 - k * .035; for (let r = 0; r < 14; r++) rect(g, cols[(i + k + side * 2) % 5], x0 + dir * (k * 6 + r * .5) - (side ? 6 : 0), T16(y) + 1 + r, 6, 1); }
  }
  g.globalAlpha = 1;
  // bậc cung thánh: viền vàng
  rect(g, '#d7b14a', T16(29), T16(CH.stepY) - 1, T16(14), 1);
}

/* Đường đi cho NPC (waypoint) */
const WP = {
  gate: [T16(35) + 8, T16(62)], gateR: [T16(36) + 8, T16(62)],
  ring: [T16(35) + 8, T16(46) + 8], ringL: [T16(32), T16(50)], ringR: [T16(39) + 8, T16(50)], south: [T16(35) + 8, T16(54) + 8],
  plaza: [T16(35) + 8, T16(43)], door: [T16(35) + 8, T16(40)], narthex: [T16(35) + 8, T16(38)],
  aisleTop: [T16(35) + 8, T16(18) + 8], altarFront: [T16(35) + 8, T16(15) + 8], altarBack: [T16(35) + 8, T16(13) + 6],
  ambo: [T16(31), T16(15) + 6], chair: [T16(40) + 8, T16(11) + 14],
  sacristyIn: [T16(50) + 8, T16(13)], sacristyDoorIn: [T16(48) + 8, T16(12) + 10], sacristyDoorOut: [T16(46) + 8, T16(12) + 10],
  communion: [T16(35) + 8, T16(17) + 6], confessional: [T16(26) + 8, T16(38)],
  parking: [T16(12), T16(55) + 4], office: [T16(59) + 8, T16(23)], hall: [T16(60), T16(42) + 4],
  stall: [T16(42), T16(58) + 2],
};
function pathGateToChurch(fromLeft) { return [WP.gate, WP.south, fromLeft ? WP.ringL : WP.ringR, WP.ring, WP.plaza, WP.door, WP.narthex]; }
function pathToSeat(s) {
  const laneY = s.y - 19;            // lối đi phía trước hàng ghế
  return [[576, laneY], [s.x, laneY], [s.x, s.y]];
}
