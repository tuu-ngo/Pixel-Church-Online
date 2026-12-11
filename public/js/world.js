'use strict';
/* =====================================================================
   BẢN ĐỒ KHUÔN VIÊN GIÁO XỨ
   ===================================================================== */
const MAP_W = 300, MAP_H = 64;   // cột 72–150: khu chợ Giáng Sinh, cột 152–184: khu trò chơi, cột 186–298: công viên (park.js)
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
  { id: 'market', name: 'Chợ Giáng Sinh', x0: 72, y0: 1, x1: 150, y1: 63 },
  { id: 'arcade', name: 'Khu Trò Chơi', x0: 151, y0: 1, x1: 184, y1: 62 },
  { id: 'park', name: 'Công Viên Giáng Sinh', x0: 186, y0: 1, x1: 298, y1: 63 },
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
  // ---- khu chợ Giáng Sinh (phía đông, ngăn bằng hàng rào có hai lối)
  map.fill(71, 0, 71, MAP_H - 1, T.FENCE);
  map.fill(72, 1, 150, 62, T.BRICK);
  map.fill(85, MAP_H - 1, 90, MAP_H - 1, T.BRICK);   // cổng phía nam của chợ
  map.fill(51, 33, 72, 34, T.PATH);                 // lối bắc: từ lối phòng thánh sang chợ
  map.fill(61, 54, 72, 55, T.PATH);                 // lối nam: nối đường ngang phía nam
  // ---- khu trò chơi (phía đông chợ): sàn gỗ, hàng rào cột 151 có hai lối vào
  map.fill(151, 0, 151, MAP_H - 1, T.FENCE);
  map.fill(152, 1, 184, MAP_H - 2, T.DECK);
  for (const [y0, y1] of ARC_GATES) map.fill(151, y0, 151, y1, T.DECK);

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
  const trees = [[2, 2], [16, 3], [20, 10], [18, 20], [3, 24], [14, 28], [2, 36], [55, 3], [62, 6], [66, 12], [58, 14], [67, 26], [62, 57], [68, 58], [24, 59], [47, 61], [5, 41], [15, 37], [22, 25], [51, 24], [44, 3], [30, 2]];
  for (const [x, y] of trees) addProp({ k: 'tree', x: T16(x), y: T16(y), w: 32, h: 30, solidBox: [T16(x) + 11, T16(y) + 22, 10, 8] });
  for (const [x, y] of [[26, 47], [26, 51], [22, 43], [48, 51], [12, 40]]) addProp({ k: 'bench', x: T16(x), y: T16(y), w: 32, h: 12, act: 'restbench', label: 'Ngồi nghỉ', ir: 18 });
  // bụi cây quanh các tòa nhà
  for (const [x, y] of [[22, 12], [22, 16], [22, 20], [51, 19], [51, 30], [51, 38], [54, 31], [63, 31], [3, 21], [15, 21], [19, 47], [19, 51], [64, 56], [67, 56], [53, 31], [16, 40], [27, 61], [42, 62], [23, 49]])
    addProp({ k: 'bush', x: T16(x), y: T16(y), w: 18, h: 14, solidBox: [T16(x) + 2, T16(y) + 6, 14, 7] });
  addProp({ k: 'cat', x: T16(55) + 4, y: T16(31) + 4, w: 14, h: 8, act: 'cat', label: 'Vuốt ve chú mèo', ir: 18, noSolid: true });
  for (const [x, y] of [[33, 44], [38, 44], [33, 56], [38, 56], [21, 44], [52, 44], [10, 30]]) addProp({ k: 'lamppost', x: T16(x), y: T16(y), w: 16, h: 14, solidBox: [T16(x) + 5, T16(y) + 8, 6, 6], light: true });
  // trang trí Mùa Vọng / Giáng Sinh trong nhà thờ
  addProp({ k: 'wreath', id: 'wreath', x: T16(31) + 2, y: T16(11) + 2, w: 22, h: 18, noSolid: true, act: 'wreath', label: 'Vòng Hoa Mùa Vọng', ir: 22, when: 'xm' });
  for (const x of [32, 39]) addProp({ k: 'poinsettia', x: T16(x) + 1, y: T16(15) + 2, w: 14, h: 14, noSolid: true });
  buildMarket();
  buildArcade();
  buildPark();
}

/* ------------------------------------------------ CHỢ GIÁNG SINH
   Phía bắc: ba dãy quầy ăn uống và đồ vật (lối đi ngang ở y 6–8, 14–16, 22–27; lối dọc x 72–73, 89–94, 114–116).
   Phía nam: quảng trường có cây thông, sân khấu, vòng quay ngựa gỗ, ông già Noel và thêm các dãy quầy. */
const KIOSKS = [];
(function () {
  // các gian đứng sát nhau thành dãy như chợ Giáng Sinh châu Âu; ba khối A | B | C ngăn bởi hai lối đi dọc (x 89–94, 119–124)
  const A = [74, 77, 80, 83, 86], B = [95, 98, 101, 104, 107, 110, 113, 116], C = [125, 128, 131, 134, 137, 140, 143];
  const rows = [[2, A.concat(B, C)], [9, A.concat(B, C)], [16, A.concat(B, C)], [23, A.concat(B, C)], [30, B], [50, [74, 77, 80, 83]], [50, [103, 106, 109, 112, 115]], [57, [101, 104, 107, 110, 113, 116]],
    [30, A], [57, [74, 77, 80]], [57, [125, 128, 131, 140, 143]], [49, [125, 128, 142, 145]]];
  const tops = ['star', 'heart', 'candle', 'tree', 'bell', 'angel'];
  let i = 0;
  rows.forEach(([ty, xs], r) => xs.forEach((tx, j) => {
    const kind = STALLS[i][0];
    KIOSKS.push({ kind, tx, ty, c: XSHOPS[kind].c, style: (j + r) % 3, top: tops[(i * 5 + r) % 6] }); i++;
  }));
})();
const MKT = {};          // tọa độ quan trọng trong chợ (px)
const GARLANDS = [];     // dây đèn treo trên cao [[x,y],[x,y]]
function buildMarket() {
  KIOSKS.forEach((k, i) => {
    const x = T16(k.tx), y = T16(k.ty), sh = XSHOPS[k.kind];
    k.i = i; k.vendor = XVENDOR_NAMES[i % XVENDOR_NAMES.length];
    addProp({ k: 'kioskBack', x, y, w: 48, h: 36, sy: y + 20, noSolid: true, kind: k.kind, c: k.c, seed: i * 5, style: k.style, top: k.top });
    k.front = addProp({ k: 'kioskFront', id: 'k_' + i, x, y, w: 48, h: 50, sy: y + 48, solidBox: [x, y + 18, 48, 30], kind: k.kind, style: k.style, act: 'kiosk', shop: k.kind, ki: i, label: sh.title + ' — ' + k.vendor, ix: x + 24, iy: y + 58, ir: 22 });
    k.vx = x + 24; k.vy = y + 45; k.fx = x + 24; k.fy = y + 60;
  });
  MKT.tree = addProp({ k: 'xtree', id: 'xtree', x: T16(86) - 8, y: T16(44) - 100, w: 64, h: 100, sy: T16(44), solidBox: [T16(86) + 8, T16(43), 32, 16], act: 'xtree', label: 'Cây thông Giáng Sinh', ix: T16(87) + 8, iy: T16(44) + 12, ir: 26 });
  addProp({ k: 'tent', x: T16(73), y: T16(37), w: 80, h: 46, sy: T16(38) + 2, noSolid: true });
  MKT.craft = addProp({ k: 'table', id: 'craft', x: T16(74), y: T16(39) + 8, w: 48, h: 12, act: 'craft', label: 'Lớp làm đèn ngôi sao', ix: T16(75) + 8, iy: T16(41), ir: 22 });
  addProp({ k: 'straw', x: T16(73), y: T16(44), w: 32, h: 22 });
  MKT.advent = addProp({ k: 'adventCal', id: 'advent', x: 1300, y: 696, w: 30, h: 36, sy: 732, solidBox: [1302, 724, 26, 8], act: 'advent', label: 'Lịch Mùa Vọng — mở ô hôm nay', ix: 1315, iy: 744, ir: 20 });
  addProp({ k: 'snowman', x: T16(84) + 4, y: T16(45) + 4, w: 20, h: 26, act: 'snowman', label: 'Người tuyết bông', ir: 20 });
  MKT.chair = addProp({ k: 'santaChair', id: 'santaChair', x: T16(91), y: T16(41) + 6, w: 30, h: 28, sy: T16(43) + 2, solidBox: [T16(91) + 2, T16(42) + 8, 26, 8], act: 'santa', label: 'Ông già Noel', ix: T16(91) + 12, iy: T16(44), ir: 20 });
  addProp({ k: 'stage', x: T16(91), y: T16(49), w: 160, h: 80, flat: true, noSolid: true });
  MKT.stage = addProp({ k: 'backdrop', id: 'stage', x: T16(91), y: T16(46), w: 160, h: 50, sy: T16(49) + 3, solidBox: [T16(91), T16(47) + 8, 160, 26], act: 'stage', label: 'Sân khấu', ix: T16(96), iy: T16(52), ir: 50 });
  MKT.carousel = addProp({ k: 'carousel', id: 'carousel', x: 1672, y: 568, w: 96, h: 96, sy: 652, solidBox: [1680, 612, 80, 44], act: 'carousel', label: 'Vòng quay ngựa gỗ', ix: 1720, iy: 672, ir: 30 });
  for (const x of [92, 97]) addProp({ k: 'bench', x: T16(x), y: T16(57), w: 48, h: 12, act: 'restbench', label: 'Ngồi xem sân khấu', ir: 20 });
  for (const [x, y, w] of [[80, 46, 32], [97, 43, 32]]) addProp({ k: 'bench', x: T16(x), y: T16(y), w, h: 12, act: 'restbench', label: 'Ngồi nghỉ', ir: 18 });
  const lamp = (x, y) => addProp({ k: 'lamppost', x: T16(x), y: T16(y), w: 16, h: 14, solidBox: [T16(x) + 5, T16(y) + 8, 6, 6], light: true });
  const top = l => [l.x + 8, l.y - 26], tt = [T16(87) + 8, T16(44) - 98];
  const lamps = [[89, 34], [94, 34], [80, 45], [89, 46], [73, 58], [89, 57]].map(([x, y]) => lamp(x, y));
  GARLANDS.push([top(lamps[0]), top(lamps[1])], [tt, top(lamps[0])], [tt, top(lamps[1])], [tt, top(lamps[3])], [top(lamps[4]), top(lamps[5])]);
  const e1 = lamp(112, 33), e2 = lamp(113, 46);
  GARLANDS.push([top(lamps[1]), top(e1)], [top(e1), top(e2)]);
  // dây đèn giăng dọc bốn lối đi ngang phía bắc (đoạn dài chia nhỏ cho dây võng xuống)
  const chain = L => { for (let i = 0; i + 1 < L.length; i++) { const [a, b] = [L[i], L[i + 1]], n = Math.max(1, Math.round((b[0] - a[0]) / 110)); for (let k = 0; k < n; k++) GARLANDS.push([[a[0] + (b[0] - a[0]) * k / n, a[1]], [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1]]]); } };
  for (const ly of [7, 14, 21, 27]) chain([72, 89, 94, 119, 124, 150].map(x => top(lamp(x, ly))));
  // sân trượt băng (góc đông nam): mặt băng, thành gỗ có hai lối vào bắc/nam
  const RX = T16(126), RY = T16(31), RW = 336, RH = 224, gap = [RX + 144, RX + 192];
  MKT.rink = addProp({ k: 'rink', x: RX, y: RY, w: RW, h: RH, flat: true, noSolid: true });
  for (const [side, y] of [['n', RY], ['s', RY + RH - 8]]) for (const [x0, x1] of [[RX, gap[0]], [gap[1], RX + RW]]) addProp({ k: 'rinkBoard', side, x: x0, y, w: x1 - x0, h: 8, sy: y + 8, solidBox: [x0, y + 2, x1 - x0, 6] });
  for (const x of [RX, RX + RW - 4]) addProp({ k: 'rinkBoard', side: 'w', x, y: RY + 8, w: 4, h: RH - 16, sy: RY + RH - 8, solidBox: [x, RY + 8, 4, RH - 16] });
  MKT.ice = [RX + 6, RY + 10, RX + RW - 6, RY + RH - 10];
  const rl = [lamp(125, 29), lamp(136, 29), lamp(147, 29), lamp(125, 46), lamp(147, 46)].map(top);
  GARLANDS.push([rl[0], rl[1]], [rl[1], rl[2]], [rl[0], rl[4]], [rl[2], rl[3]], [rl[3], rl[4]]);
  // tháp quay Giáng Sinh và bàn đứng uống ca cao quanh tháp
  MKT.pyramid = addProp({ k: 'pyramid', id: 'pyramid', x: 2148, y: 782, w: 72, h: 120, sy: 900, solidBox: [2146, 876, 76, 24], act: 'pyramid', label: 'Tháp quay Giáng Sinh', ix: 2184, iy: 912, ir: 46 });
  MKT.tables = [[2120, 812], [2116, 872], [2250, 812], [2254, 872]];
  addProp({ k: 'gingerHouse', x: 1282, y: 600, w: 80, h: 90, sy: 690, solidBox: [1288, 652, 68, 38], act: 'ginger', label: 'Nhà bánh gừng khổng lồ', ix: 1322, iy: 700, ir: 26 });
  // đài phun nước đóng băng giữa quảng trường, vòng đu quay, tượng lính kẹp hạt dẻ ở cổng nam, đường hầm cổng vòm đèn trên hai lối đi dọc
  MKT.fountain = addProp({ k: 'fountain', id: 'fountain', x: 1568, y: 588, w: 64, h: 60, sy: 640, solidBox: [1572, 618, 56, 26], act: 'fountain', label: 'Đài phun nước', ix: 1600, iy: 654, ir: 30 });
  MKT.ferris = addProp({ k: 'ferris', id: 'ferris', x: 1784, y: 590, w: 104, h: 122, sy: 712, solidBox: [1796, 688, 80, 24], act: 'ferris', label: 'Vòng đu quay', ix: 1836, iy: 724, ir: 30 });
  for (const x of [1326, 1458]) addProp({ k: 'bigNutcracker', x, y: 944, w: 20, h: 58, sy: 1002, solidBox: [x + 2, 994, 16, 8] });
  for (const ax of [1424, 1904]) for (const ay of [166, 278, 390]) addProp({ k: 'lightArch', x: ax + 2, y: ay - 50, w: 92, h: 50, sy: ay + 400, solidBox: [ax + 1, ay - 4, 4, 4] });
  for (const [x, y] of MKT.tables) addProp({ k: 'xtable', x: x - 8, y: y - 20, w: 16, h: 22, sy: y, solidBox: [x - 3, y - 4, 6, 4] });
  // cổng: trụ đèn ngôi sao ở hai lối phía tây, cổng chào phía nam
  for (const [y0, y1] of [[33, 36], [54, 57]]) for (const ty of [y0, y1]) addProp({ k: 'pillar', x: T16(71) + 3, y: T16(ty) - 36, w: 10, h: 36, noSolid: true });
  addProp({ k: 'gate', x: T16(85), y: T16(62), w: T16(6), h: 16, noSolid: true, sy: T16(64), text: 'CHỢ GIÁNG SINH' });
  addProp({ k: 'marketSign', x: T16(65), y: T16(31) + 2, w: 52, h: 16, solidBox: [T16(65), T16(31) + 12, 52, 6] });
  MKT.audience = [[1484, 900], [1508, 904], [1540, 900], [1566, 904], [1592, 900], [1520, 930], [1560, 932]];
  MKT.kiosks = KIOSKS;
}


/* ------------------------------------------------ KHU TRÒ CHƠI
   10 gian trò chơi xếp 3 cột × 4 hàng (gian rộng 5 ô), ô thứ 11 là bảng kỷ lục, ô 12 là góc nghỉ có người tuyết.
   Lối đi dọc ở giữa các cột (x tâm 2456 / 2608 / 2784 / 2944), lối ngang ở y 160 / 384 / 608 / 832. */
const ARC_GATES = [[9, 11], [37, 39]];
const ARC_COLS = [155, 166, 177], ARC_ROWS = [3, 17, 31, 45];
const ARC = { booths: [] };
function buildArcade() {
  const slot = i => [T16(ARC_COLS[i % 3]), T16(ARC_ROWS[i / 3 | 0])];
  ARCADE.forEach((def, i) => {
    const [x, y] = slot(i);
    const b = addProp({ k: 'arcadeBooth', id: 'arc_' + def.id, x, y, w: 80, h: 60, sy: y + 58, solidBox: [x + 2, y + 30, 76, 28], game: def, seed: i * 1.7,
      act: 'arcade', label: def.name + ' (chơi miễn phí)', ix: x + 40, iy: y + 72, ir: 26 });
    ARC.booths.push(b);
  });
  { const [x, y] = slot(10); ARC.board = addProp({ k: 'arcadeBoard', id: 'arcBoard', x: x + 8, y: y + 14, w: 64, h: 46, sy: y + 60, solidBox: [x + 12, y + 50, 56, 10], act: 'arcadeBoard', label: 'Bảng kỷ lục khu trò chơi', ix: x + 40, iy: y + 72, ir: 26 }); }
  { const [x, y] = slot(11);
    addProp({ k: 'snowman', x: x + 30, y: y + 20, w: 20, h: 26, act: 'snowman', label: 'Người tuyết bông', ir: 20 });
    for (const bx of [x - 4, x + 52]) addProp({ k: 'bench', x: bx, y: y + 52, w: 32, h: 12, act: 'restbench', label: 'Ngồi nghỉ', ir: 18 }); }
  ARC.sign = addProp({ k: 'arcadeSign', x: T16(152) + 2, y: T16(5), w: 44, h: 28, sy: T16(7) + 12, solidBox: [T16(152) + 6, T16(7) + 6, 4, 6] });
  for (const [y0, y1] of ARC_GATES) for (const ty of [y0, y1 + 2]) addProp({ k: 'pillar', x: T16(151) + 3, y: T16(ty) - 36, w: 10, h: 36, noSolid: true });
  // đèn đường hai bên hai lối dọc giữa, dây đèn giăng ngang lối
  const lamp = (x, y) => addProp({ k: 'lamppost', x: T16(x), y: T16(y), w: 16, h: 14, solidBox: [T16(x) + 5, T16(y) + 8, 6, 6], light: true });
  const top = l => [l.x + 8, l.y - 26];
  for (const ly of [8, 22, 36, 50, 60]) {
    const L = [160, 165, 171, 176].map(x => top(lamp(x, ly)));
    GARLANDS.push([L[0], L[1]], [L[2], L[3]]);
  }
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
