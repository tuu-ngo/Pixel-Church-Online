'use strict';
/* =====================================================================
   CHRISTMAS DAY — game chính
   ===================================================================== */
(() => {
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const hhmm = m => { m = Math.floor(m); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

/* ------------------------------------------------------------------ canvas */
const VW = 400, VH = 225;
/* canvas thế giới rộng hơn khung nhìn 1px mỗi chiều: vẽ theo camera nguyên rồi dịch cả canvas bằng CSS
   phần lẻ dưới 1px, để camera trôi mượt thay vì nhảy từng pixel to */
const CVW = VW + 1, CVH = VH + 1;
const cv = $('cv'), ctx = cv.getContext('2d'); cv.width = CVW; cv.height = CVH; ctx.imageSmoothingEnabled = false;
cv.style.width = (CVW / VW * 100) + '%'; cv.style.height = (CVH / VH * 100) + '%'; cv.style.willChange = 'transform';
const tx = $('tx'), tctx = tx.getContext('2d');
const lightCv = document.createElement('canvas'); lightCv.width = CVW; lightCv.height = CVH; const lctx = lightCv.getContext('2d');
let TK = 2;   // hệ số phóng của canvas chữ
function fitText() {
  const r = $('view').getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  tx.width = Math.round(r.width * dpr); tx.height = Math.round(r.height * dpr); TK = tx.width / VW;
}
window.addEventListener('resize', fitText);

/* ------------------------------------------------------------------ hồ sơ người chơi */
const SAVE_KEY = 'church.profile.v1';
function todayISO() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function parseISO(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
const DEF = () => ({ name: '', look: null, money: 100, faith: 0, charity: 0, peace: 60, energy: 100,
  items: { candle: 0, bread: 1, water: 1, book: 0 }, phoneSilent: false, startDate: todayISO(), elapsed: 0,
  masses: 0, intention: null, penance: false, lastAte: -9999, mode: 'online', muted: false, daily: null, best: {}, coinV: 1 });
let P = loadProfile();
function loadProfile() { try { const o = JSON.parse(localStorage.getItem(SAVE_KEY)); if (o && o.name) return Object.assign(DEF(), migrateCoins(o)); } catch (e) { } return DEF(); }
/* save cũ tính bằng ₫: đổi sang đồng vàng (1 đồng vàng = 1.000₫ cũ), chỉ làm một lần */
function migrateCoins(p) {
  if (p.coinV) return p;
  p.money = Math.round((p.money || 0) / 1000);
  if (p.daily) { p.daily.spent = Math.round((p.daily.spent || 0) / 1000); }
  p.coinV = 1; return p;
}
function save() { if (!P.name) return; if (Net.mode === 'solo') P.elapsed = S.elapsed; try { localStorage.setItem(SAVE_KEY, JSON.stringify(P)); } catch (e) { } }

/* ------------------------------------------------------------------ việc đã làm trong ngày
   (không còn danh sách nhiệm vụ; chỉ đếm để giới hạn những việc mỗi ngày làm một lần) */
const DAILY_CAP = { respond: 5, peace: 3, stations: 14 };
function newDaily(idx) { return { day: idx, q: {}, stationNext: 1, peaceGreeted: [], prayed: {}, angelusDone: {}, leaves: 0, masses: {}, xp0: P.faith + P.charity, summary: false, spent: 0, bought: 0 }; }
function qProg(id) { return (P.daily.q[id] || 0); }
function qDone(id) { return qProg(id) >= (DAILY_CAP[id] || 1); }
function qAdd(id, n = 1) { if (qDone(id)) return; P.daily.q[id] = qProg(id) + n; if (id === 'mass' && qDone(id)) P.faith += 20; }
function rankOf(xp) { let r = RANKS[0][1]; for (const [v, n] of RANKS) if (xp >= v) r = n; return r; }

/* ------------------------------------------------------------------ thời gian & lịch */
const DAY_START = 360, DAY_END = 1200, NIGHT_MS = 14000, MASS_MS = 3000, PRE_MS = 900, NORMAL_MS = 500;
const MASS_TIMES = [420, 1050];
const planCache = new Map();
const PLAN_V = 3;   // đổi khi cấu trúc ngày đổi: save cũ được đặt lại đồng hồ
function baseDate() { return Net.mode === 'solo' || !Net.t0 ? parseISO(P.startDate) : ymd(new Date(Net.t0)); }
function buildPhases(lit) {
  const L = []; let t = 0; const add = (dur, o) => { L.push(Object.assign({ t, dur }, o)); t += dur; };
  add(3, { id: 'entrance', name: 'Ca nhập lễ', pose: 'stand', hymn: true, priest: 'altarBack' });
  add(3, { id: 'greeting', name: 'Chào & Sám hối', pose: 'stand', priest: 'chair', call: ['Chúa ở cùng anh chị em.', 'Và ở cùng cha.'], callAt: .15, intention: true });
  if (lit.gloria) add(2, { id: 'gloria', name: 'Kinh Vinh Danh', pose: 'stand', hymn: true, priest: 'chair' });
  add(1, { id: 'collect', name: 'Lời nguyện nhập lễ', pose: 'stand', priest: 'chair' });
  add(3, { id: 'reading1', name: 'Bài đọc I', pose: 'sit', priest: 'chair', lector: true, verse: true, call: ['Đó là Lời Chúa.', 'Tạ ơn Chúa.'], callAt: .85 });
  add(2, { id: 'psalm', name: 'Đáp ca', pose: 'sit', priest: 'chair', lector: true, hymn: true });
  if (lit.sunday) add(3, { id: 'reading2', name: 'Bài đọc II', pose: 'sit', priest: 'chair', lector: true, verse: true, call: ['Đó là Lời Chúa.', 'Tạ ơn Chúa.'], callAt: .85 });
  add(1, { id: 'alleluia', name: lit.alleluia ? 'Alleluia' : 'Tung hô Tin Mừng', pose: 'stand', hymn: true, priest: 'ambo' });
  add(4, { id: 'gospel', name: 'Tin Mừng', pose: 'stand', priest: 'ambo', verse: true, gospel: true, call: ['Tin Mừng Chúa Giêsu Kitô theo Thánh sử…', 'Lạy Chúa, vinh danh Chúa.'], callAt: .05, call2: ['Đó là Lời Chúa.', 'Lạy Chúa Kitô, ngợi khen Chúa.'], call2At: .85 });
  add(lit.sunday ? 8 : 5, { id: 'homily', name: 'Bài giảng', pose: 'sit', priest: 'ambo', homily: true });
  if (lit.sunday) add(2, { id: 'creed', name: 'Kinh Tin Kính', pose: 'stand', priest: 'chair', text: PRAYERS.creedStart });
  add(3, { id: 'intercess', name: 'Lời nguyện giáo dân', pose: 'stand', priest: 'chair', lector: true, call: ['Chúng ta cùng cầu xin Chúa.', 'Xin Chúa nhậm lời chúng con.'], callAt: .3, call2: ['Chúng ta cùng cầu xin Chúa.', 'Xin Chúa nhậm lời chúng con.'], call2At: .7 });
  add(4, { id: 'offertory', name: 'Dâng lễ vật', pose: 'sit', priest: 'altarBack', hymn: true, offering: true, chalice: true });
  add(2, { id: 'preface', name: 'Kinh Tiền Tụng', pose: 'stand', priest: 'altarBack', chalice: true, call: ['Hãy nâng tâm hồn lên.', 'Chúng con đang hướng về Chúa.'], callAt: .15, call2: ['Hãy tạ ơn Chúa là Thiên Chúa chúng ta.', 'Thật là chính đáng và phải đạo.'], call2At: .55 });
  add(1, { id: 'sanctus', name: 'Thánh! Thánh! Thánh!', pose: 'stand', hymn: true, priest: 'altarBack', chalice: true });
  add(4, { id: 'consecration', name: 'Truyền phép', pose: 'kneel', priest: 'altarBack', bells: true, chalice: true, quiet: true });
  add(2, { id: 'ourfather', name: 'Kinh Lạy Cha', pose: 'stand', priest: 'altarBack', chalice: true, text: PRAYERS.ourFather });
  add(1, { id: 'peace', name: 'Chúc bình an', pose: 'stand', priest: 'altarBack', chalice: true, call: ['Bình an của Chúa hằng ở cùng anh chị em.', 'Và ở cùng cha.'], callAt: .1, peace: true });
  add(1, { id: 'agnus', name: 'Lạy Chiên Thiên Chúa', pose: 'kneel', priest: 'altarBack', chalice: true });
  add(lit.sunday ? 9 : 7, { id: 'communion', name: 'Rước lễ', pose: 'kneel', priest: 'communion', communion: true, hymn: true });
  add(2, { id: 'postcomm', name: 'Thinh lặng cảm tạ', pose: 'kneel', priest: 'chair', quiet: true });
  add(2, { id: 'notices', name: 'Thông báo giáo xứ', pose: 'sit', priest: 'ambo', notices: true });
  add(1, { id: 'blessing', name: 'Phép lành cuối lễ', pose: 'stand', priest: 'altarBack', call: ['Lễ xong, chúc anh chị em đi bình an.', 'Tạ ơn Chúa.'], callAt: .6, blessing: true });
  add(2, { id: 'recessional', name: 'Ca kết lễ', pose: 'stand', hymn: true, priest: 'door' });
  return { phases: L, dur: t };
}
function dayPlan(idx) {
  const key = idx + '|' + (+baseDate());
  let p = planCache.get(key); if (p) return p;
  const date = addDays(baseDate(), idx), lit = festLit(date);
  const masses = MASS_TIMES.map((st, i) => { const b = buildPhases(lit); return { start: st, end: st + b.dur, phases: b.phases, dur: b.dur, name: i ? 'Thánh Lễ Giáng Sinh (tối)' : 'Thánh Lễ Giáng Sinh (sáng)', i, lit }; });
  const n = DAY_END - DAY_START, cum = new Float64Array(n + 1);
  for (let k = 0; k < n; k++) {
    const m = DAY_START + k; let ms = NORMAL_MS;
    for (const ma of masses) { if (m >= ma.start && m < ma.end) ms = MASS_MS; else if (m >= ma.start - 15 && m < ma.start) ms = PRE_MS; }
    cum[k + 1] = cum[k] + ms;
  }
  p = { idx, date, lit, masses, cum, total: cum[n] + NIGHT_MS };
  planCache.set(key, p); return p;
}
function timeAt(el) {
  let idx = 0;
  for (; idx < 5000; idx++) { const p = dayPlan(idx); if (el < p.total) break; el -= p.total; }
  const p = dayPlan(idx), cum = p.cum, n = cum.length - 1;
  if (el >= cum[n]) return { idx, plan: p, minute: DAY_END, night: true, nightT: (el - cum[n]) / NIGHT_MS };
  let lo = 0, hi = n; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= el) lo = mid; else hi = mid; }
  return { idx, plan: p, minute: DAY_START + lo + (el - cum[lo]) / (cum[lo + 1] - cum[lo]), night: false };
}
function elapsedAtDayStart(idx) { let e = 0; for (let i = 0; i < idx; i++) e += dayPlan(i).total; return e; }
/* Save của bản cũ (lịch theo mùa): bắt đầu lại đồng hồ lễ hội từ 6:00 hôm nay, giữ nguyên nhân vật và đồ đạc */
function migrateClock() {
  if (P.planV === PLAN_V) return;
  P.elapsed = 0; P.startDate = todayISO(); P.daily = null; P.planV = PLAN_V;
}

/* ------------------------------------------------------------------ trạng thái */
const S = { elapsed: 0, dayIdx: -1, minute: DAY_START, clock: 0, plan: null, lit: liturgy(new Date()), date: new Date(), night: 0, t: 0,
  mass: null, massPhase: null, phaseIdx: -1, phaseP: 0, candles: {}, confessionOpen: false, bellSwing: 0, paused: false, started: false,
  alert: 100, sleep: 0, call: null, ms: null, ring: null, leaves: [], timeMult: 1, nightShown: -1, caption: '', capT: 0 };
const cam = { x: 0, y: 0 };
const player = { x: T16(12), y: T16(55) + 4, dir: 'up', pose: 'stand', frame: 0, animT: 0, seat: null, bench: null, moving: false, run: false, emo: '', emoT: 0, bubble: '', bubbleT: 0, stepT: 0, follower: null };
let hudDirty = true;

/* ------------------------------------------------------------------ NPC */
const npcs = [];
let npcSeq = 0;
function mkNPC(o) {
  const n = Object.assign({ id: 'n' + (npcSeq++), name: '', x: 0, y: 0, dir: 'down', pose: 'stand', frame: 0, animT: 0, route: [], speed: 30, bubble: '', bubbleT: 0, talk: null, role: 'parish', node: null, goal: null, rest: 'stand', hidden: false, look: randomLook(Math.random) }, o);
  npcs.push(n); return n;
}
function removeNPC(n) { const i = npcs.indexOf(n); if (i >= 0) npcs.splice(i, 1); if (n.seat) n.seat.taken = null; }
function say(n, text, t = 3) { n.bubble = text; n.bubbleT = t; }
function walk(n, pts, cb) { n.route = pts.map(p => [p[0], p[1]]); n.onArrive = cb || null; n.routeNodes = null; n.node = null; n.goal = null; }

/* Đồ thị lối đi cho linh mục, người đọc sách, lễ sinh */
const NODES = {
  sacIn: [808, 214], sacDoorIn: [776, 202], sacDoorOut: [736, 202], chair: [648, 182], altarBackR: [648, 214], altarBack: [576, 218],
  altarSideR: [648, 250], altarFront: [576, 250], ambo: [488, 232], communion: [576, 270], aisleTop: [576, 300],
  narthex: [576, 608], door: [576, 664], plaza: [576, 698], plazaE: [800, 698], sacOutDoor: [808, 282], sacOutIn: [808, 248],
  confess: [424, 606], lectorSeat: [536, 331], serverL: [512, 214], serverR: [676, 226],
  officeDoor: [928, 488], officeIn: [928, 440], office: [952, 378], officePath: [928, 698],
  ringE: [648, 744], southE: [648, 880], gateIn: [568, 880], gateOut: [568, 1000], hallDoor: [960, 880], hallIn: [952, 830],
  westPath: [300, 690], grottoPath: [160, 690], grottoN: [160, 300],
  sacPathMid: [800, 540], mktN: [1168, 536], mktW: [1168, 724], mktS: [1168, 888], mktC: [1300, 724], mktE: [1560, 720], mktSE: [1440, 888], mGate: [1408, 1004],
  m_n1_w: [1168, 116], m_n1_c: [1472, 116], m_n1_e: [1944, 116], m_n1_f: [2376, 116], m_n2_w: [1168, 228], m_n2_c: [1472, 228], m_n2_e: [1944, 228], m_n2_f: [2376, 228],
  m_n3_w: [1168, 340], m_n3_c: [1472, 340], m_n3_e: [1944, 340], m_n3_f: [2376, 340], m_n4_w: [1168, 452], m_n4_c: [1472, 452], m_n4_e: [1944, 452], m_n4_f: [2376, 452],
  m_p1_f: [1944, 536], m_se1: [1944, 660], m_se2: [1944, 780], m_se25: [1944, 880], m_se3: [1944, 984], m_rinkE: [2376, 600], m_f5: [2376, 760], m_rinkS: [2184, 744],
  m_pyrW: [2088, 868], m_pyrE: [2284, 868], m_pyrS: [2184, 968], m_p1_c: [1440, 536], m_p1_e: [1840, 536], m_mid_e: [1900, 728], m_p2_e: [1840, 888], m_p3_e: [1840, 984], mCar: [1720, 690],
  m_ent1: [2376, 160],
};
/* khu trò chơi: lưới nút a_<hàng>_<cột> trên các lối đi */
const ARC_NX = [2456, 2608, 2784, 2944], ARC_NY = [160, 384, 608, 832];
ARC_NY.forEach((y, r) => ARC_NX.forEach((x, c) => { NODES['a_' + r + '_' + c] = [x, y]; }));
/* công viên: lưới k_<hàng>_<cột> trên 3 đại lộ ngang × các đường dọc, sân lâu đài, cổng nam */
const PK_NX = [3000, 3384, 3872, 4280, 4744], PK_NY = [392, 712, 984];
PK_NY.forEach((y, r) => PK_NX.forEach((x, c) => { NODES['k_' + r + '_' + c] = [x, y]; }));
Object.assign(NODES, { k_gate: [2984, 392], k_cas: [3872, 300], k_v3n: [4280, 110], k_sg: [3872, 1016] });
const EDGES = [['sacIn', 'sacDoorIn'], ['sacDoorIn', 'sacDoorOut'], ['sacDoorOut', 'chair'], ['chair', 'altarBackR'], ['altarBackR', 'altarBack'],
  ['altarBackR', 'altarSideR'], ['altarSideR', 'altarFront'], ['altarFront', 'ambo'], ['altarFront', 'communion'], ['communion', 'aisleTop'],
  ['aisleTop', 'narthex'], ['narthex', 'door'], ['door', 'plaza'], ['plaza', 'plazaE'], ['plazaE', 'sacOutDoor'], ['sacOutDoor', 'sacOutIn'], ['sacOutIn', 'sacIn'],
  ['narthex', 'confess'], ['aisleTop', 'lectorSeat'], ['altarBack', 'serverL'], ['altarBackR', 'serverR'], ['sacDoorOut', 'serverR'],
  ['plazaE', 'officePath'], ['officePath', 'officeDoor'], ['officeDoor', 'officeIn'], ['officeIn', 'office'], ['ambo', 'serverL'],
  ['plaza', 'ringE'], ['ringE', 'southE'], ['southE', 'gateIn'], ['gateIn', 'gateOut'], ['southE', 'hallDoor'], ['hallDoor', 'hallIn'],
  ['plaza', 'westPath'], ['westPath', 'grottoPath'], ['grottoPath', 'grottoN'],
  ['plazaE', 'sacPathMid'], ['sacPathMid', 'mktN'], ['hallDoor', 'mktS'], ['mktS', 'mktW'], ['mktW', 'mktN'], ['mktW', 'mktC'], ['mktC', 'mktE'], ['mktS', 'mktSE'], ['mktSE', 'mGate'],
  ...[1, 2, 3, 4].flatMap(r => [['m_n' + r + '_w', 'm_n' + r + '_c'], ['m_n' + r + '_c', 'm_n' + r + '_e'], ['m_n' + r + '_e', 'm_n' + r + '_f']]),
  ...['w', 'c', 'e', 'f'].flatMap(c => [1, 2, 3].map(r => ['m_n' + r + '_' + c, 'm_n' + (r + 1) + '_' + c])),
  ['m_n4_w', 'mktN'], ['m_n4_c', 'm_p1_c'], ['m_n4_e', 'm_p1_f'], ['m_p1_f', 'm_p1_e'], ['m_p1_f', 'm_se1'], ['m_se1', 'm_se2'], ['m_se2', 'm_se25'], ['m_se25', 'm_se3'], ['m_se25', 'm_p2_e'],
  ['m_n4_f', 'm_rinkE'], ['m_rinkE', 'm_f5'], ['m_se2', 'm_rinkS'], ['m_rinkS', 'm_f5'], ['m_rinkS', 'm_pyrW'], ['m_rinkS', 'm_pyrE'], ['m_pyrW', 'm_se2'], ['m_pyrE', 'm_f5'],
  ['m_pyrW', 'm_pyrS'], ['m_pyrS', 'm_pyrE'], ['m_se3', 'm_pyrS'], ['m_se3', 'm_p3_e'],
  ['mktN', 'm_p1_c'], ['m_p1_c', 'm_p1_e'], ['m_p1_c', 'mktSE'], ['m_p1_c', 'mktE'], ['m_p1_e', 'm_mid_e'], ['m_p2_e', 'm_p3_e'], ['mktSE', 'm_p2_e'], ['mktE', 'm_mid_e'], ['mktE', 'mCar'], ['mCar', 'm_mid_e'], ['m_mid_e', 'm_se1'],
  ['m_n1_f', 'm_ent1'], ['m_ent1', 'm_n2_f'], ['m_ent1', 'a_0_0'], ['m_rinkE', 'a_2_0'],
  ...[0, 1, 2, 3].flatMap(r => [0, 1, 2].map(c => ['a_' + r + '_' + c, 'a_' + r + '_' + (c + 1)])),
  ...[0, 1, 2, 3].flatMap(c => [0, 1, 2].map(r => ['a_' + r + '_' + c, 'a_' + (r + 1) + '_' + c])),
  ['a_1_3', 'k_gate'], ['k_gate', 'k_0_0'], ...[0, 1, 2].flatMap(r => [0, 1, 2, 3].map(c => ['k_' + r + '_' + c, 'k_' + r + '_' + (c + 1)])),
  ...[1, 2, 3].flatMap(c => [['k_0_' + c, 'k_1_' + c], ['k_1_' + c, 'k_2_' + c]]), ['k_cas', 'k_0_2'], ['k_v3n', 'k_0_3'], ['k_2_2', 'k_sg']];
const ADJ = {}; for (const [a, b] of EDGES) { (ADJ[a] = ADJ[a] || []).push(b); (ADJ[b] = ADJ[b] || []).push(a); }
function route(from, to) {
  if (from === to) return [];
  const prev = { [from]: null }, q = [from];
  while (q.length) { const c = q.shift(); if (c === to) break; for (const nb of ADJ[c] || []) if (!(nb in prev)) { prev[nb] = c; q.push(nb); } }
  if (!(to in prev)) return [to];
  const out = []; for (let c = to; c && c !== from; c = prev[c]) out.unshift(c); return out;
}
function nearestNode(x, y) { let b = null, bd = 1e9; for (const k in NODES) { const d = dist(x, y, NODES[k][0], NODES[k][1]); if (d < bd) { bd = d; b = k; } } return b; }
function goNode(n, goal) {
  if (n.goal === goal) return; n.goal = goal;
  const from = n.node || nearestNode(n.x, n.y); const r = route(from, goal);
  n.route = r.map(k => NODES[k].slice()); n.routeNodes = r.slice(); n.onArrive = null;
}

/* Các nhân vật cố định */
const PRIEST_LOOK = { kind: 'priest', skin: SKINS[1], hair: '#2e2018', hairStyle: 0, top: '#f7f3ea', bottom: '#2b2b33' };
const priest = mkNPC({ name: 'Cha Giuse', role: 'priest', speed: 52, look: PRIEST_LOOK, x: NODES.sacIn[0], y: NODES.sacIn[1], node: 'sacIn', talk: NPC_LINES.priest });
const lector = mkNPC({ name: 'Anh Phêrô', role: 'lector', speed: 40, look: { kind: 'normal', skin: SKINS[2], hair: '#1a1420', hairStyle: 0, top: '#f7f3ea', bottom: '#1f2f4a' }, x: NODES.lectorSeat[0], y: NODES.lectorSeat[1], node: 'lectorSeat', hidden: true });
const servers = [0, 1].map(i => mkNPC({ name: 'Lễ sinh', role: 'server', speed: 45, look: { kind: 'server', skin: SKINS[i], hair: '#1a1420', hairStyle: 0, top: '#9d2428', bottom: '#2b2b33' }, x: NODES.sacIn[0], y: NODES.sacIn[1], node: 'sacIn', hidden: true }));
const usher = mkNPC({ name: 'Ông Biện', role: 'usher', speed: 26, look: { kind: 'normal', skin: SKINS[2], hair: '#a0a0a8', hairStyle: 0, top: '#3a3450', bottom: '#2b2b33' }, x: 556, y: 600, hidden: true });
const secretary = mkNPC({ name: 'Chị Thư ký', role: 'sec', look: { kind: 'aodai', skin: SKINS[0], hair: '#1a1420', hairStyle: 1, top: '#5c8fd6', bottom: '#f7f3ea' }, x: NODES.office[0], y: NODES.office[1], talk: NPC_LINES.sec, hidden: true });
const sister = mkNPC({ name: 'Sơ Maria', role: 'sister', look: { kind: 'nun', skin: SKINS[0], hair: '#1a1420', hairStyle: 0, top: '#e8e4dc', bottom: '#e8e4dc' }, x: 968, y: 652, talk: NPC_LINES.sister, hidden: true });
const vendor = mkNPC({ name: 'Bà Tư', role: 'vendor', look: { kind: 'old', skin: SKINS[2], hair: '#a0a0a8', hairStyle: 2, top: '#6e4a2c', bottom: '#2b2b33' }, x: 672, y: 940, talk: NPC_LINES.vendor });
const beggar = mkNPC({ name: 'Ông lão', role: 'beggar', pose: 'sit', look: { kind: 'old', skin: SKINS[3], hair: '#a0a0a8', hairStyle: 3, top: '#7a6a5a', bottom: '#5a4a3a' }, x: 488, y: 972, talk: NPC_LINES.beggar, hidden: true });
const guard = mkNPC({ name: 'Chú giữ xe', role: 'guard', look: { kind: 'normal', skin: SKINS[3], hair: '#1a1420', hairStyle: 0, top: '#3f9a4a', bottom: '#2b2b33' }, x: 272, y: 958, talk: ['Xe con giữ ở đây, cứ yên tâm đi lễ nha.', 'Lễ Chúa Nhật đông lắm, nhớ đến sớm.'] });
const choirNPC = [], kids = [], choirPractice = [];
for (let i = 0; i < 5; i++) choirNPC.push(mkNPC({ name: '', role: 'choir', speed: 38, look: Object.assign(randomLook(Math.random), { kind: 'choir', top: '#3a5aa0' }), x: T16(25) + 10 + i * 11, y: T16(12) + 9, dir: 'right', hidden: true }));
for (let i = 0; i < 6; i++) kids.push(mkNPC({ name: '', role: 'kid', look: Object.assign(randomLook(Math.random), { kind: 'kid' }), x: T16(i < 3 ? 54 : 62) + 8 + (i % 3) * 14, y: T16(46) + 6, dir: 'up', pose: 'sit', hidden: true, talk: NPC_LINES.kid }));
for (let i = 0; i < 6; i++) choirPractice.push(mkNPC({ name: '', role: 'choirp', look: Object.assign(randomLook(Math.random), { kind: 'choir', top: '#3a5aa0' }), x: T16(61) + i * 14, y: T16(43) + 4, dir: 'up', hidden: true, talk: ['Tập lại đoạn điệp khúc nha!', 'Giọng bè trầm đâu rồi?'] }));
let oldLady = null;
[...choirNPC, ...kids, ...choirPractice].forEach(n => { n.homeX = n.x; n.homeY = n.y; });

/* Người làm việc trong giáo xứ: đi bộ từ cổng vào chỗ làm, hết giờ đi bộ về (không hiện ra / biến mất tại chỗ) */
const GATE_IN = [[568, 1000], [568, 880], [648, 880], [648, 744], [576, 744], [576, 698], [576, 664], [576, 610]];
const TO_SAC = [[568, 1000], [568, 880], [648, 880], [648, 744], [800, 698], [808, 282], [808, 248], [808, 214]];
const TO_HALL = [[568, 1000], [568, 880], [960, 880], [952, 836]];
const TO_OFFICE = [[568, 1000], [568, 880], [648, 880], [648, 744], [800, 698], [928, 698], [928, 488], [928, 440], [952, 378]];
const rev = a => a.slice().reverse();
function shiftNPC(n, on, pathIn, onReady, canLeave, pathOut, late) {
  if (on) {
    if ((!n.st || n.st === 'off') && late) {   // vào game khi ca đã bắt đầu lâu: đã có mặt sẵn
      const q = pathIn[pathIn.length - 1]; n.st = 'on'; n.hidden = false; n.x = q[0]; n.y = q[1]; n.route = []; if (onReady) onReady(n);
    } else if (!n.st || n.st === 'off') { n.st = 'in'; n.hidden = false; n.x = pathIn[0][0]; n.y = pathIn[0][1]; walk(n, pathIn.slice(1), () => { n.st = 'on'; if (onReady) onReady(n); }); }
  } else if (n.st === 'on' && (!canLeave || canLeave(n))) {
    n.st = 'out'; n.tool = null; walk(n, pathOut ? pathOut(n) : rev(pathIn), () => { n.st = 'off'; n.hidden = true; });
  }
  return n.st === 'on';
}

/* Kịch bản hành động: [{to:[x,y]} | {walk:[...]} | {wait:s, dir, pose, say, tool, sweep, chant} | {fn}] */
function clearLine(ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 6);
  for (let i = 2; i < n - 1; i++) if (solidAt(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return false;
  return true;
}
/* nút gần nhất mà đi thẳng tới được (trong chợ nhiều quầy che khuất) */
function nearVis(x, y) {
  const L = Object.keys(NODES).map(k => [k, dist(x, y, NODES[k][0], NODES[k][1])]).sort((a, b) => a[1] - b[1]);
  for (let i = 0; i < Math.min(8, L.length); i++) if (clearLine(x, y, NODES[L[i][0]][0], NODES[L[i][0]][1])) return L[i][0];
  return L[0][0];
}
function pathTo(fx, fy, x, y) {
  if (clearLine(fx, fy, x, y)) return [[x, y]];
  const a = nearVis(fx, fy), b = nearVis(x, y);
  return [NODES[a].slice()].concat(route(a, b).map(k => NODES[k].slice()), [[x, y]]);
}
function runScript(n, steps) { n.script = steps; n.waitT = 0; }
function scriptTick(n, dt) {
  if (!n.script || n.route.length) return;
  if (n.waitT > 0) {
    n.waitT -= dt;
    if (n.sweep && Math.random() < dt * .6) { const l = S.leaves.find(l => dist(l.x, l.y, n.x, n.y) < 18); if (l) S.leaves.splice(S.leaves.indexOf(l), 1); }
    if (n.chant && Math.random() < dt * .12) say(n, pick(CHANT), 2.6);
    return;
  }
  const st = n.script.shift(); if (!st) { n.script = null; n.sweep = false; n.chant = false; return; }
  if ('tool' in st) n.tool = st.tool;
  if (st.to) n.route = pathTo(n.x, n.y, st.to[0], st.to[1]);
  if (st.walk) n.route = st.walk.map(q => q.slice());
  if (st.wait) n.waitT = st.wait;
  if (st.dir) n.dir = st.dir;
  if (st.pose) n.pose = st.pose;
  if (st.say) say(n, st.say, st.sayT || 3);
  n.sweep = !!st.sweep; n.chant = !!st.chant;
  if (st.fn) st.fn(n);
}

const sacristan = mkNPC({ name: 'Ông Từ Tâm', role: 'sacristan', speed: 30, look: { kind: 'normal', skin: SKINS[3], hair: '#a0a0a8', hairStyle: 3, top: '#6a7a8a', bottom: '#3a3450' }, x: 790, y: 232, talk: NPC_LINES.sacristan });
const gardener = mkNPC({ name: 'Chú Ba làm vườn', role: 'gardener', speed: 28, look: { kind: 'normal', skin: SKINS[4], hair: '#1a1420', hairStyle: 0, top: '#5a7a3a', bottom: '#5a4a3a' }, x: 568, y: 1000, hidden: true, talk: NPC_LINES.gardener });
const visitors = [0, 1].map(() => mkNPC({ name: '', role: 'visitor', speed: 26, x: 568, y: 1000, hidden: true, talk: NPC_LINES.visitor }));
const playKids = [0, 1, 2].map(() => mkNPC({ name: '', role: 'playkid', speed: 50, look: Object.assign(randomLook(Math.random), { kind: 'kid' }), x: 960, y: 880, hidden: true, talk: NPC_LINES.playkid }));
const pilgrims = [];
const SWEEP_PTS = [[470, 712], [690, 712], [520, 760], [640, 760], [470, 870], [700, 872], [600, 860], [760, 712], [420, 700], [730, 760]];
const BEDS = [[[460, 762], 'up'], [[520, 800], 'right'], [[632, 800], 'left'], [[700, 826], 'down'], [[400, 904], 'down'], [[780, 904], 'down']];
const PLAY_PTS = [[470, 720], [690, 720], [620, 780], [520, 780], [470, 850], [700, 860], [600, 880], [400, 800], [760, 760], [880, 720]];
const VISIT = [
  { p: [970, 512], d: 'up', say: ['Để xem tuần này giáo xứ có gì…', 'À, thứ Bảy có dọn vệ sinh nhà thờ.'] },
  { p: [576, 812], d: 'up', say: ['Lạy Thánh Tâm Chúa Giêsu, con tin cậy Chúa.'] },
  { p: [712, 806], d: 'up', say: ['Hang đá làm đẹp quá!'] },
  { p: [432, 760], d: 'down', pose: 'sit' }, { p: [784, 824], d: 'down', pose: 'sit' },
  { p: [672, 972], d: 'up', say: ['Bà Tư ơi, cho con xâu chuỗi.', 'Cuốn sách kinh này bao nhiêu vậy bà?'] },
];
const GROTTO_SPOTS = [[126, 228], [146, 228], [166, 228], [126, 260], [146, 260], [166, 260]];
function spawnPilgrim(group, i = 0) {
  const used = new Set(pilgrims.map(n => n.spot));
  const spot = GROTTO_SPOTS.find(q => !used.has(q)); if (!spot) return;
  const look = group ? { kind: 'old', skin: pick(SKINS), hair: '#a0a0a8', hairStyle: 2, top: pick(['#7a5a8a', '#5a6a8a', '#8a5a4a', '#f7f3ea']), bottom: '#2b2b33' } : randomLook(Math.random);
  const n = mkNPC({ role: 'pilgrim', look, x: 568 + i * 8, y: 1000 + i * 6, speed: group ? 20 : 30, talk: group ? NPC_LINES.rosaryGroup : NPC_LINES.pilgrim });
  n.spot = spot; pilgrims.push(n);
  runScript(n, [{ to: spot }, { wait: group ? rnd(70, 90) : rnd(16, 30), pose: 'kneel', dir: 'up', chant: group }, { pose: 'stand', wait: .8, fn: q => {
    if (Math.random() < .5) { const id = Math.random() < .5 ? 'candlesG1' : 'candlesG2', sl = S.candles[id] = S.candles[id] || []; sl[(Math.random() * 6) | 0] = S.clock + rnd(60, 160); say(q, '✝', 1.2); }
  } }, { to: [568, 1004] }, { fn: q => { pilgrims.splice(pilgrims.indexOf(q), 1); removeNPC(q); } }]);
}
function updateLife(m, dt) {
  const inMass = S.plan.masses.some(ma => m >= ma.start - 8 && m < ma.end + 2);
  // ông từ: thắp nến trước lễ, quét sân, đứng cuối nhà thờ trong lễ
  const n = sacristan;
  if (!n.script && !n.route.length) {
    const pre = S.plan.masses.find(ma => m >= ma.start - 22 && m < ma.start - 8);
    if (pre && n.litFor !== S.dayIdx + ':' + pre.start) {
      n.litFor = S.dayIdx + ':' + pre.start;
      runScript(n, [{ to: [620, 200], tool: 'taper' }, { wait: 2.5, dir: 'up' }, { walk: [[536, 200]] }, { wait: 2.5, dir: 'up' }, { tool: null, wait: .4 }]);
    } else if (inMass) { if (dist(n.x, n.y, 604, 606) > 3) runScript(n, [{ to: [604, 606], tool: null }, { wait: .5, dir: 'up' }]); else n.dir = 'up'; }
    else if ((m >= 480 && m < 660) || (m >= 840 && m < 1000)) runScript(n, [{ to: pick(SWEEP_PTS), tool: 'broom' }, { wait: rnd(4, 9), sweep: true, dir: pick(['left', 'right', 'down']) }]);
    else if (dist(n.x, n.y, 790, 232) > 3) runScript(n, [{ to: [790, 232], tool: null }, { wait: .5, dir: 'down' }]);
  }
  // chú làm vườn tưới hoa
  const gw = (m >= 450 && m < 630) || (m >= 900 && m < 990);
  if (gw && gardener.hidden) { gardener.hidden = false; gardener.x = 568; gardener.y = 1000; gardener.script = null; }
  if (!gardener.hidden && !gardener.script && !gardener.route.length) {
    if (gw) { const [q, d] = pick(BEDS); runScript(gardener, [{ to: q, tool: null }, { wait: rnd(5, 10), dir: d, tool: 'can' }]); }
    else runScript(gardener, [{ to: [568, 1004], tool: null }, { fn: q => { q.hidden = true; } }]);
  }
  // khách tham quan
  visitors.forEach((v, i) => {
    const win = m >= 540 + i * 50 && m < 1000 - i * 40 && !inMass;
    if (win && v.hidden && Math.random() < dt * .02) { v.hidden = false; v.x = 568; v.y = 1000; v.look = randomLook(Math.random); v.todo = 3 + (Math.random() * 2 | 0); v.script = null; }
    if (v.hidden || v.script || v.route.length) return;
    if (v.todo-- > 0 && win) { const a = pick(VISIT); runScript(v, [{ to: a.p }, { wait: rnd(5, 12), dir: a.d, pose: a.pose || 'stand', say: a.say && Math.random() < .6 ? pick(a.say) : null }, { pose: 'stand' }]); }
    else runScript(v, [{ to: [568, 1004] }, { fn: q => { q.hidden = true; } }]);
  });
  // thiếu nhi chơi ở sân sau giờ giáo lý
  const play = (m >= 636 && m < 700) || (m >= 1000 && m < 1044);
  playKids.forEach((k, i) => {
    if (play && k.hidden) { k.hidden = false; k.x = 952 + i * 8; k.y = 880; k.script = null; }
    if (k.hidden || k.script || k.route.length) return;
    if (play) runScript(k, [{ to: pick(PLAY_PTS) }, { wait: rnd(.3, 1.6), say: Math.random() < .2 ? pick(NPC_LINES.playkid) : null }]);
    else runScript(k, [{ to: [568, 1004] }, { fn: q => { q.hidden = true; } }]);
  });
  // khách hành hương hang đá; nhóm các bà lần chuỗi lúc 16:00
  if (!inMass && m >= 480 && m < 1020 && pilgrims.length < 2 && Math.random() < dt * .012) spawnPilgrim(false);
  if (m >= 960 && m < 963 && S._rosaryDay !== S.dayIdx) { S._rosaryDay = S.dayIdx; for (let i = 0; i < 3; i++) spawnPilgrim(true, i); }
}

/* ==================================================================
   LỄ HỘI GIÁNG SINH: CHỢ, SÂN KHẤU VÀ NGƯỜI TRONG CHỢ
   Lễ hội luôn diễn ra: quầy mở suốt, cây thông luôn sáng, sân khấu chạy chương trình nối tiếp (SHOW)
   theo S.showSec (giây thật; chơi online thì lấy theo đồng hồ chung của phòng).
   ================================================================== */
S.park = { r: Object.fromEntries(RIDES.map(r => [r.id, Array(r.slots).fill(null)])), loaded: {}, fw: [], bump: null };
S.parkT = 0;
S.xm = { on: true, open: true, lightsOn: true, treeLit: true, crecheLights: true, lambs: 0, orn: 0, strawN: 3, wreath: 4, christ: true,
  playOn: false, playBaby: false, playK: 0, carolOn: false, danceOn: false, drawOn: false, show: null, showCycle: -1, showSeg: '', riders: [], wheel: [], snow: [] };
S.showSec = 0;
function XM() {   // tiến trình của người chơi ở lễ hội (đồ treo cây thông, chiên ở hang đá, kẹo ông già Noel)
  if (!P.xmas || P.xmas.v !== 2) P.xmas = { v: 2, orn: (P.xmas && P.xmas.orn) || 0, lambs: (P.xmas && P.xmas.lambs) || 0, candyDay: -1 };
  return P.xmas;
}
const MK_GATE = [1408, 1010], PARISH_GATE = [568, 1004];
const STAGE_C = [1536, 830], TREE_C = [1400, 724], CAR_C = [1720, 634], CAR_FRONT = [1720, 676];
const BALLOON_C = ['#ff5a5a', '#58a6ff', '#ffd84a', '#5be08a', '#c78bff', '#ff9ac0'];
const toGate = n => pathTo(n.x, n.y, MK_GATE[0], MK_GATE[1]).concat([MK_GATE]);
const onStage = n => n.x > 1450 && n.x < 1620 && n.y > 760 && n.y < 866;
const STAGE_SIDE = [1440, 804];
/* đưa người lên/xuống sân khấu qua lối bên trái sân khấu */
function goStage(n, spot, dir, viaSide) {
  if (n.route.length) return false;
  if (dist(n.x, n.y, spot[0], spot[1]) < 3) { if (dir) n.dir = dir; return true; }
  const cross = viaSide && onStage(n) !== (spot[0] > 1450 && spot[0] < 1620 && spot[1] > 760 && spot[1] < 866);
  walk(n, cross ? [STAGE_SIDE, spot] : [spot], q => { if (dir) q.dir = dir; });
  return false;
}
// người bán: luôn đứng ở quầy (tạo sau khi bản đồ đã dựng, vì vị trí quầy tính trong buildMarket)
const xVendors = [];
function spawnVendors() {
  KIOSKS.forEach((k, i) => {
    const r = mulberry(i * 97 + 13), look = randomLook(r, ['aodai', 'normal', 'old', 'normal', 'aodai'][i % 5]);
    look.top = k.c === '#f7f3ea' ? '#c8352e' : k.c; if (i % 3 === 0) look.hat = true;
    xVendors.push(mkNPC({ name: k.vendor, role: 'xvendor', shop: k.kind, kiosk: k, st: 'on', x: k.vx, y: k.vy, dir: 'down', talk: shopLines(k.kind), look }));
  });
}
const xTeacher = mkNPC({ name: 'Chị Hoa', role: 'teacher', st: 'on', x: 1208, y: 641, dir: 'down', talk: XM_LINES.teacher, look: { kind: 'normal', skin: SKINS[1], hair: '#2e2018', hairStyle: 1, top: '#3f9a4a', bottom: '#1f2f4a', hat: true } });
const xSanta = mkNPC({ name: 'Ông già Noel', role: 'santa', st: 'on', x: 1467, y: 692, dir: 'down', pose: 'sit', talk: XM_LINES.santa, look: { kind: 'santa', skin: SKINS[1], hair: '#f4f0e6', hairStyle: 0, top: '#c8352e', bottom: '#c8352e' } });
const MC_HOME = [1446, 874];
const xMC = mkNPC({ name: 'Anh Toàn', role: 'mc', st: 'on', speed: 40, x: MC_HOME[0], y: MC_HOME[1], dir: 'up', tool: 'mic', talk: XM_LINES.mc, look: { kind: 'normal', skin: SKINS[1], hair: '#1a1420', hairStyle: 0, top: '#c8352e', bottom: '#2b2b33', hat: true } });
const xCarolers = Array.from({ length: 6 }, (_, i) => mkNPC({ name: i ? '' : 'Ca đoàn Cêcilia', role: 'caroler', st: 'on', speed: 34, x: 1470 + i * 24, y: 770, back: [1470 + i * 24, 770], spot: [1482 + i * 21, 808 + (i % 2) * 6], talk: XM_LINES.carol, look: Object.assign(randomLook(Math.random), { kind: 'choir', top: '#a8262c' }) }));
const HOME_SPOTS = [[1300, 772, 'right'], [1322, 782, 'up'], [1342, 774, 'up'], [1362, 784, 'up'], [1382, 776, 'up']];
const xAnna = mkNPC({ name: 'Sơ Anna', role: 'anna', st: 'on', x: HOME_SPOTS[0][0], y: HOME_SPOTS[0][1], dir: 'right', talk: XM_LINES.anna, look: { kind: 'nun', skin: SKINS[2], hair: '#1a1420', hairStyle: 0, top: '#e8e4dc', bottom: '#e8e4dc' } });
const xHomeKids = HOME_SPOTS.slice(1).map(([x, y, d]) => mkNPC({ role: 'homekid', st: 'on', speed: 30, x, y, dir: d, home: [x, y, d], talk: XM_LINES.homekid, look: Object.assign(randomLook(Math.random), { kind: 'kid', hat: Math.random() < .5 }) }));
const LANTERN_PTS = [[1340, 730], [1460, 730], [1400, 764], [1320, 716], [1480, 740], [1360, 784], [1300, 740], [1250, 716]];
const xLanternKids = Array.from({ length: 3 }, (_, i) => mkNPC({ role: 'playkid', st: 'on', speed: 46, x: LANTERN_PTS[i][0], y: LANTERN_PTS[i][1], talk: NPC_LINES.playkid, look: Object.assign(randomLook(Math.random), { kind: 'kid' }) }));
const DANCE_SPOTS = [[1488, 822], [1512, 812], [1536, 824], [1560, 812], [1584, 822], [1520, 840], [1552, 840]];
const xDancers = xHomeKids.concat(xLanternKids);
const xBuskers = [['Anh Nam', '#2f4a7a', 1452], ['Chị Ly', '#7a2f4a', 1492]].map(([name, top, x], i) => mkNPC({ name, role: 'busker', st: 'on', x, y: 396, dir: 'down', tool: i ? 'jbell' : 'guitar', talk: XM_LINES.busker, look: { kind: 'normal', skin: SKINS[i + 1], hair: '#1a1420', hairStyle: i ? 1 : 0, top, bottom: '#2b2b33', hat: true } }));
const xBalloonMan = mkNPC({ name: 'Chú bán bóng bay', role: 'balloonman', st: 'on', speed: 18, x: 1300, y: 820, tool: 'balloons', talk: XM_LINES.balloonman, look: { kind: 'old', skin: SKINS[3], hair: '#a0a0a8', hairStyle: 0, top: '#5c8fd6', bottom: '#3a3450', hat: true } });
const ACTOR = (name, look, tool) => mkNPC({ name, role: 'actor', st: 'on', speed: 30, x: 1494, y: 772, look, tool0: tool || null, talk: ['Con đang diễn mà!'] });
const xActors = {
  mary: ACTOR('Đức Maria', { kind: 'nun', veil: '#5c8fd6', skin: SKINS[0], hair: '#1a1420', hairStyle: 1, top: '#ece8df', bottom: '#ece8df' }),
  joseph: ACTOR('Thánh Giuse', { kind: 'normal', skin: SKINS[2], hair: '#2e2018', hairStyle: 0, top: '#8a5a32', bottom: '#6e7a4a' }, 'staff'),
  inn: ACTOR('Chủ quán trọ', { kind: 'old', skin: SKINS[3], hair: '#a0a0a8', hairStyle: 3, top: '#5a4a3a', bottom: '#2b2b33' }),
  ang1: ACTOR('Thiên thần', { kind: 'angel', skin: SKINS[1], hair: '#2e2018', hairStyle: 1, top: '#f7f3ea', bottom: '#f7f3ea' }),
  ang2: ACTOR('', { kind: 'angel', skin: SKINS[0], hair: '#4a3020', hairStyle: 0, top: '#f7f3ea', bottom: '#f7f3ea' }),
  sh1: ACTOR('Mục đồng', { kind: 'kid', skin: SKINS[3], hair: '#1a1420', hairStyle: 0, top: '#8a6a4a', bottom: '#5a4a3a' }, 'staff'),
  sh2: ACTOR('', { kind: 'kid', skin: SKINS[2], hair: '#2e2018', hairStyle: 3, top: '#5a7a3a', bottom: '#5a4a3a' }, 'staff'),
  k1: ACTOR('Ba Vua', { kind: 'normal', skin: SKINS[4], hair: '#1a1420', hairStyle: 0, top: '#7b3fa8', bottom: '#2b2b33' }, 'crown'),
  k2: ACTOR('', { kind: 'normal', skin: SKINS[1], hair: '#4a3020', hairStyle: 0, top: '#e8c45a', bottom: '#5a4a3a' }, 'crown'),
  k3: ACTOR('', { kind: 'normal', skin: SKINS[2], hair: '#2e2018', hairStyle: 3, top: '#c8352e', bottom: '#2b2b33' }, 'crown'),
};
Object.values(xActors).forEach((a, i) => { a.back = [1494 + i * 9, 772]; a.x = a.back[0]; a.tool = a.tool0; });
const xShoppers = [];
/* người trượt băng: chạy vòng elip trên sân, mỗi người một tốc độ */
const xSkaters = Array.from({ length: 12 }, (_, i) => { const r = mulberry(i * 31 + 5), kid = i % 3 === 0, look = randomLook(r, kid ? 'kid' : undefined); if (i % 2) look.hat = true;
  return mkNPC({ role: 'skater', st: 'on', x: 2184, y: 608, look, talk: ['Trơn quá, cẩn thận nha!', 'Vui ghê!', 'Tui mới tập trượt thôi.', 'Nắm tay nhau trượt cho khỏi té!', 'Giáng Sinh mà có sân băng, như ở trời Âu!'],
    sk: { a: i / 12 * Math.PI * 2, w: (.25 + r() * .2) * (i % 4 === 1 ? -1 : 1), rx: 70 + r() * 80, ry: 40 + r() * 50, wob: r() * 6 } }); });
function skaterTick(dt) {
  const ice = MKT.ice, cx = (ice[0] + ice[2]) / 2, cy = (ice[1] + ice[3]) / 2;
  for (const n of xSkaters) {
    const k = n.sk; k.a += k.w * dt;
    const nx = cx + Math.cos(k.a) * k.rx, ny = cy + Math.sin(k.a) * k.ry + Math.sin(S.t * .7 + k.wob) * 4, dx = nx - n.x, dy = ny - n.y;
    n.x = nx; n.y = ny; n.moving = false; n.pose = 'stand';
    if (Math.abs(dx) + Math.abs(dy) > .01) n.dir = Math.abs(dx) > Math.abs(dy) * 1.4 ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    n.frame = Math.sin(S.t * 2.2 + k.wob) > .6 ? 1 : 0;
  }
}
const onIce = (x, y) => MKT.ice && x > MKT.ice[0] && x < MKT.ice[2] && y > MKT.ice[1] && y < MKT.ice[3];
const AUDIENCE = [[1484, 900], [1508, 904], [1540, 900], [1566, 904], [1592, 900], [1520, 932], [1560, 934], [1600, 930], [1470, 920], [1620, 910]];
/* Kịch bản diễn nguyện: [tiến độ 0..1, vai, tới đâu ('back' = hậu trường), hướng, tư thế, lời] */
const XPLAY = [
  [0.00, 'mc', [1470, 852], 'down', 'stand', 'Kính chào cộng đoàn! Mời mọi người xem diễn nguyện Giáng Sinh của các em thiếu nhi.'],
  [0.09, 'mc', null, null, null, 'Thánh Giuse và Đức Maria về Bêlem khai sổ, nhưng chẳng còn chỗ trọ…'],
  [0.12, 'joseph', [1484, 818], 'right'], [0.12, 'mary', [1474, 826], 'right'],
  [0.17, 'joseph', [1580, 816], 'right', 'stand', 'Xin cho chúng tôi trọ một đêm…'], [0.17, 'mary', [1566, 824], 'right'],
  [0.21, 'inn', [1600, 806], 'left', 'stand', 'Hết chỗ rồi! Ra chuồng bò ngoài kia mà nghỉ.'],
  [0.28, 'inn', 'back'],
  [0.29, 'joseph', [1552, 812], 'down'], [0.29, 'mary', [1524, 816], 'down', 'kneel'],
  [0.34, 'mc', null, null, null, 'Đức Maria sinh con trai đầu lòng, lấy tã bọc và đặt nằm trong máng cỏ.'],
  [0.45, 'mc', null, null, null, 'Ngoài đồng, các mục đồng đang thức canh đàn chiên…'],
  [0.45, 'sh1', [1478, 842], 'right'], [0.45, 'sh2', [1490, 852], 'right'],
  [0.50, 'ang1', [1504, 796], 'down', 'stand', 'Đừng sợ! Này tôi báo cho anh em một tin mừng trọng đại!'], [0.50, 'ang2', [1570, 796], 'down'],
  [0.56, 'ang2', null, null, null, 'Vinh danh Thiên Chúa trên các tầng trời!'],
  [0.60, 'sh1', [1506, 834], 'up', 'kneel', 'Ta sang Bêlem xem sự việc đã xảy ra!'], [0.60, 'sh2', [1520, 842], 'up', 'kneel'],
  [0.70, 'mc', null, null, null, 'Các nhà đạo sĩ theo ngôi sao lạ đến thờ lạy Hài Nhi.'],
  [0.72, 'k1', [1552, 838], 'up', 'kneel'], [0.74, 'k2', [1568, 844], 'up', 'kneel', 'Chúng tôi đến để thờ lạy Người.'], [0.76, 'k3', [1584, 838], 'up', 'kneel'],
  [0.88, '*', null, 'down', 'stand', '♪'],
  [0.92, 'mc', null, null, null, 'Mừng Chúa Giáng Sinh! Cảm ơn các em và cảm ơn cộng đoàn!'],
];
function playTick(sh) {
  const xm = S.xm, on = sh.cur.id === 'play', actors = Object.values(xActors);
  xm.playOn = on;
  if (!on) {
    xm.playK = 0; xm.playBaby = false;
    actors.forEach(a => { a.pose = 'stand'; goStage(a, a.back, 'down'); });
    return;
  }
  const p = sh.p; xm.playBaby = p >= .32;
  while (xm.playK < XPLAY.length && XPLAY[xm.playK][0] <= p) {
    const [kp, who, to, dir, pose, txt] = XPLAY[xm.playK++], late = p - kp > .04;
    for (const n of who === '*' ? actors : [who === 'mc' ? xMC : xActors[who]]) {
      const done = q => { if (dir) q.dir = dir; if (pose) q.pose = pose; };
      if (to) { const q = to === 'back' ? n.back : to; if (late) { n.x = q[0]; n.y = q[1]; n.route = []; done(n); } else walk(n, [q], done); }
      else done(n);
      if (txt && !late) say(n, txt, who === 'mc' ? 5 : 3.5);
    }
  }
}
const DRAW_PRIZES = ['teddy', 'globe', 'cotton', 'balloon', 'hat', 'buche', 'jbell', 'star'];
/* chương trình sân khấu: người dẫn, ca đoàn, thiếu nhi múa, bốc thăm */
function showTick(dt) {
  const sh = showAt(S.showSec), xm = S.xm, id = sh.cur.id, seg = sh.cycle + ':' + sh.cur.s;
  const fresh = xm.showSeg !== seg; xm.showSeg = seg; xm.show = sh;
  xm.carolOn = id === 'carol'; xm.danceOn = id === 'dance'; xm.drawOn = id === 'draw';
  const nearStage = areaAt(player.x, player.y).id === 'market' && dist(player.x, player.y, STAGE_C[0], STAGE_C[1]) < 260;
  if (fresh) {
    if (id === 'intro') say(xMC, 'Xin chào cả nhà! Chương trình văn nghệ mừng Chúa Giáng Sinh sắp bắt đầu!', 5);
    if (id === 'carol') say(xMC, 'Xin mời ca đoàn Cêcilia với những bài thánh ca Giáng Sinh!', 4);
    if (id === 'draw') { say(xMC, 'Đến giờ bốc thăm may mắn rồi! Ai đang đứng gần sân khấu nhớ chú ý nha!', 5); xm.drawn = false; }
    if (id === 'dance') say(xMC, 'Xin mời các em thiếu nhi với tiết mục múa «Jingle Bells»!', 4);
    if (fresh && nearStage && id !== 'rest' && sh.p < .2) toast('🎭 Sân khấu: ' + sh.cur.name, 'gold');
  }
  // người dẫn chương trình
  const mcSpot = id === 'intro' || id === 'draw' ? [1536, 852] : id === 'play' ? null : MC_HOME;
  if (mcSpot) { if (goStage(xMC, mcSpot, mcSpot === MC_HOME ? 'up' : 'down', true)) xMC.pose = 'stand'; }
  if (id === 'draw' && !xm.drawn && sh.p > .55) {
    xm.drawn = true;
    const win = nearStage && Math.random() < .5;
    if (win) {
      const it = pick(DRAW_PRIZES), d = XITEMS[it]; P.items[it] = (P.items[it] || 0) + 1; save();
      say(xMC, 'Xin chúc mừng ' + P.name + '! Phần quà là ' + d.name.toLowerCase() + '!', 5); SFX.chime(); toast('🎉 Bạn trúng thưởng: ' + d.icon + ' ' + d.name + '!', 'gold'); P.peace = Math.min(100, P.peace + 5);
    } else {
      const lucky = xShoppers.filter(n => !n.hidden && dist(n.x, n.y, STAGE_C[0], STAGE_C[1]) < 220);
      say(xMC, 'Xin chúc mừng vị khách mặc áo ' + (lucky.length ? 'đứng gần sân khấu' : 'đỏ') + '! Mời lên nhận quà!', 5);
      if (lucky.length) say(pick(lucky), pick(['Tui trúng rồi!', 'Trời ơi vui quá!', 'Cảm ơn ban tổ chức!']), 3);
      if (nearStage) toast('Lần này chưa trúng — chờ lượt bốc thăm sau nha!');
    }
  }
  // ca đoàn
  xCarolers.forEach(c => { c.pose = 'stand'; if (goStage(c, xm.carolOn ? c.spot : c.back, 'down') && xm.carolOn && Math.random() < dt * .25) say(c, pick(XM_LINES.carol), 1.4); });
  // thiếu nhi múa trên sân khấu; ngoài giờ múa thì về chỗ chơi
  xDancers.forEach((k, i) => {
    if (xm.danceOn) {
      k.script = null; k.tool = null;
      if (goStage(k, DANCE_SPOTS[i], 'down', true)) { const b = Math.floor(S.showSec * 2.4 + i * .5); k.dir = ['down', 'left', 'down', 'right'][b % 4]; k.pose = b % 8 === 7 ? 'kneel' : 'stand'; if (Math.random() < dt * .1) say(k, pick(['♪', '♫', 'Jingle!']), 1); }
    } else if (onStage(k) || k.backFromStage) {
      k.pose = 'stand'; k.backFromStage = !goStage(k, k.home || LANTERN_PTS[i % LANTERN_PTS.length], k.home ? k.home[2] : 'down', true);
    }
  });
  playTick(sh);
}
/* điểm khách đi chợ ghé: quầy, cây thông, ông già Noel, vòng quay, khán giả khi có chương trình */
function mktPOIs() {
  const L = KIOSKS.map(k => ({ p: [k.fx + rnd(-10, 10), k.fy + rnd(0, 6)], d: 'up', k: k.kind }));
  L.push({ p: [TREE_C[0] + rnd(-24, 24), TREE_C[1] + rnd(0, 8)], d: 'up' }, { p: [1326 + rnd(-4, 4), 716], d: 'up' }, { p: [1467 + rnd(-10, 10), 716], d: 'up', k: 'santa' });
  L.push({ p: [1600 + rnd(-30, 30), 660 + rnd(0, 6)], d: 'up' }, { p: [1836 + rnd(-30, 30), 730 + rnd(0, 6)], d: 'up' }, { p: [CAR_FRONT[0] + rnd(-30, 30), CAR_FRONT[1] + rnd(0, 10)], d: 'up' }, { p: [1472 + rnd(-30, 30), 420 + rnd(0, 6)], d: 'up' });
  // xem trượt băng, ngắm tháp quay, đứng bàn uống ca cao
  for (let i = 0; i < 4; i++) L.push({ p: [2040 + rnd(0, 290), 738 + rnd(0, 8)], d: 'up' });
  L.push({ p: [2184 + rnd(-40, 40), 918 + rnd(0, 8)], d: 'up' });
  for (const [x, y] of MKT.tables) L.push({ p: [x + pick([-9, 9]), y + 2], d: 'up', k: 'punch', stay: Math.random() < .5 });
  // khu trò chơi: đứng chơi ở gian (ghé hai lần nhiều hơn quầy thường)
  for (const b of ARC.booths) for (let i = 0; i < 2; i++) L.push({ p: [b.ix + rnd(-16, 16), b.iy + rnd(-2, 4)], d: 'up', k: 'arcade', stay: Math.random() < .4 });
  L.push({ p: [ARC.board.ix + rnd(-14, 14), ARC.board.iy + rnd(0, 4)], d: 'up' });
  const sh = S.xm.show;
  if (sh && sh.cur.id !== 'rest') for (let i = 0; i < 10; i++) L.push({ p: pick(AUDIENCE).map(v => v + rnd(-5, 5)), d: 'up', stay: true });
  return L;
}
/* cầm gì sau khi ghé quầy */
function shopperTool(n, k) {
  if (!k) return;
  if (k === 'santa') { n.tool = 'cotton'; return; }
  if (k === 'arcade') { if (Math.random() < .5) say(n, pick(['Trúng rồi!', 'Thêm ván nữa!', 'Kỷ lục mới!', 'Suýt nữa…', '🪙🪙', 'Vui ghê!']), 2); return; }
  if (Math.random() < .35) return;
  const d = XITEMS[k]; if (!d) return;
  if (k === 'balloon') n.tool = 'balloon:' + pick(BALLOON_C);
  else if (k === 'star' || k === 'paperlantern') n.tool = S.night > .2 ? (k === 'star' ? 'lantern' : 'paperlantern') : 'bag';
  else if (k === 'cotton') n.tool = 'cotton';
  else if (d.drink) n.tool = 'cup';
  else if (!d.food) n.tool = Math.random() < .3 ? 'gift' : 'bag';
}
function spawnShopper(pre) {
  const r = Math.random, kid = r() < .22, look = randomLook(r, kid ? 'kid' : r() < .14 ? 'old' : undefined);
  if (r() < .3) look.hat = true;
  const start = r() < .72 ? MK_GATE : PARISH_GATE;
  const n = mkNPC({ role: 'shopper', x: start[0] + rnd(-8, 8), y: start[1], speed: rnd(24, 36), talk: XM_LINES.shopper, look });
  if (kid && r() < .5) n.tool = 'balloon:' + pick(BALLOON_C);
  const steps = [];
  if (pre) { const a = pick(mktPOIs()); n.x = a.p[0]; n.y = a.p[1]; n.dir = a.d; steps.push({ wait: rnd(1, 10) }); }
  for (let i = 0, k = 2 + (r() * 4 | 0); i < k; i++) {
    const a = pick(mktPOIs());
    steps.push({ to: a.p }, { wait: a.stay ? rnd(25, 60) : rnd(3, 9), dir: a.d, say: r() < .25 ? pick(XM_LINES.shopper) : null, fn: q => shopperTool(q, a.k) });
  }
  steps.push({ to: start }, { fn: q => { xShoppers.splice(xShoppers.indexOf(q), 1); removeNPC(q); } });
  runScript(n, steps); xShoppers.push(n);
}
/* vòng quay ngựa gỗ: các em nhỏ thay nhau cưỡi; người chơi cưỡi thì chiếm một con ngựa */
function carouselTick(dt) {
  const xm = S.xm, R6 = xm.riders;
  xm.carT = (xm.carT || 0) - dt;
  syncPeerRides();
  if (xm.carT <= 0) { xm.carT = 25; for (let i = 0; i < 6; i++) if (!(R6[i] && (R6[i].me || R6[i].peer))) R6[i] = Math.random() < .55 ? { look: Object.assign(randomLook(Math.random), { kind: 'kid', hat: Math.random() < .3 }) } : null; }
  xm.wheelT = (xm.wheelT || 0) - dt;
  if (xm.wheelT <= 0) { xm.wheelT = 30; for (let i = 0; i < 8; i++) if (!(xm.wheel[i] && (xm.wheel[i].me || xm.wheel[i].peer))) xm.wheel[i] = Math.random() < .6 ? { look: randomLook(Math.random) } : null; }
  if (player.ride && player.ride.wheel) {
    const rd = player.ride, a = S.t * .22 + rd.slot / 8 * Math.PI * 2, F = MKT.ferris;
    player.x = F.x + 52 + Math.cos(a) * 46; player.y = F.y + F.h - 62 + Math.sin(a) * 46 + 14;
    rd.t -= dt;
    if (rd.t <= 0) { xm.wheel[rd.slot] = null; player.ride = null; player.x = F.ix; player.y = F.iy; player.dir = 'down'; player.pose = 'stand'; P.peace = Math.min(100, P.peace + 5); toast('🎡 Từ trên cao nhìn xuống cả phiên chợ lung linh! Bình an +5'); }
  } else if (player.ride && !player.ride.park) {
    const rd = player.ride, a = S.t * .9 + rd.slot / 6 * Math.PI * 2;
    player.x = CAR_C[0] + Math.cos(a) * 38; player.y = CAR_C[1] + Math.sin(a) * 16;
    rd.t -= dt;
    if (rd.t <= 0) { R6[rd.slot] = null; player.ride = null; player.x = CAR_FRONT[0]; player.y = CAR_FRONT[1]; player.dir = 'down'; player.pose = 'stand'; P.peace = Math.min(100, P.peace + 4); toast('🎠 Vui quá! Bình an +4'); }
  }
}
/* tuyết bông nhân tạo rơi trên chợ */
function snowTick(dt) {
  const sn = S.xm.snow, inMk = areaAt(player.x, player.y).id === 'market';
  while (inMk && sn.length < 90) sn.push({ x: Math.random() * VW, y: Math.random() * VH, v: 8 + Math.random() * 14, ph: Math.random() * 6, s: Math.random() < .2 ? 2 : 1 });
  if (!inMk) sn.length = 0;
  for (const f of sn) { f.y += f.v * dt; f.x += Math.sin(S.t + f.ph) * 6 * dt; if (f.y > VH) { f.y = -2; f.x = Math.random() * VW; } }
}
function updateXmas(m, dt) {
  const xm = S.xm, px = XM();
  xm.lambs = px.lambs; xm.orn = px.orn; xm.lightsOn = true;
  showTick(dt); carouselTick(dt); snowTick(dt); skaterTick(dt);
  // người bán chào khách đi ngang
  for (const v of xVendors) if (!v.bubbleT && Math.random() < dt * .012 && dist(v.x, v.y, player.x, player.y) < 110) say(v, pick(v.talk), 3);
  if (Math.random() < dt * .04) { const v = pick(xVendors); if (!v.bubbleT) say(v, pick(v.talk), 3); }
  // ông già Noel
  xSanta.pose = 'sit'; xSanta.dir = 'down'; if (Math.random() < dt * .05) say(xSanta, pick(XM_LINES.santa), 3);
  // nhóm hát rong
  xBuskers.forEach((b, i) => { b.dir = 'down'; if (Math.random() < dt * .2) say(b, pick(XM_LINES.busker), 1.6); });
  // trẻ con chạy quanh cây thông (tối cầm đèn ngôi sao, ngày cầm bóng bay)
  xLanternKids.forEach((k, i) => {
    if (xm.danceOn || k.backFromStage || k.script || k.route.length) return;
    runScript(k, [{ to: pick(LANTERN_PTS), tool: S.night > .2 ? 'lantern' : 'balloon:' + BALLOON_C[i] }, { wait: rnd(.3, 1.5), say: Math.random() < .12 ? pick(['Đèn của tui đẹp hơn!', 'Rước đèn nè!', 'Giáng Sinh vui quá!']) : null }]);
  });
  // chú bán bóng bay đi quanh quảng trường
  if (!xBalloonMan.script && !xBalloonMan.route.length) runScript(xBalloonMan, [{ to: pick([[1300, 820], [1250, 760], [1360, 560], [1600, 560], [1700, 720], [1500, 690], [1240, 880]]) }, { wait: rnd(4, 10), say: Math.random() < .5 ? pick(XM_LINES.balloonman) : null }]);
  // khách đi chợ: lúc nào cũng đông, tối đông hơn
  const inMass = S.plan.masses.some(ma => m >= ma.start - 8 && m < ma.end);
  const want = inMass ? 32 : m >= 1020 ? 72 : 58;
  if (!xm.prefilled) { xm.prefilled = true; for (let i = 0; i < 50; i++) spawnShopper(true); }
  if (xShoppers.length < want && Math.random() < dt * 1.2) spawnShopper(false);
}

/* Chim bồ câu ở quảng trường (bay khi lại gần) và bướm trên bồn hoa */
const doves = Array.from({ length: 8 }, (_, i) => { const hx = 520 + Math.random() * 120, hy = 704 + Math.random() * 30; return { hx, hy, x: hx, y: hy, z: 0, st: 'peck', t: Math.random() * 3, dir: Math.random() < .5 ? -1 : 1, peck: 0 }; });
const butterflies = [[440, 740], [576, 790], [712, 846], [400, 925], [780, 925], [160, 270]].map(([cx, cy], i) => ({ cx, cy, ph: i * 1.7, c: ['#ffffff', '#ffd84a', '#ff9a3c', '#c78bff', '#9fd2ee', '#ffffff'][i] }));
function updateCritters(dt) {
  for (const d of doves) {
    d.t -= dt;
    const pd = S.started ? dist(d.x, d.y, player.x, player.y) : 999;
    if (S.night > .4 && d.st !== 'gone') { d.st = 'gone'; d.t = 30; continue; }
    if (d.st === 'peck') {
      const near = Math.min(pd, ...npcs.filter(n => !n.hidden && n.moving && Math.abs(n.y - d.y) < 30).map(n => dist(d.x, d.y, n.x, n.y)));
      if (near < 22) { d.st = 'fly'; const a = Math.random() * Math.PI * 2; d.vx = Math.cos(a) * 60; d.vy = -30 - Math.random() * 30; d.t = rnd(2.5, 4); if (pd < 40) SFX.flap && SFX.flap(); continue; }
      if (d.t <= 0) { d.t = rnd(.4, 2); if (Math.random() < .5) { d.tx = clamp(d.x + rnd(-12, 12), d.hx - 40, d.hx + 40); d.ty = clamp(d.y + rnd(-8, 8), d.hy - 14, d.hy + 18); } else d.peck = .35; }
      if (d.tx !== undefined) { const dx = d.tx - d.x, dy = d.ty - d.y, l = Math.hypot(dx, dy); if (l > .6) { d.x += dx / l * 16 * dt; d.y += dy / l * 16 * dt; d.dir = dx < 0 ? -1 : 1; } else d.tx = undefined; }
      if (d.peck > 0) d.peck -= dt;
    } else if (d.st === 'fly') { d.x += d.vx * dt; d.y += d.vy * dt * .5; d.z += 34 * dt; d.dir = d.vx < 0 ? -1 : 1; if (d.t <= 0) { d.st = 'gone'; d.t = rnd(8, 20); } }
    else if (d.st === 'gone') { if (d.t <= 0 && S.night < .3 && dist(d.hx, d.hy, player.x, player.y) > 100) { d.st = 'land'; d.x = d.hx + rnd(-30, 30); d.y = d.hy + rnd(-10, 14); d.z = 60; } }
    else if (d.st === 'land') { d.z -= 45 * dt; if (d.z <= 0) { d.z = 0; d.st = 'peck'; d.t = 1; } }
  }
}
function drawDove(g, d, t) {
  if (d.st === 'gone') return;
  const x = Math.round(d.x), y = Math.round(d.y), z = Math.round(d.z), fl = d.dir < 0;
  const P = (c, a, b, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(fl ? x - a - w + 1 : x + a, y + b, w, h); };
  if (z > 0) { g.fillStyle = 'rgba(24,14,36,.2)'; g.fillRect(x - 2, y, 4, 1); }
  const by = -3 - z;
  P('#2a2434', -3, by - 1, 7, 4); P('#d8d8e2', -2, by, 5, 2); P('#9a9aaa', -2, by + 1, 3, 1);
  const hd = d.st === 'peck' && d.peck > 0 ? 1 : 0;
  P('#2a2434', 2, by - 2 + hd, 3, 3); P('#b8b8c8', 3, by - 1 + hd, 1, 1); P('#7a9a8a', 2, by + hd, 1, 1); P('#e8a050', 4, by + hd, 1, 1);
  if (z > 0) { const up = Math.sin(t * 22 + d.hx) > 0; if (up) { P('#2a2434', -1, by - 4, 3, 3); P('#e8e8f0', 0, by - 3, 1, 2); } else { P('#2a2434', -1, by + 2, 3, 3); P('#e8e8f0', 0, by + 3, 1, 1); } }
  else P('#e8a050', 0, by + 3, 1, 1);
}
function drawButterflies(g, t) {
  if (S.night > .3) return;
  for (const b of butterflies) {
    const x = Math.round(b.cx + Math.sin(t * .6 + b.ph) * 16 + Math.sin(t * 1.9 + b.ph) * 4), y = Math.round(b.cy + Math.sin(t * 1.1 + b.ph * 2) * 8 - 8);
    const o = Math.sin(t * 18 + b.ph) > 0;
    g.fillStyle = '#2a2434'; g.fillRect(x, y, 1, 2);
    g.fillStyle = b.c; if (o) { g.fillRect(x - 2, y - 1, 2, 2); g.fillRect(x + 1, y - 1, 2, 2); } else { g.fillRect(x - 1, y, 1, 2); g.fillRect(x + 1, y, 1, 2); }
  }
}

/* ------------------------------------------------------------------ input */
const keys = {};
let chatOpen = false;
addEventListener('keydown', e => {
  if (!S.started) return;
  if (chatOpen) { if (e.key === 'Escape') closeChat(); return; }
  if (MG.active) { MG.key(e); e.preventDefault(); return; }
  if (modal.open) { modal.key(e); return; }
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (keys[k]) return; keys[k] = true;
  SFX.ctx();
  if (k === 'e' || k === 'enter') interact();
  else if (k === 'k') toggleKneel();
  else if (k === 'f') toggleSit();
  else if (k === 'r') respond();
  else if (k === 'b') greetPeace();
  else if (k === 'p') togglePhone();
  else if (k === 'y') startRosary(false);
  else if (k === 't') { e.preventDefault(); openChat(); }
  else if (k === 'i') openInventory();
  else if (k === 'g') throwSnow();
  else if (k === 'm') toggleMute();
  else if (k === 'n') $('mini').classList.toggle('hide');
  else if (k === 'q') $('quests').classList.toggle('hide');
  else if (k === 'h') showHelp();
  else if (k === ' ') { if (S.massPhase && S.massPhase.homily) { S.alert = Math.min(100, S.alert + 14); } }
  else if (k >= '1' && k <= '4') emote(['🙏', '✝', '😊', '👋'][+k - 1]);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; if (MG.held) MG.held[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

/* ------------------------------------------------------------------ toast / prompt */
function toast(msg, cls = '') {
  const d = document.createElement('div'); d.className = 'toast ' + cls; d.textContent = msg; $('toasts').appendChild(d);
  setTimeout(() => d.classList.add('out'), 3200); setTimeout(() => d.remove(), 3800);
  while ($('toasts').children.length > 5) $('toasts').firstChild.remove();
}

/* ------------------------------------------------------------------ modal */
const modal = {
  open: false, choices: [], onClose: null,
  show(title, html, choices = [], opt = {}) {
    this.open = true; this.choices = choices; this.onClose = opt.onClose || null;
    $('mTitle').textContent = title; $('mBody').innerHTML = html;
    const box = $('mChoices'); box.innerHTML = '';
    choices.forEach((c, i) => {
      const b = document.createElement('button'); b.className = 'btn' + (c.disabled ? ' dis' : '') + (c.on ? ' on' : '');
      b.innerHTML = '<span class="key">' + (i + 1) + '</span> ' + esc(c.label); if (c.sub) b.innerHTML += '<small>' + esc(c.sub) + '</small>';
      b.onclick = () => this.choose(i); box.appendChild(b);
    });
    $('modal').classList.remove('hidden'); pauseSolo(true);
  },
  choose(i) { const c = this.choices[i]; if (!c || c.disabled) { SFX.blip(false); return; } SFX.blip(true); if (!c.keep) this.close(true); c.fn && c.fn(); },
  close(silent) { this.open = false; $('modal').classList.add('hidden'); pauseSolo(false); if (!silent && this.onClose) this.onClose(); },
  key(e) { const n = parseInt(e.key, 10); if (n >= 1 && n <= this.choices.length) this.choose(n - 1); else if (e.key === 'Escape') this.close(); else if (e.key === 'Enter' && this.choices.length === 1) this.choose(0); },
};
$('mClose').onclick = () => modal.close();
function pauseSolo(on) { if (Net.mode === 'solo') S.paused = on; }

/* ------------------------------------------------------------------ người chơi */
const EMO_TXT = { '🙏': 'Bình an!', '✝': '✝' };
function emote(e) { player.emo = e; player.emoT = 2.5; Net.send({ t: 'emo', e }); }
function setBubble(text, t = 3) { player.bubble = text; player.bubbleT = t; }
function inChurch() { return areaAt(player.x, player.y).id === 'church'; }
function toggleKneel() {
  if (player.moving) return;
  if (player.pose === 'kneel') player.pose = player.seat ? 'sit' : 'stand';
  else { player.pose = 'kneel'; player.dir = player.seat ? 'up' : player.dir; }
  checkPostureNow();
}
function toggleSit() {
  if (!player.seat && !player.bench) { toast('Chỉ ngồi được trên ghế. Đến gần hàng ghế và nhấn E.'); return; }
  player.pose = player.pose === 'sit' ? 'stand' : 'sit'; checkPostureNow();
}
function sitAt(seat) {
  if (seat.taken && seat.taken !== 'me') { toast('Chỗ này có người ngồi rồi.'); return; }
  seat.taken = 'me'; player.seat = seat; player.x = seat.x; player.y = seat.y; player.dir = 'up';
  player.pose = S.massPhase ? (S.massPhase.pose === 'kneel' ? 'kneel' : S.massPhase.pose) : 'sit';
  if (!S.massPhase) toast('Bạn đã vào chỗ. F: đứng/ngồi · K: quỳ · E: ra khỏi ghế');
}
function leaveSeat() {
  const s = player.seat; if (!s) return; s.taken = null; player.seat = null; player.pose = 'stand';
  const ly = s.y - 19; player.x = s.x; player.y = boxFree(s.x, ly) ? ly : s.y + 13;
}
function updatePlayer(dt) {
  if (player.ride) { player.moving = false; player.pose = player.ride.st === 'queue' ? 'stand' : 'sit'; return; }
  let dx = 0, dy = 0;
  if (keys['arrowleft'] || keys['a'] || touch.x < -.3) dx -= 1;
  if (keys['arrowright'] || keys['d'] || touch.x > .3) dx += 1;
  if (keys['arrowup'] || keys['w'] || touch.y < -.3) dy -= 1;
  if (keys['arrowdown'] || keys['s'] || touch.y > .3) dy += 1;
  if (S.sleep > 0) { dx = dy = 0; }
  if ((dx || dy) && player.seat) { if (!player._seatHint) { toast('Nhấn E để ra khỏi hàng ghế.'); player._seatHint = 1; } dx = dy = 0; }
  if ((dx || dy) && player.bench) { player.bench = null; player.pose = 'stand'; }
  if (onIce(player.x, player.y)) {   // trên sân băng: trôi theo quán tính
    const sp = 130 * (dx && dy ? .7071 : 1), k = Math.min(1, dt * 1.6);
    player.vx = (player.vx || 0) + (dx * sp - (player.vx || 0)) * k; player.vy = (player.vy || 0) + (dy * sp - (player.vy || 0)) * k;
    if (!dx && !dy) { player.vx *= 1 - dt * .5; player.vy *= 1 - dt * .5; }
    const nx = player.x + player.vx * dt, ny = player.y + player.vy * dt;
    if (boxFree(nx, player.y)) player.x = nx; else player.vx *= -.4;
    if (boxFree(player.x, ny)) player.y = ny; else player.vy *= -.4;
    player.moving = false; player.frame = (dx || dy) && Math.sin(S.t * 5) > .3 ? 1 : 0;
    if (dx || dy) player.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    if (!player._iceHint) { player._iceHint = 1; toast('⛸ Đang trượt băng — buông phím vẫn trôi, nhớ phanh sớm!'); }
    player.x = clamp(player.x, 8, WORLD_W - 8); player.y = clamp(player.y, 8, WORLD_H - 4);
    if (player.emoT > 0) player.emoT -= dt; if (player.bubbleT > 0) player.bubbleT -= dt;
    return;
  }
  player.vx = player.vy = 0;
  player.moving = !!(dx || dy);
  if (player.moving) {
    if (player.pose === 'kneel' || player.pose === 'sit') player.pose = 'stand';
    const wantRun = (keys['shift'] || touch.run) && P.energy > 5;
    player.run = wantRun;
    let sp = wantRun ? 170 : 108; if (dx && dy) sp *= .7071;
    if (wantRun) { P.energy = Math.max(0, P.energy - dt * 4); if (inChurch() && !player._runWarn) { player._runWarn = 8; toast('Không nên chạy trong nhà thờ 🙏', 'warn'); P.peace = Math.max(0, P.peace - 3); } }
    const nx = player.x + dx * sp * dt, ny = player.y + dy * sp * dt;
    if (boxFree(nx, player.y)) player.x = nx; if (boxFree(player.x, ny)) player.y = ny;
    player.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    player.animT += dt * (wantRun ? 2.6 : 1.8); if (player.animT > .11) { player.animT = 0; player.frame = (player.frame + 1) % 8; }
    player.stepT -= dt; if (player.stepT <= 0) { player.stepT = wantRun ? .15 : .22; SFX.step(); }
  } else player.frame = 0;
  if (player._runWarn > 0) player._runWarn -= dt;
  if (player.emoT > 0) player.emoT -= dt; if (player.bubbleT > 0) player.bubbleT -= dt;
  player.x = clamp(player.x, 8, WORLD_W - 8); player.y = clamp(player.y, 8, WORLD_H - 4);
}

/* ------------------------------------------------------------------ tương tác */
let target = null;
function findTarget() {
  if (player.ride && player.ride.park) return player.ride.st === 'run' ? null : { kind: 'pkLeave', label: player.ride.st === 'queue' ? 'Rời hàng chờ (hoàn vé)' : 'Xuống xe (hoàn vé)' };
  const px = player.x, py = player.y; let best = null, bd = 1e9;
  const consider = (o, d, r) => { if (d < r && d < bd) { bd = d; best = o; } };
  for (const p of props) if (p.act && !(p.when === 'xm' && !S.xm.on)) { const ix = p.ix !== undefined ? p.ix : p.x + p.w / 2, iy = p.iy !== undefined ? p.iy : p.y + p.h + 4; consider({ kind: 'prop', p, label: p.label }, dist(px, py, ix, iy), p.ir || 20); }
  for (const n of npcs) if (!n.hidden && n.state !== 'seated' && (n.talk || n.role === 'old' || n.role === 'priest')) consider({ kind: 'npc', n, label: 'Nói chuyện với ' + (n.name || 'giáo dân') }, dist(px, py, n.x, n.y), 18);
  for (const [, p] of Net.peers) if (!p.rd) consider({ kind: 'peer', p, label: 'Gặp ' + p.name }, dist(px, py, p.x, p.y), 22);
  if (S.massPhase && S.massPhase.communion) consider({ kind: 'communion', label: 'Lên nhận Mình Thánh / xin phép lành' }, dist(px, py, priest.x, priest.y + 14), 18);
  for (const l of S.leaves) consider({ kind: 'leaf', l, label: 'Quét lá' }, dist(px, py, l.x, l.y), 14);
  if (!player.seat && inChurch()) {
    const s = seatNear(px, py, 20);
    if (s) consider({ kind: 'seat', s, label: 'Vào ghế ngồi' }, 0, 20);
    else if (!best && py > T16(19) && py < T16(36) && seatNear(px, py, 40) === null && seats.some(q => Math.abs(q.y - 4 - py) < 24 && Math.abs(q.x - px) < 40)) best = { kind: 'seathint', label: 'Ghế quanh đây đã kín — tìm chỗ trống' };
  }
  if (player.seat) best = { kind: 'leave', label: 'Ra khỏi hàng ghế' };
  if (player.bench) best = { kind: 'unbench', label: 'Đứng dậy' };
  return best;
}
function interact() {
  if (!target) return;
  const t = target;
  if (t.kind === 'leave') return leaveSeat();
  if (t.kind === 'pkLeave') return parkLeave(true);
  if (t.kind === 'unbench') { player.bench = null; player.pose = 'stand'; return; }
  if (t.kind === 'seat') return sitAt(t.s);
  if (t.kind === 'seathint') {
    const s = seatNear(player.x, player.y, 2000);
    if (!s) { toast('Nhà thờ đã kín chỗ. Bạn có thể đứng hoặc quỳ ở cuối nhà thờ.', 'warn'); return; }
    S.seatMark = { x: s.x, y: s.y, t: 7 };
    toast('Còn chỗ trống ở hàng ghế thứ ' + (PEW_ROWS.indexOf(s.row) + 1) + (s.side === 'L' ? ' bên trái' : ' bên phải') + ' (mũi tên vàng).');
    return;
  }
  if (t.kind === 'leaf') { S.leaves.splice(S.leaves.indexOf(t.l), 1); P.daily.leaves++; P.charity += 1; SFX.blip(true); toast('🍂 Quét lá sân nhà thờ (' + P.daily.leaves + '/6)'); if (P.daily.leaves >= 6) qAdd('charity'); return; }
  if (t.kind === 'communion') return communionDialog();
  if (t.kind === 'npc') return talkTo(t.n);
  if (t.kind === 'peer') return peerDialog(t.p);
  const act = ACTS[t.p.act]; if (act) act(t.p);
}

/* ------------------------------------------------------------------ hành động với đồ vật */
/* khu trò chơi (js/arcade.js): khởi tạo lần đầu dùng */
let _arc = null;
const arcadeAPI = () => _arc || (_arc = installArcade({ MG, modal, toast, save, setBubble, esc, $, get P() { return P; }, hud() { hudDirty = true; } }));
const ACTS = {
  cat(p) { p.pet = 3; emote('😊'); SFX.blip(true); toast('🐱 Chú mèo của ông từ dụi đầu vào tay bạn: «Meo~»'); P.peace = Math.min(100, P.peace + 1); },
  holywater() {
    emote('✝'); setBubble(PRAYERS.sign, 3); P.peace = Math.min(100, P.peace + 2); qAdd('holywater');
  },
  donate() {
    modal.show('Hòm tiền giúp nhà thờ', '<p>Đóng góp sửa chữa nhà thờ và giúp người nghèo trong giáo xứ.</p><p>Bạn đang có <b>' + fmtMoney(P.money) + '</b>.</p>',
      [5, 10, 20, 50].map(v => ({ label: fmtMoney(v), disabled: P.money < v, fn: () => { P.money -= v; P.charity += v / 2.5; SFX.coin(); toast('Cảm ơn tấm lòng của bạn 🙏', 'good'); qAdd('charity'); } })).concat([{ label: 'Để lần sau' }]));
  },
  candle(p) {
    const slots = S.candles[p.id] = S.candles[p.id] || [];
    const n = Math.floor(p.w / 4); let i = 0; while (i < n && slots[i] > S.clock) i++;
    if (i >= n) { toast('Giá nến đã đầy. Hãy đợi một lát.'); return; }
    const has = P.items.candle > 0;
    const light = intent => {
      if (has) P.items.candle--; else { if (P.money < 5) { toast('Bạn không đủ 5 đồng vàng để mua nến.', 'warn'); return; } P.money -= 5; SFX.coin(); }
      slots[i] = S.clock + 150; Net.send({ t: 'candle', prop: p.id, slot: i, until: slots[i] });
      P.peace = Math.min(100, P.peace + 6); emote('🙏'); toast('🕯 Bạn thắp nến ' + intent.toLowerCase() + '.'); qAdd('candle');
    };
    modal.show('Thắp nến khấn', '<p>' + (has ? 'Bạn có ' + P.items.candle + ' cây nến.' : 'Một cây nến giá <b>5 đồng vàng</b> (bỏ tiền vào hộp bên cạnh).') + '</p><p>Bạn thắp nến cầu nguyện cho:</p>',
      ['Cầu cho gia đình', 'Cầu cho ông bà tổ tiên', 'Cầu cho một người bệnh', 'Tạ ơn Chúa'].map(x => ({ label: x, fn: () => light(x) })).concat([{ label: 'Thôi' }]));
  },
  pray(p) {
    if (S.massPhase && inChurch()) { toast('Đang trong Thánh Lễ — hãy hiệp ý với cộng đoàn.'); return; }
    const key = p.id; const first = !P.daily.prayed[key]; P.daily.prayed[key] = 1;
    player.pose = 'kneel'; player.dir = 'up';
    const txt = p.kind === 'mary' ? PRAYERS.hailMary : p.kind === 'joseph' ? 'Lạy Thánh Giuse, xin gìn giữ gia đình chúng con như Ngài đã gìn giữ Thánh Gia.' : 'Lạy Thánh Tâm Chúa Giêsu, con tin cậy Chúa.';
    modal.show(p.label, '<p class="prayer">' + esc(txt) + '</p>', [{ label: 'Amen', fn: () => {
      if (first) { P.peace = Math.min(100, P.peace + 8); P.faith += 2; }
      if (P.penance && p.kind === 'mary') { P.penance = false; toast('Bạn đã làm xong việc đền tội.', 'good'); P.faith += 5; }
    } }]);
  },
  adore() {
    if (S.massPhase) { toast('Đang trong Thánh Lễ.'); return; }
    player.pose = 'kneel'; player.dir = 'up';
    const first = !P.daily.prayed.adore; P.daily.prayed.adore = 1;
    modal.show('Viếng Thánh Thể', '<p>Ngọn đèn chầu đỏ cho biết Chúa Giêsu Thánh Thể đang hiện diện trong Nhà Tạm.</p><p class="prayer">Lạy Chúa Giêsu Thánh Thể, con thờ lạy Chúa. Con dâng lên Chúa một ngày của con.</p>',
      [{ label: 'Lặng thinh cầu nguyện', fn: () => { if (first) { P.peace = Math.min(100, P.peace + 12); P.faith += 4; toast('Bình an +12', 'good'); } } }]);
  },
  station(p) {
    if (S.massPhase) { toast('Đi Đàng Thánh Giá sau Thánh Lễ nhé.'); return; }
    const need = P.daily.stationNext;
    if (p.n !== need) { toast(need > 14 ? 'Bạn đã đi xong 14 chặng hôm nay.' : 'Hãy bắt đầu từ chặng ' + need + (need === 1 ? ' (tường bên trái, phía trên)' : '') + '.'); return; }
    player.dir = p.n <= 7 ? 'left' : 'right';
    modal.show('Chặng thứ ' + p.n, '<p class="big">' + esc(STATIONS[p.n - 1]) + '</p><p class="prayer">Lạy Chúa Giêsu Kitô, chúng con thờ lạy và ngợi khen Chúa — Vì Chúa đã dùng Thánh Giá Chúa mà cứu chuộc thế gian.</p>',
      [{ label: 'Suy niệm', fn: () => { P.daily.stationNext++; qAdd('stations'); if (p.n === 14) { P.peace = Math.min(100, P.peace + 20); } else toast('Chặng tiếp theo: ' + (p.n + 1) + (p.n === 7 ? ' (tường bên phải, phía dưới)' : '')); } }]);
  },
  confess() { if (!S.confessionOpen) { toast('Hiện không có linh mục giải tội. Giờ giải tội: 6:20–6:55 và 16:45–17:25.'); return; } confessionDialog(); },
  confess2() { toast('Hôm nay cha chỉ ngồi tòa giải tội bên trái.'); },
  organ() { if (S.massPhase) { toast('Đừng nghịch đàn trong lễ nhé 😅', 'warn'); return; } SFX.organChord([60, 64, 67], 1.6); SFX.organChord([65, 69, 72], 1.6, 1.4); SFX.organChord([67, 71, 74], 1.6, 2.8); SFX.organChord([60, 64, 72], 2.4, 4.2); toast('♪ Bạn thử vài hợp âm trên đàn organ.'); },
  sacristy() {
    modal.show('Phòng Thánh', '<p>Áo lễ hôm nay màu <b style="color:' + S.lit.hex + '">' + S.lit.colorName + '</b> — ' + esc(S.lit.feastName || S.lit.label) + '.</p><p>Màu phụng vụ: <b>Xanh</b> (Thường Niên), <b>Tím</b> (Mùa Vọng, Mùa Chay), <b>Trắng</b> (Giáng Sinh, Phục Sinh, lễ Đức Mẹ), <b>Đỏ</b> (lễ Lá, Thứ Sáu Tuần Thánh, Hiện Xuống, các Thánh Tử Đạo), <b>Hồng</b> (CN III Mùa Vọng, CN IV Mùa Chay).</p>', [{ label: 'Đã hiểu' }]);
  },
  bell() {
    const m = S.minute; const win = [360, 720, 1080].find(a => m >= a - 15 && m <= a + 15);
    if (win !== undefined && !P.daily.angelusDone[win]) { MG.bell(win); return; }
    if (S.bellSwing > 0) return;
    SFX.bell(0, 196, .3); S.bellSwing = 3; Net.send({ t: 'bell', n: 1 });
    toast(win !== undefined ? 'Chuông Truyền Tin giờ này đã đổ rồi.' : 'Chuông Truyền Tin đổ lúc 6:00, 12:00 và 18:00.');
  },
  rosaryGrotto() { startRosary(true); },
  office() {
    if (secretary.hidden) { toast('Văn phòng mở 7:30–11:30 và 13:30–17:00.'); return; }
    officeDialog();
  },
  notice() { noticeBoard(); },
  class() {
    const m = S.minute; if (m < 540 || m > 630) { toast('Giờ giáo lý: 9:00–10:30.'); return; }
    if (qDone('class')) { toast('Hôm nay bạn đã học giáo lý rồi.'); return; }
    quiz();
  },
  choir() { const m = S.minute; MG.choir(m >= 900 && m <= 990 && !qDone('choir')); },
  nativity() {
    const px = XM(), ch = [];
    if (P.items.lamb > 0) ch.push({ label: '🐑 Đặt tượng chiên nhỏ vào hang đá', sub: px.lambs >= 4 ? 'hang đá đã đủ chiên' : 'còn ' + P.items.lamb + ' tượng', disabled: px.lambs >= 4, fn: () => { P.items.lamb--; px.lambs++; P.peace = Math.min(100, P.peace + 3); toast('🐑 Đàn chiên trong hang đá có thêm một chú.'); } });
    ch.push({ label: 'Cầu nguyện', fn: () => { if (!P.daily.prayed.nativity) { P.daily.prayed.nativity = 1; P.peace = Math.min(100, P.peace + 5); } emote('🙏'); } });
    modal.show('Hang đá Giáng Sinh', '<p>Chúa Hài Đồng đã sinh ra trong máng cỏ! <b>Vinh danh Thiên Chúa trên các tầng trời, bình an dưới thế cho loài người Chúa thương.</b></p><p class="dim">Tượng chiên nhỏ mua ở quầy hang đá trong chợ có thể đặt vào đây.</p>', ch);
  },
  /* ---------------- lễ hội Giáng Sinh ---------------- */
  kiosk(p) { xShop(KIOSKS[p.ki], xVendors[p.ki]); },
  xtree() {
    const px = XM(), it = P.items;
    const hang = (id, what) => { it[id]--; px.orn++; if (player.hold === id && !(it[id] > 0)) player.hold = null; P.peace = Math.min(100, P.peace + 2); SFX.chime(); toast('🎄 Bạn treo ' + what + ' lên cây thông (' + px.orn + ' món của bạn).', 'good'); };
    modal.show('Cây thông Giáng Sinh', '<p>Cây thông chung của giáo xứ. Mỗi người treo một món đồ trang trí như một lời chúc lành cho mọi người.</p><p>Bạn đã treo <b>' + px.orn + '</b> món. Quả châu và đèn ngôi sao bán ở quầy đồ trang trí.</p>', [
      { label: '🔴 Treo quả châu', sub: 'có ' + (it.orn || 0), disabled: !(it.orn > 0), fn: () => hang('orn', 'một quả châu') },
      { label: '⭐ Treo đèn ngôi sao', sub: 'có ' + (it.star || 0), disabled: !(it.star > 0), fn: () => hang('star', 'một chiếc đèn ngôi sao') },
      ...[['glassbird', 'một chú chim thủy tinh'], ['strawstar', 'một ngôi sao rơm'], ['pinecone', 'một quả thông']].filter(([id]) => it[id] > 0).map(([id, w]) => ({ label: XITEMS[id].icon + ' Treo ' + XITEMS[id].name.toLowerCase(), sub: 'có ' + it[id], fn: () => hang(id, w) })),
      { label: '📸 Chụp ảnh nhóm bên cây thông', sub: 'mọi người đứng quanh cây sẽ vào ảnh', fn: () => groupPhoto() },
      { label: 'Đứng ngắm cây thông', fn: () => { emote('😊'); P.peace = Math.min(100, P.peace + 1); } }]);
  },
  craft() { MG.craft(); },
  pyramid() {
    emote('😊'); if (!qDone('pyramid')) { qAdd('pyramid'); P.peace = Math.min(100, P.peace + 3); }
    modal.show('Tháp quay Giáng Sinh', '<p>Tháp gỗ nhiều tầng theo kiểu vùng núi Erzgebirge (Đức). Hơi nóng của những ngọn nến bốc lên làm cánh quạt trên đỉnh quay, kéo các tầng tượng chạy vòng: dưới cùng là các mục đồng, đàn chiên và ba vua, giữa là các thiên thần, trên cùng là Đức Maria, Thánh Giuse bên máng cỏ.</p>', [{ label: 'Đứng ngắm thêm một lúc', fn: () => {} }]);
  },
  ginger() { emote('😊'); toast('🏠 Nhà bánh gừng khổng lồ: mái kẹo phủ kem, cửa sổ sáng đèn. Các em nhỏ thích chụp ảnh ở đây nhất!'); if (!qDone('ginger')) { qAdd('ginger'); P.peace = Math.min(100, P.peace + 2); } },
  fountain() { emote('😊'); toast('⛲ Đài phun nước đóng băng, quấn lá thông và đèn — giữa quảng trường như các phố cổ châu Âu.'); if (!qDone('fountain')) { qAdd('fountain'); P.peace = Math.min(100, P.peace + 2); } },
  ferris() {
    if (player.ride) return;
    const free = [0, 1, 2, 3, 4, 5, 6, 7].filter(i => !S.xm.wheel[i]);
    modal.show('Vòng đu quay', '<p>Ngồi cabin lên cao ngắm toàn cảnh chợ Giáng Sinh và tháp chuông nhà thờ. Mỗi lượt 20 đồng vàng.</p>', [
      { label: '🎡 Lên cabin — ' + fmtMoney(20), disabled: P.money < 20, fn: () => {
        const slot = free.length ? pick(free) : 0;
        P.money -= 20; P.daily.spent = (P.daily.spent || 0) + 20; SFX.coin();
        player.ride = { wheel: true, slot, t: 24 }; S.xm.wheel[slot] = { look: P.look, me: true }; player.bench = null; player.seat = null; player.hold = player.hold;
      } }, { label: 'Đứng dưới xem' }]);
  },
  snowman() { emote('😊'); toast('⛄ Người tuyết làm bằng bông gòn — xứ nóng thì tuyết phải tự làm lấy!'); },
  santa() { santaDialog(); },
  carousel() {
    if (player.ride) return;
    const free = [0, 1, 2, 3, 4, 5].filter(i => !S.xm.riders[i]);
    modal.show('Vòng quay ngựa gỗ', '<p>Nhạc vui, đèn sáng, ngựa gỗ nhấp nhô. Mỗi lượt 15 đồng vàng.</p>', [
      { label: '🎠 Lên ngựa — ' + fmtMoney(15), disabled: P.money < 15, sub: free.length ? '' : 'đang kín chỗ, chờ chút nha', fn: () => {
        const slot = free.length ? pick(free) : (Math.random() * 6 | 0);
        P.money -= 15; P.daily.spent = (P.daily.spent || 0) + 15; SFX.coin();
        player.ride = { slot, t: 16 }; S.xm.riders[slot] = { look: P.look, me: true }; player.bench = null; player.seat = null;
      } }, { label: 'Để sau' }]);
  },
  arcade(p) { arcadeAPI().open(p.game); },
  arcadeBoard() { arcadeAPI().board(); },
  advent() { adventDialog(); },
  ride(p) { rideDialog(p.ride); },
  parkMap() { parkMapDialog(); },
  castle() { castleDialog(); },
  pkCart(p) { cartDialog(p); },
  stage() {
    const sh = S.xm.show, id = sh ? sh.cur.id : '';
    if (id === 'carol') return modal.show('Thánh ca Giáng Sinh', '<p>Ca đoàn Cêcilia đang hát mừng Chúa Giáng Sinh. Anh trưởng ca đoàn vẫy tay mời bạn lên hát cùng.</p>',
      [{ label: 'Lên hát cùng ca đoàn', fn: () => MG.sing('joy') }, { label: 'Đứng nghe', fn: () => { P.peace = Math.min(100, P.peace + 3); emote('😊'); } }]);
    if (id === 'play' || id === 'dance') { emote('👏'); P.peace = Math.min(100, P.peace + 1); toast(id === 'play' ? '🎭 Các em đang diễn nguyện Giáng Sinh — mời bạn xem.' : '👏 Bạn vỗ tay cổ vũ các em!'); return; }
    xSchedule();
  },
  wreath() {
    modal.show('Vòng Hoa Mùa Vọng', '<p>Vòng lá xanh tượng trưng cho sự sống không bao giờ tàn. Bốn cây nến ứng với bốn Chúa Nhật Mùa Vọng: ba nến tím (sám hối, chờ đợi) và một nến hồng (Chúa Nhật Gaudete, «hãy vui lên»).</p><p>Mùa Giáng Sinh: cả bốn nến và nến trắng ở giữa (Chúa Kitô, Ánh Sáng thế gian) đều được thắp.</p><p class="prayer">Lạy Chúa Giêsu Hài Đồng, xin cho ánh sáng của Chúa soi lối chúng con. Amen.</p>',
      [{ label: 'Amen', fn: () => { if (!P.daily.prayed.wreath) { P.daily.prayed.wreath = 1; P.peace = Math.min(100, P.peace + 4); P.faith += 2; } emote('🙏'); } }]);
  },
  shop() { shopDialog(); },
  bike() {
    if (Net.mode !== 'solo') { toast('Đây là xe của bạn. (Chơi chung: ngày trôi theo cả giáo xứ.)'); return; }
    modal.show('Về nhà?', '<p>Kết thúc ngày hôm nay và về nhà nghỉ ngơi?</p>', [{ label: 'Về nhà', fn: () => { S.elapsed = elapsedAtDayStart(S.dayIdx) + dayPlan(S.dayIdx).cum[DAY_END - DAY_START]; } }, { label: 'Ở lại' }]);
  },
  restbench(p) { player.bench = p; player.pose = 'sit'; player.x = p.x + p.w / 2; player.y = p.y + 8; player.dir = 'down'; toast('Ngồi nghỉ: năng lượng hồi nhanh.'); },
};

/* ------------------------------------------------------------------ hội thoại */
function talkTo(n) {
  if (n.role === 'mascot') return mascotDialog(n);
  if (n.role === 'vendor') return shopDialog();
  if (n.role === 'xvendor') return xShop(n.kiosk, n);
  if (n.role === 'santa') return santaDialog();
  if (n.role === 'homekid') {
    const gifts = Object.keys(XITEMS).filter(id => XITEMS[id].give && P.items[id] > 0);
    if (gifts.length && n.giftDay !== S.dayIdx) return modal.show('Các em Mái ấm Hoa Hồng', '<p>Một em nhỏ ngước nhìn bạn, cười tươi.</p>', gifts.map(id => ({ label: XITEMS[id].icon + ' Tặng em ' + XITEMS[id].name.toLowerCase(), fn: () => {
      P.items[id]--; n.giftDay = S.dayIdx; n.tool = id === 'balloon' ? 'balloon:' + pick(BALLOON_C) : id === 'cotton' ? 'cotton' : 'gift'; P.charity += 6 + (XITEMS[id].price >= 50 ? 4 : 0); qAdd('charity'); SFX.coin();
      say(n, 'Con cảm ơn! Chúc cô chú Giáng Sinh an lành!', 3.5); say(xAnna, 'Cảm ơn con, Chúa chúc lành cho con!', 3); toast('💛 Bạn đã tặng quà cho các em Mái ấm.', 'good');
    } })).concat([{ label: 'Hỏi thăm em', fn: () => { say(n, pick(XM_LINES.homekid)); P.charity += 1; } }]));
    say(n, n.giftDay === S.dayIdx ? 'Con cảm ơn cô chú nhiều!' : pick(XM_LINES.homekid)); return;
  }
  if (n.role === 'balloonman') return modal.show('Chú bán bóng bay', '<p>«Bóng bay đủ màu đây con!»</p>', [{ label: '🎈 Mua một quả — ' + fmtMoney(15), disabled: P.money < 15, fn: () => { buy('balloon', 15); SFX.coin(); player.hold = 'balloon'; P.balloonC = pick(BALLOON_C); toast('🎈 Bạn cầm một quả bóng bay (cất trong túi đồ I).'); } }, { label: 'Thôi ạ' }]);
  if (n.role === 'skater') { say(n, pick(n.talk), 3); return; }
  if (n.role === 'busker') return modal.show('Nhóm hát rong', '<p>Anh Nam đàn guitar, chị Ly lắc chuông, hát những bài Giáng Sinh vui tươi.</p>', [{ label: 'Bỏ tiền ủng hộ ' + fmtMoney(5), disabled: P.money < 5, fn: () => { P.money -= 5; SFX.coin(); P.peace = Math.min(100, P.peace + 2); say(n, 'Cảm ơn bạn nhiều! Giáng Sinh vui vẻ!', 3); } }, { label: 'Đứng nghe', fn: () => emote('😊') }]);
  if (n.role === 'actor' && S.xm.playOn) { toast('Các em đang diễn — xem tiếp nhé 🤫'); return; }
  if (n.role === 'caroler' && S.xm.carolOn) return ACTS.stage();
  if (n.role === 'teacher') return ACTS.craft();
  if (n.role === 'sec') return officeDialog();
  if (n.role === 'beggar') {
    const gifts = [['scarf', '🧣 Tặng ông khăn len', 'Ấm quá, cảm ơn con! Chúa thương con!'], ['gift', '🎁 Tặng ông túi quà Giáng Sinh', 'Giáng Sinh mà có quà, ông vui lắm con ơi!']].filter(([id]) => P.items[id] > 0)
      .map(([id, label, thanks]) => ({ label, fn: () => { P.items[id]--; P.charity += 10; say(n, thanks, 3.5); SFX.coin(); qAdd('xgift'); qAdd('charity'); toast('💛 Bạn đã tặng quà Giáng Sinh cho ông lão.', 'good'); } }));
    return modal.show('Ông lão', '<p>«' + esc(pick(NPC_LINES.beggar)) + '»</p>', gifts.concat([2, 5, 10].map(v => ({ label: 'Biếu ' + fmtMoney(v), disabled: P.money < v, fn: () => { P.money -= v; P.charity += 3 + v / 2.5; say(n, 'Cảm ơn con, Chúa thương con!'); SFX.coin(); qAdd('charity'); } })), [{ label: 'Hỏi thăm', fn: () => { say(n, 'Cảm ơn con đã hỏi thăm.'); P.charity += 1; } }]));
  }
  if (n.role === 'old') {
    if (n.follow) { say(n, 'Cụ đang đi theo con đây.'); return; }
    if (n.arrived) { say(n, 'Cảm ơn con nhiều lắm!'); return; }
    return modal.show('Cụ Năm', '<p>«Chân cụ yếu, con dắt cụ vào nhà thờ được không con?»</p>', [{ label: 'Dạ, con dắt cụ', fn: () => { n.follow = true; n.route = []; say(n, 'Cảm ơn con!'); toast('Dắt cụ Năm vào trong nhà thờ.'); } }, { label: 'Con đang bận ạ' }]);
  }
  if (n.role === 'sister' && S.minute >= 540 && S.minute <= 630 && !qDone('class')) return quiz();
  if (n.role === 'priest') {
    if (S.massPhase) { toast('Cha đang dâng Thánh Lễ.'); return; }
    return modal.show('Cha Giuse', '<p>«' + esc(pick(NPC_LINES.priest)) + '»</p>', [{ label: 'Xin cha ban phép lành', fn: () => { say(n, 'Xin Thiên Chúa toàn năng là Cha, và Con, và Thánh Thần ban phúc lành cho con.', 4); emote('✝'); if (!P.daily.prayed.blessing) { P.daily.prayed.blessing = 1; P.peace = Math.min(100, P.peace + 10); } } }, { label: 'Chào cha ạ', fn: () => say(n, 'Chào con!') }]);
  }
  if (S.massPhase && inChurch()) { toast('Đang Thánh Lễ — chuyện trò để sau nhé 🤫'); return; }
  if (n.talk) say(n, pick(n.talk), 3.5);
}
function shopDialog() {
  modal.show('Quầy đồ đạo đức — Bà Tư', '<p>Bạn có <b>' + fmtMoney(P.money) + '</b>.</p><p class="dim">Lưu ý: ăn uống trước khi rước lễ — Hội Thánh dạy giữ chay ít nhất 1 giờ (nước lọc thì không phạm chay).</p>',
    SHOP.map(it => ({ label: it.icon + ' ' + it.name + ' — ' + fmtMoney(it.price), sub: 'đang có: ' + (P.items[it.id] || 0), disabled: P.money < it.price, keep: true, fn: () => { P.money -= it.price; P.items[it.id] = (P.items[it.id] || 0) + 1; SFX.coin(); toast('Đã mua ' + it.name); shopDialog(); } })).concat([{ label: 'Xong' }]));
}
function itemDef(id) { return XITEMS[id] || SHOP.find(s => s.id === id); }
function buy(id, price) {
  P.money -= price; P.items[id] = (P.items[id] || 0) + 1; P.daily.spent = (P.daily.spent || 0) + price; P.daily.bought = (P.daily.bought || 0) + 1;
  markTried(id);
}
function xShop(k, v) {
  const sh = XSHOPS[k.kind];
  if (sh.info) return xSchedule();
  if (sh.game) return tossDialog(v);
  if (v && Math.random() < .5) say(v, pick(v.talk), 3);
  const ch = sh.items.map(id => { const d = itemDef(id); return { label: d.icon + ' ' + d.name + ' — ' + fmtMoney(d.price), sub: 'đang có: ' + (P.items[id] || 0) + (d.desc ? ' · ' + d.desc : ''), disabled: P.money < d.price, keep: true, fn: () => {
    buy(id, d.price); if (d.charity) P.charity += d.charity; SFX.coin();
    if (id === 'photo') { flashT = .5; toast('📸 Tách! Một tấm ảnh kỷ niệm lễ hội Giáng Sinh.', 'good'); }
    else toast('Đã mua ' + d.name + (d.charity ? ' — tiền lời gửi quỹ bác ái 💛' : ''));
    xShop(k, v);
  } }; });
  if (sh.donate) ch.push({ label: '🧶 Ủng hộ quỹ bác ái — ' + fmtMoney(25), sub: 'giúp các gia đình khó khăn đón Giáng Sinh', disabled: P.money < 25, keep: true, fn: () => { P.money -= 25; P.charity += 6; SFX.coin(); qAdd('charity'); toast('Cảm ơn tấm lòng của bạn 💛', 'good'); xShop(k, v); } });
  const foods = sh.items.some(id => { const d = itemDef(id); return d.food && id !== 'water'; });
  modal.show(sh.title + ' — ' + k.vendor, '<p>Bạn có <b>' + fmtMoney(P.money) + '</b>.</p>' + (foods ? '<p class="dim">Muốn rước lễ thì nhớ ăn uống (trừ nước lọc) trước giờ rước lễ ít nhất 1 tiếng.</p>' : ''), ch.concat([{ label: 'Xong' }]));
}
function showLine(sh) { return sh.cur.id === 'rest' ? 'Tiếp theo: ' + sh.next.name + ' (sau ' + Math.ceil(sh.left) + ' giây)' : 'Đang diễn: ' + sh.cur.name + ' (còn ' + Math.ceil(sh.left) + ' giây)'; }
function xSchedule() {
  const sh = S.xm.show || showAt(S.showSec);
  modal.show('Chương trình lễ hội Giáng Sinh', '<p><b>🎭 Sân khấu</b> — chương trình nối tiếp nhau suốt ngày đêm:</p><ul>' + SHOW.filter(p => p.id !== 'rest').map(p => '<li>' + (p === sh.cur ? '▶ <b>' + esc(p.name) + '</b> (còn ' + Math.ceil(sh.left) + ' giây)' : esc(p.name)) + '</li>').join('') + '</ul>' +
    '<p><b>Lúc nào cũng có:</b></p><ul><li>' + KIOSKS.length + ' quầy ăn uống và quà Giáng Sinh, ba dãy phía bắc và quanh quảng trường.</li><li>Ông già Noel cạnh cây thông: xin kẹo, chụp ảnh.</li><li>Vòng quay ngựa gỗ, ném vòng trúng thưởng, góc chụp ảnh.</li><li>Lều thủ công của chị Hoa: tự làm đèn ngôi sao.</li><li>Treo quả châu lên cây thông, đặt tượng chiên vào hang đá trước nhà thờ.</li><li>Thánh Lễ Giáng Sinh trong nhà thờ lúc 7:00 và 17:30.</li></ul>', [{ label: 'Cảm ơn chị' }]);
}
function tossDialog(v) {
  if (v) say(v, pick(XM_LINES.game), 3);
  modal.show('Ném vòng trúng thưởng', '<p>Mỗi lượt 3 vòng, 10 đồng vàng. Canh lúc vạch sáng lướt qua chai được đánh dấu rồi ném.</p><p class="dim">Trúng 3: gấu bông · 2: kẹo bông · 1: kẹo gậy</p>', [
    { label: '🎯 Chơi một lượt — ' + fmtMoney(10), disabled: P.money < 10, fn: () => { P.money -= 10; P.daily.spent = (P.daily.spent || 0) + 10; SFX.coin(); MG.toss(); } }, { label: 'Để sau' }]);
}
function santaDialog() {
  const px = XM(), got = px.candyDay === S.dayIdx;
  modal.show('Ông già Noel', '<p>«Ho ho ho! Chúc con một mùa Giáng Sinh an lành!»</p><p class="dim">Hình ảnh ông già Noel bắt nguồn từ Thánh Nicôla, giám mục thành Myra (thế kỷ IV), nổi tiếng âm thầm giúp đỡ trẻ em nghèo.</p>', [
    { label: '🍬 Xin ông một viên kẹo', disabled: got, sub: got ? 'hôm nay đã nhận' : '', fn: () => { px.candyDay = S.dayIdx; P.items.candy = (P.items.candy || 0) + 1; say(xSanta, 'Kẹo của con đây! Nhớ ngoan nha!', 3); SFX.chime(); } },
    { label: '📸 Chụp ảnh cùng ông', fn: () => { emote('😊'); flashT = .5; P.items.photo = (P.items.photo || 0) + 1; P.peace = Math.min(100, P.peace + 3); toast('📸 Tách! Một tấm ảnh cùng ông già Noel.'); } },
    { label: 'Chào ông' }]);
}
/* đồ đang cầm trên tay (vẽ như dụng cụ) */
function holdTool() {
  const h = player.hold; if (!h || !(P.items[h] > 0)) return null;
  return h === 'star' ? 'lantern' : h === 'balloon' ? 'balloon:' + (P.balloonC || '#ff5a5a') : h;
}
function useItem(id) {
  const it = P.items, d = XITEMS[id];
  switch (d.use) {
    case 'hold': player.hold = player.hold === id ? null : id; player.carry = null; if (id === 'balloon' && player.hold) P.balloonC = pick(BALLOON_C); break;
    case 'wear': P.look.hat = !P.look.hat; Net.look(P.look); toast(P.look.hat ? '🎅 Bạn đội mũ ông già Noel.' : 'Bạn cất mũ Noel.'); save(); break;
    case 'ring': SFX.handbell(); emote('🔔'); setBubble('Leng keng!', 2); break;
    case 'shake': emote('😊'); toast('🔮 Tuyết lấp lánh rơi quanh hang đá nhỏ trong quả cầu.'); P.peace = Math.min(100, P.peace + 1); break;
    case 'music': S.musicT = 14; toast('🎶 Hộp nhạc chơi «Jingle Bells».'); break;
    case 'rosary': startRosary(false); break;
    case 'photo': modal.show('Ảnh kỷ niệm', '<p>Bạn có <b>' + it.photo + '</b> tấm ảnh lễ hội: cây thông sáng đèn, quầy hàng đông vui, ông già Noel cười hiền…</p>', [{ label: 'Cất ảnh' }]); break;
    case 'card': modal.show('Viết thiệp Giáng Sinh', '<p>Bạn viết lời chúc gửi…</p>', ['Ông bà', 'Bố mẹ', 'Cha xứ', 'Một người bạn ở xa'].map(w => ({ label: w, fn: () => { it.card--; P.peace = Math.min(100, P.peace + 4); P.charity += 1; toast('💌 Bạn đã viết thiệp chúc mừng Giáng Sinh gửi ' + w.toLowerCase() + '.'); } })).concat([{ label: 'Để sau' }])); break;
    default: toast(d.icon + ' ' + d.name + ': ' + (d.desc || ''));
  }
}
function openInventory() {
  const it = P.items, ch = [];
  ch.push({ label: '🥖 Ăn bánh mì (' + (it.bread || 0) + ')', disabled: !it.bread || inChurch(), sub: inChurch() ? 'không ăn trong nhà thờ' : '+40 năng lượng', fn: () => { it.bread--; P.energy = Math.min(100, P.energy + 40); P.lastAte = S.clock; toast('Ngon quá! Năng lượng +40'); } });
  ch.push({ label: '💧 Uống nước (' + (it.water || 0) + ')', disabled: !it.water, sub: '+15 năng lượng', fn: () => { it.water--; P.energy = Math.min(100, P.energy + 15); toast('Mát quá! Năng lượng +15'); } });
  for (const id in XITEMS) {
    const d = XITEMS[id], c = it[id] || 0; if (!c) continue;
    if (d.food) ch.push({ label: d.icon + ' ' + (d.drink ? 'Uống ' : 'Ăn ') + d.name.toLowerCase() + ' (' + c + ')', disabled: inChurch(), sub: inChurch() ? 'không ăn uống trong nhà thờ' : '+' + d.food + ' năng lượng', fn: () => { it[id]--; P.energy = Math.min(100, P.energy + d.food); if (d.peace) P.peace = Math.min(100, P.peace + d.peace); P.lastAte = S.clock; toast(d.icon + ' Ngon quá! Năng lượng +' + d.food); } });
    else {
      const lab = d.use === 'hold' ? (player.hold === id ? 'Cất ' : 'Cầm ') + d.name.toLowerCase() : d.use === 'wear' ? (P.look.hat ? 'Cất ' : 'Đội ') + d.name.toLowerCase() : d.use === 'ring' ? 'Lắc chuông leng keng' : d.use === 'shake' ? 'Lắc quả cầu tuyết' : d.use === 'music' ? 'Mở hộp nhạc' : d.use === 'card' ? 'Viết thiệp Giáng Sinh' : d.use === 'photo' ? 'Xem ảnh kỷ niệm' : d.use === 'rosary' ? 'Lần chuỗi với tràng hạt gỗ' : d.name;
      ch.push({ label: d.icon + ' ' + lab + ' (' + c + ')', sub: d.desc || '', fn: () => useItem(id) });
    }
  }
  ch.push({ label: '📖 Đọc sách kinh (' + (it.book || 0) + ')', disabled: !it.book, sub: 'Kinh Lạy Cha', fn: () => { modal.show('Sách kinh', '<p class="prayer">' + PRAYERS.ourFather + '</p><p class="prayer">' + PRAYERS.glory + '</p>', [{ label: 'Amen', fn: () => { if (!P.daily.prayed.book) { P.daily.prayed.book = 1; P.peace = Math.min(100, P.peace + 6); P.faith += 2; } } }]); } });
  ch.push({ label: '📿 Lần chuỗi Mân Côi', fn: () => startRosary(false) });
  ch.push({ label: '📒 Sổ sưu tập món ngon & quà (' + triedCount() + '/' + COLLECT.length + ')', fn: () => collectionDialog() });
  ch.push({ label: '🔑 Mã khôi phục (chuyển sang máy khác)', fn: () => recoveryDialog() });
  ch.push({ label: 'Đóng' });
  modal.show('Túi đồ', '<p>Tiền: <b>' + fmtMoney(P.money) + '</b> · Điện thoại: ' + (P.phoneSilent ? '🔕 im lặng' : '🔔 đang bật chuông') + '</p>', ch);
}
function noticeBoard() {
  const L = S.lit, mys = MYSTERIES[MYSTERY_BY_DOW[S.date.getDay()]];
  modal.show('Bảng thông báo giáo xứ', '<p><b>' + esc(fmtDate(S.date)) + '</b> — <span style="color:' + L.hex + '">■</span> ' + esc(L.feastName ? L.feastName + ' · ' : '') + esc(L.label) + ' · màu áo lễ ' + L.colorName + '</p>' +
    '<p>Kinh Mân Côi hôm nay: <b>' + mys.name + '</b></p><ul>' + NOTICES.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>' +
    '<p><b>🎄 Lễ hội Giáng Sinh</b> đang diễn ra ở chợ phía đông (đi lối cạnh văn phòng hoặc đường phía nam). Sân khấu: ' + SHOW.filter(p => p.id !== 'rest').map(p => esc(p.name)).join(' · ') + ', nối tiếp nhau suốt ngày đêm.</p>', [{ label: 'Đã xem' }]);
}

/* ------------------------------------------------------------------ xưng tội */
function confessionDialog() {
  pauseSolo(true);
  player.pose = 'kneel';
  const chosen = new Set();
  const step3 = () => modal.show('Tòa giải tội', '<p>Cha: «Chúa là Đấng giàu lòng thương xót. Con hãy cố gắng sửa mình. Việc đền tội: con đọc <b>ba kinh Kính Mừng</b>. Bây giờ con đọc kinh Ăn Năn Tội.»</p><p class="prayer">' + PRAYERS.contrition + '</p>',
    [{ label: 'Con đọc xong', fn: () => modal.show('Tòa giải tội', '<p>Cha: «Tôi tha tội cho con, nhân danh Cha, và Con, và Thánh Thần.»</p><p>— Amen.</p><p>Cha: «Con hãy đi bình an.»</p>', [{ label: 'Tạ ơn cha', fn: () => {
      P.peace = 100; P.penance = true; qAdd('confess'); player.pose = 'stand'; toast('Việc đền tội: đọc 3 kinh Kính Mừng (lần chuỗi hoặc cầu nguyện trước tượng Đức Mẹ).');
    } }]) }]);
  const step2 = () => modal.show('Tòa giải tội — xét mình', '<p>Chọn những điều bạn muốn xưng (không ai khác biết, kể cả người chơi khác):</p>',
    EXAMEN.map(x => ({ label: (chosen.has(x) ? '☑ ' : '☐ ') + x, keep: true, fn: () => { chosen.has(x) ? chosen.delete(x) : chosen.add(x); step2(); } })).concat([{ label: 'Con xưng hết rồi', fn: step3 }]));
  modal.show('Tòa giải tội', '<p>Bạn quỳ xuống và làm dấu Thánh Giá.</p><p>Cha: «Con xưng tội lần trước cách đây bao lâu?»</p>',
    ['Một tháng', 'Vài tháng', 'Lâu lắm rồi'].map(x => ({ label: x, fn: step2 })).concat([{ label: 'Con chưa sẵn sàng', fn: () => { player.pose = 'stand'; } }]));
}

/* ------------------------------------------------------------------ rước lễ */
function communionDialog() {
  if (S.ms && S.ms.communion) { toast('Bạn đã lên rồi. Hãy về chỗ cầu nguyện.'); return; }
  const fastOk = S.clock - P.lastAte >= 60;
  modal.show('Rước lễ', '<p>Cha: «Mình Thánh Chúa Kitô.»</p><p class="dim">Người Công giáo đã sẵn sàng thì rước lễ. Người chưa rước lễ được (hoặc không phải Công giáo) có thể khoanh tay trước ngực để xin phép lành.</p>' + (fastOk ? '' : '<p class="warn">Bạn mới ăn cách đây ' + Math.floor(S.clock - P.lastAte) + ' phút — chưa đủ 1 giờ giữ chay Thánh Thể.</p>'), [
    { label: 'Thưa «Amen» và rước lễ', disabled: !fastOk, fn: () => { setBubble('Amen.'); S.ms.communion = 1; P.peace = Math.min(100, P.peace + 15); P.faith += 10; toast('Hãy về chỗ và quỳ cầu nguyện.'); } },
    { label: 'Khoanh tay xin phép lành', fn: () => { say(priest, 'Xin Chúa chúc lành cho con.', 3); S.ms.communion = 2; P.peace = Math.min(100, P.peace + 8); P.faith += 5; } },
    { label: 'Về chỗ' }]);
}

/* ------------------------------------------------------------------ giáo lý */
function quiz() {
  const qs = QUIZ.slice().sort(() => Math.random() - .5).slice(0, 5); let i = 0, score = 0;
  const ask = () => {
    if (i >= qs.length) { modal.show('Kết quả giáo lý', '<p>Bạn trả lời đúng <b>' + score + '/5</b> câu.</p><p>Sơ Maria: «' + (score >= 4 ? 'Giỏi lắm con!' : 'Về nhà ôn bài thêm nha con.') + '»</p>', [{ label: 'Cảm ơn Sơ', fn: () => { P.faith += score * 3; if (score >= 3) qAdd('class'); else toast('Cần đúng ít nhất 3 câu để hoàn thành.'); } }]); return; }
    const [q, ans, ok] = qs[i];
    modal.show('Giáo lý — câu ' + (i + 1) + '/5', '<p class="big">' + esc(q) + '</p>', ans.map((a, j) => ({ label: a, fn: () => { if (j === ok) { score++; SFX.blip(true); toast('Đúng rồi!', 'good'); } else { SFX.blip(false); toast('Đáp án đúng: ' + ans[ok], 'warn'); } i++; ask(); } })));
  };
  ask();
}

/* ------------------------------------------------------------------ thánh lễ: lời đáp, chúc bình an, điện thoại */
function respond() {
  if (!S.call) { if (S.massPhase && inChurch()) toast('Chưa đến lúc thưa. Đợi linh mục xướng nhé.'); return; }
  const c = S.call; S.call = null; $('callout').style.display = 'none';
  setBubble(c[1], 3); P.faith += 2; qAdd('respond'); S.ms && S.ms.responses++;
}
function greetPeace() {
  if (!S.massPhase || !S.massPhase.peace) {
    let n = nearestPerson(26); if (n) { emote('👋'); } return;
  }
  const n = nearestPerson(30, true);
  if (!n) { toast('Hãy quay sang người bên cạnh (đứng gần hơn).'); return; }
  emote('🙏'); setBubble('Bình an của Chúa!', 2);
  if (n.remote) Net.send({ t: 'peace', to: n.id }); else say(n, 'Bình an!', 2);
  if (!P.daily.peaceGreeted.includes(n.id)) { P.daily.peaceGreeted.push(n.id); qAdd('peace'); }
}
function nearestPerson(r, excludeGreeted) {
  let best = null, bd = r;
  for (const n of npcs) if (!n.hidden && n.role !== 'priest' && n.role !== 'server') { if (excludeGreeted && P.daily.peaceGreeted.includes(n.id)) continue; const d = dist(n.x, n.y, player.x, player.y); if (d < bd) { bd = d; best = n; } }
  for (const [id, p] of Net.peers) { if (excludeGreeted && P.daily.peaceGreeted.includes(id)) continue; const d = dist(p.x, p.y, player.x, player.y); if (d < bd) { bd = d; best = { id, remote: true, x: p.x, y: p.y }; } }
  return best;
}
function togglePhone() {
  if (S.ring) { S.ring = null; $('alarm').style.display = 'none'; P.peace = Math.max(0, P.peace - 6); toast('Bạn vội tắt điện thoại… mọi người đã nghe thấy 😳', 'warn'); P.phoneSilent = true; return; }
  P.phoneSilent = !P.phoneSilent; toast(P.phoneSilent ? '🔕 Điện thoại đã để im lặng' : '🔔 Điện thoại đã bật chuông'); if (P.phoneSilent) qAdd('silent'); hudDirty = true;
}
function checkPostureNow() { if (S.ms) S.ms.lastCheck = 0; }

/* ------------------------------------------------------------------ lịch trong ngày */
function phaseAt(mass, m) { const rel = m - mass.start; for (let i = 0; i < mass.phases.length; i++) { const p = mass.phases[i]; if (rel >= p.t && rel < p.t + p.dur) return i; } return -1; }
function updateSchedule(dt) {
  const m = S.minute, plan = S.plan;
  // tối 24/12: từ Thánh Lễ Đêm Giáng Sinh, phụng vụ chuyển sang Giáng Sinh (Chúa Hài Đồng nằm trong máng cỏ)

  // ---- thánh lễ
  let mass = null; for (const ma of plan.masses) if (m >= ma.start && m < ma.end) mass = ma;
  if (mass !== S.mass) {
    if (S.mass) endMass(S.mass);
    S.mass = mass; S.phaseIdx = -1; S.massPhase = null;
    if (mass) beginMass(mass);
  }
  if (mass) {
    const pi = phaseAt(mass, m);
    if (pi !== S.phaseIdx) { S.phaseIdx = pi; S.massPhase = mass.phases[pi]; onPhase(S.massPhase, pi); }
    const ph = S.massPhase; S.phaseP = ph ? (m - mass.start - ph.t) / ph.dur : 0;
    if (ph) massTick(ph, dt);
  }
  // ---- chuông trước lễ
  for (const ma of plan.masses) { const k = S.dayIdx + ':' + ma.start; if (m >= ma.start - 15 && m < ma.start - 14 && S._rang !== k) { S._rang = k; SFX.ringBells(6, 1.5); S.bellSwing = 9; toast('🔔 Chuông nhà thờ đổ — còn 15 phút nữa là ' + ma.name.toLowerCase() + '.'); } }
  // ---- Kinh Truyền Tin tự đổ nếu chưa ai kéo
  for (const a of [720, 1080]) { const k = S.dayIdx + ':A' + a; if (m >= a + 15 && m < a + 16 && S._ang !== k) { S._ang = k; if (!P.daily.angelusDone[a]) { SFX.angelus(); S.bellSwing = 14; toast('🔔 Chuông Truyền Tin (' + hhmm(a) + ')'); } } }
  // ---- giải tội
  S.confessionOpen = (m >= 380 && m < 415) || (m >= 1005 && m < 1045);
  // ---- người làm việc (đi bộ vào / ra)
  updateShifts(m);
  // ---- linh mục
  let goal = 'sacIn';
  if (S.confessionOpen) goal = 'confess';
  for (const ma of plan.masses) if (m >= ma.start - 5 && m < ma.start) goal = 'narthex';
  if (S.massPhase) goal = S.massPhase.priest || goal;
  if (!S.massPhase && ((m >= 480 && m < 690) || (m >= 840 && m < 960))) goal = 'office';
  goNode(priest, goal);
  priest.hidden = goal === 'confess' && !priest.route.length;
  const vestOn = !!(S.mass || plan.masses.some(ma => m >= ma.start - 5 && m < ma.start));
  priest.look = Object.assign({}, PRIEST_LOOK, { vest: vestOn ? (S.lit.hex === '#f4efe6' ? '#e8c45a' : S.lit.hex) : '#f7f3ea' });
  priest.pose = (S.massPhase && priest.goal === 'chair' && !priest.route.length && S.massPhase.pose === 'sit') ? 'sit' : 'stand';
  updateLife(m, dt);
  updateXmas(m, dt);
  // ---- giáo dân đến lễ
  spawnParishioners(m);
  // ---- lá rụng
  if (S.leaves.length < 10 && Math.random() < dt * .08) {
    const tr = props.filter(p => p.k === 'tree'); const t = pick(tr); const lx = t.x + rnd(-10, 42), ly = t.y + rnd(30, 50);
    if (!solidAt(lx, ly) && areaAt(lx, ly).id === 'yard') S.leaves.push({ x: lx, y: ly, c: pick(['#c79a3a', '#b5653a', '#d8b45a']) });
  }
  // ---- nến của NPC
  if (Math.random() < dt * .03) { const cp = pick(props.filter(p => p.k === 'candles')); const sl = S.candles[cp.id] = S.candles[cp.id] || []; const i = (Math.random() * 6) | 0; if (!(sl[i] > S.clock)) sl[i] = S.clock + rnd(60, 160); }
}

function updateShifts(m) {
  const plan = S.plan, any = (a, b) => plan.masses.some(ma => m >= ma.start + a && m < ma.end + b);
  const W = (a, b) => m >= a && m < b, L = (a, b) => m >= a + 3 && m < b;   // L: ca đã bắt đầu từ lâu
  shiftNPC(secretary, W(450, 690) || W(810, 1020), TO_OFFICE, n => { n.dir = 'down'; }, null, null, L(450, 690) || L(810, 1020));
  shiftNPC(sister, W(505, 645), TO_HALL.concat([[968, 700], [968, 652]]), n => { n.dir = 'down'; }, null, null, L(505, 645));
  kids.forEach((k, i) => shiftNPC(k, W(524 + i * .8, 634 + i * .5), TO_HALL.concat([[952, 756], [k.homeX, 756], [k.homeX, k.homeY]]), n => { n.pose = 'sit'; n.dir = 'up'; }, null, null, L(524 + i * .8, 634)));
  choirPractice.forEach((k, i) => shiftNPC(k, W(888 + i * .7, 995 + i * .4), TO_HALL.concat([[952, 704], [k.homeX, 704], [k.homeX, k.homeY]]), n => { n.dir = 'up'; }, null, null, L(888 + i * .7, 995)));
  shiftNPC(beggar, W(390, 1110), [[568, 1004], [500, 990], [488, 972]], n => { n.pose = 'sit'; n.dir = 'down'; }, null, null, L(390, 1110));
  // ca đoàn: vào từ cửa chính, lên cung thánh, ngồi ghế dài cạnh đàn organ
  choirNPC.forEach((c, i) => {
    const p = GATE_IN.concat([[576, 300], [512, 262], [512, 214], [c.homeX, 214], [c.homeX, c.homeY]]);
    if (shiftNPC(c, any(-44 + i * .6, 2 + i * .4), p, n => { n.dir = 'right'; }, null, null, any(-8, 0)) && !c.route.length) { c.pose = S.massPhase ? (S.massPhase.pose === 'stand' ? 'stand' : 'sit') : 'sit'; c.dir = 'right'; }
  });
  // người đọc sách
  const lecIn = GATE_IN.concat([[576, 312], [536, 312], [536, 331]]);
  if (shiftNPC(lector, any(-34, 2), lecIn, n => { n.node = 'lectorSeat'; n.goal = 'lectorSeat'; }, n => n.goal === 'lectorSeat' && !n.route.length, () => rev(lecIn), any(-6, 0))) {
    const lecGoal = S.massPhase && S.massPhase.lector && priest.goal !== 'ambo' ? 'ambo' : 'lectorSeat';
    goNode(lector, lecGoal);
    if (!lector.route.length && lector.goal === 'lectorSeat') { lector.pose = S.massPhase ? (S.massPhase.pose === 'stand' ? 'stand' : S.massPhase.pose) : 'sit'; lector.dir = 'up'; } else if (!lector.route.length) { lector.pose = 'stand'; lector.dir = 'down'; }
  }
  // lễ sinh: đến phòng thánh sớm, ra cung thánh khi gần giờ lễ
  servers.forEach((s, i) => {
    if (!shiftNPC(s, any(-46 + i * .8, 6), TO_SAC, n => { n.node = 'sacIn'; n.goal = 'sacIn'; }, n => n.goal === 'sacIn' && !n.route.length, () => rev(TO_SAC), any(-14, 0))) return;
    const serve = !!S.mass || plan.masses.some(ma => m >= ma.start - 5 && m < ma.start);
    goNode(s, serve ? (i ? 'serverR' : 'serverL') : 'sacIn');
    if (!s.route.length && serve) { s.dir = i ? 'left' : 'right'; s.pose = S.massPhase && S.massPhase.pose === 'kneel' && S.massPhase.id !== 'communion' ? 'kneel' : 'stand'; }
  });
  // ông biện đón người ở cửa
  if (shiftNPC(usher, any(-36, 3), GATE_IN.concat([[556, 600]]), n => { n.dir = 'up'; }, null, null, any(-10, 0)) && !usher.route.length) {
    usher.dir = S.mass ? 'up' : 'down';
    if (!S.mass && Math.random() < .004) say(usher, pick(['Mời anh chị vào, còn chỗ phía trên.', 'Chào con, vào lễ đi con.', 'Nhớ tắt chuông điện thoại nha.']), 2.5);
  }
  usher.tool = S.massPhase && S.massPhase.offering ? 'basket' : null;
}

/* ------------------------------------------------------------------ giáo dân (NPC) */
let spawnPlan = [];
function planCrowd(mass) {
  const n = S.lit.sunday ? 30 : mass.i === 0 ? 20 : 16; spawnPlan = [];
  for (let i = 0; i < n; i++) spawnPlan.push({ at: mass.start - 22 + Math.random() * 21 + (i < 2 ? 25 : 0), done: false });
  if (mass.i === 0) spawnPlan.push({ at: mass.start - 24, old: true, done: false });
}
function freeSeat() {
  const free = seats.filter(s => !s.taken && !(s.row === 20 && s.tx === 33));
  if (!free.length) return null;
  const sc = new Map(free.map(s => [s, s.row + Math.abs(s.tx - 35.5) * .6 + Math.random() * 8]));
  free.sort((a, b) => sc.get(a) - sc.get(b));
  return free[(Math.random() * Math.min(free.length, 6)) | 0];
}
function seatBeside(seat) { return seats.find(s => s.row === seat.row && Math.abs(s.tx - seat.tx) === 1 && !s.taken && !(s.row === 20 && s.tx === 33)); }
function entryPath(fromParking) {
  const left = Math.random() < .5, x = left ? 504 : 648;
  const a = fromParking ? [[192, 880], [504, 880]] : [[568 + rnd(-8, 8), 990], [568, 880], [x, 880]];
  return a.concat([[x, 744], [576, 744], [576, 698], [576, 664], [576 + rnd(-10, 10), 610]]);
}
function spawnParishioners(m) {
  {   // trước lễ (hoặc vào game giữa lễ): lên kế hoạch đám đông cho thánh lễ này
    const next = S.mass || S.plan.masses.find(ma => m >= ma.start - 25 && m < ma.start);
    if (next && S._planned !== S.dayIdx + ':' + next.start) { S._planned = S.dayIdx + ':' + next.start; planCrowd(next); }
  }
  for (const sp of spawnPlan) {
    if (sp.done || m < sp.at) continue; sp.done = true;
    if (sp.old) { spawnOldLady(); continue; }
    const seat = freeSeat(); if (!seat) continue;
    if (m - sp.at > 4) {   // lẽ ra đã đến từ trước (vào game muộn): ngồi sẵn trong ghế
      const n = mkNPC({ x: seat.x, y: seat.y, dir: 'up', pose: Math.random() < .3 ? 'kneel' : 'sit', talk: NPC_LINES.parish });
      n.seat = seat; seat.taken = n.id; n.state = 'seated';
      const s2 = Math.random() < .25 && seatBeside(seat);
      if (s2) { const k = mkNPC({ x: s2.x, y: s2.y, dir: 'up', pose: 'sit', look: Object.assign(randomLook(Math.random), { kind: 'kid' }), talk: NPC_LINES.kid }); k.seat = s2; s2.taken = k.id; k.state = 'seated'; }
      continue;
    }
    const park = Math.random() < .4, ep = entryPath(park);
    const n = mkNPC({ x: park ? 180 : 568, y: park ? 880 : 1000, speed: rnd(28, 38), talk: NPC_LINES.parish });
    n.seat = seat; seat.taken = n.id; n.state = 'arrive';
    walk(n, ep.concat(pathToSeat(seat)), () => { n.state = 'seated'; n.pose = 'kneel'; n.dir = 'up'; n.kneelT = rnd(4, 10); });
    const s2 = Math.random() < .25 && seatBeside(seat);
    if (s2) {   // con nhỏ đi sát bên cạnh
      const k = mkNPC({ x: n.x + 8, y: n.y + 6, speed: n.speed, look: Object.assign(randomLook(Math.random), { kind: 'kid' }), talk: NPC_LINES.kid });
      k.seat = s2; s2.taken = k.id; k.state = 'arrive';
      walk(k, ep.map(([a, b]) => [a + 8, b + 6]).concat(pathToSeat(s2)), () => { k.state = 'seated'; k.pose = 'kneel'; k.dir = 'up'; k.kneelT = rnd(3, 8); });
    }
  }
}
function spawnOldLady() {
  if (oldLady) removeNPC(oldLady);
  oldLady = mkNPC({ name: 'Cụ Năm', role: 'old', x: 540, y: 960, speed: 18, look: { kind: 'old', skin: SKINS[1], hair: '#a0a0a8', hairStyle: 2, top: '#7a5a8a', bottom: '#2b2b33' }, talk: NPC_LINES.old });
  say(oldLady, 'Ai dắt cụ vào nhà thờ với…', 5);
}
function updateOldLady(dt) {
  const n = oldLady; if (!n) return;
  if (n.follow) {
    const d = dist(n.x, n.y, player.x, player.y);
    if (d > 20) { n.route = [[player.x - 6, player.y + 6]]; } else n.route = [];
    if (areaAt(n.x, n.y).id === 'church' && n.y < 640) {
      n.follow = false; n.arrived = true; say(n, 'Cảm ơn con, Chúa chúc lành cho con!', 4); P.charity += 8; qAdd('charity'); toast('Bạn đã giúp cụ Năm 💛', 'good');
      const seat = freeSeat(); if (seat) { n.seat = seat; seat.taken = n.id; n.state = 'arrive'; walk(n, [[576, 610]].concat(pathToSeat(seat)), () => { n.state = 'seated'; n.pose = 'sit'; n.dir = 'up'; }); }
    }
    if (d > 260) { n.follow = false; say(n, 'Con đi nhanh quá, cụ theo không kịp…'); }
  } else if (!n.arrived && S.mass && !n.route.length && !n.selfWalk) {
    n.selfWalk = true; const seat = freeSeat(); if (seat) { n.seat = seat; seat.taken = n.id; n.state = 'arrive'; walk(n, entryPath(false).concat(pathToSeat(seat)), () => { n.state = 'seated'; n.pose = 'sit'; n.dir = 'up'; }); }
  }
}

/* ------------------------------------------------------------------ diễn tiến Thánh Lễ */
function beginMass(mass) {
  S.ms = { start: mass.start, inTime: 0, total: 0, poseOk: 0, poseTotal: 0, responses: 0, offering: false, communion: 0, late: !inChurch(), early: inChurch(), lastCheck: 0, wrongT: 0 };
  if (inChurch()) qAdd('early');
  S.ring = null; S.ringAt = (!P.phoneSilent && Math.random() < .65) ? rnd(.25, .8) : -1;
  S.alert = 100; SFX.organ(true);
  toast('✝ ' + mass.name + ' bắt đầu' + (inChurch() ? '' : ' — bạn đang ở ngoài nhà thờ!'), inChurch() ? 'good' : 'warn');

  if (!P.phoneSilent && inChurch()) toast('📱 Nhớ tắt chuông điện thoại (P)!', 'warn');
}
function onPhase(ph, i) {
  if (!ph) return;
  S.call = null; $('callout').style.display = 'none'; S._called = 0; S._called2 = 0; S.capIdx = -1;
  SFX.organ(!!ph.hymn);
  if (ph.bells) { SFX.handbell(0); setTimeout(() => SFX.handbell(0), 4200); setTimeout(() => SFX.handbell(0), 8200); }
  if (ph.id === 'consecration') toast('🔔 Truyền phép — mọi người quỳ gối (K)', 'gold');
  if (ph.intention && P.intention) { S.intentionMsg = 'Thánh Lễ hôm nay cũng xin cầu cho: ' + P.intention + ' — theo ý ' + P.name; P.intention = null; }
  if (ph.offering) { walk(usher, [[576, 600], [576, 320], [576, 600], [556, 600]], null); }
  if (ph.communion) S.commRows = 0;
  if (ph.blessing) { npcs.forEach(n => { if (n.state === 'seated' && Math.random() < .5) n.signT = rnd(0, 1.2); }); }
  // giáo dân về sau lễ: tại ca kết lễ
  if (ph.id === 'recessional') for (const n of npcs) if (n.state === 'seated' && n.role === 'parish' || n === oldLady && n.state === 'seated') leaveChurch(n, rnd(2, 10));
}
function leaveChurch(n, delay) {
  n.state = 'leaving'; n.leaveT = delay;
}
function massTick(ph, dt) {
  const ms = S.ms; if (!ms) return;
  const here = inChurch();
  ms.total += dt; if (here) ms.inTime += dt;
  if (here && ms.late === true && !ms.lateChecked) { ms.lateChecked = true; const gi = S.mass.phases.findIndex(p => p.gospel); ms.lateBad = S.phaseIdx > gi; toast(ms.lateBad ? 'Bạn đến muộn sau Tin Mừng…' : 'Bạn đến hơi muộn, nhẹ nhàng vào chỗ nhé.', 'warn'); }
  // tư thế
  if (here && !ph.communion) {
    const pose = player.seat ? player.pose : (player.bench ? 'sit' : player.pose === 'kneel' ? 'kneel' : 'stand');
    const want = ph.pose, ok = pose === want || (want === 'kneel' && !player.seat && pose === 'stand' && player.y > T16(36));
    ms.poseTotal += dt; if (ok) { ms.poseOk += dt; ms.wrongT = 0; } else ms.wrongT += dt;
    if (ms.wrongT > 3.5) { ms.wrongT = -6; toast({ stand: 'Mọi người đang ĐỨNG — nhấn F', sit: 'Mọi người đang NGỒI — nhấn F', kneel: 'Mọi người đang QUỲ — nhấn K' }[want] + (player.seat ? '' : ' (hãy vào ghế: E)'), 'warn'); }
  }
  // lời xướng — đáp
  if (ph.call && !S._called && S.phaseP >= ph.callAt) { S._called = 1; startCall(ph.call); }
  if (ph.call2 && !S._called2 && S.phaseP >= ph.call2At) { S._called2 = 1; startCall(ph.call2); }
  if (S.call) { S.callT -= dt; if (S.callT <= 0) { S.call = null; $('callout').style.display = 'none'; } }
  // bài giảng: buồn ngủ
  if (ph.homily && here) {
    S.alert -= dt * (1.6 + (100 - P.energy) / 30);
    if (S.alert < 0) { S.alert = 0; if (S.sleep <= 0) { S.sleep = 4; toast('Bạn ngủ gật mất rồi… 😴', 'warn'); P.peace = Math.max(0, P.peace - 4); } }
  } else S.alert = Math.min(100, S.alert + dt * 20);
  if (S.sleep > 0) { S.sleep -= dt; if (S.sleep <= 0) { S.alert = 60; toast('Bà bên cạnh khều nhẹ — bạn tỉnh dậy.'); } }
  // điện thoại reo
  const prog = (S.minute - S.mass.start) / S.mass.dur;
  if (S.ringAt > 0 && prog >= S.ringAt && here) { S.ringAt = -1; if (!P.phoneSilent) { S.ring = { t: 5, beep: 0 }; $('alarm').style.display = 'block'; } }
  if (S.ring) {
    S.ring.t -= dt; S.ring.beep -= dt; if (S.ring.beep <= 0) { S.ring.beep = 1.3; SFX.phone(); }
    if (S.ring.t <= 0) { S.ring = null; $('alarm').style.display = 'none'; P.peace = Math.max(0, P.peace - 20); toast('Điện thoại reo cả nhà thờ… mọi người quay lại nhìn 😳', 'warn'); npcs.forEach(n => { if (n.state === 'seated' && dist(n.x, n.y, player.x, player.y) < 90) say(n, '!', 2); }); P.phoneSilent = true; }
  }
  // dâng tiền
  if (ph.offering && here && !ms.offering && !ms.offerAsked && S.phaseP > .3 && !modal.open && !MG.active) {
    ms.offerAsked = true;
    modal.show('Dâng tiền', '<p>Ông Biện chuyền giỏ dâng tiền đến hàng ghế của bạn.</p>', [2, 5, 10, 20].map(v => ({ label: fmtMoney(v), disabled: P.money < v, fn: () => { P.money -= v; ms.offering = true; P.faith += 4; SFX.coin(); qAdd('offering'); } })).concat([{ label: 'Chuyền giỏ đi', fn: () => { } }]));
  }
  // rước lễ: các hàng lần lượt lên
  if (ph.communion) communionFlow(dt); communionQueueTick(dt);
  // giáo dân theo tư thế
  for (const n of npcs) if (n.state === 'seated' && n.role === 'parish' || n === oldLady && n.state === 'seated') {
    if (n.commState) continue;
    if (n.kneelT > 0) continue;
    const want = ph.pose; if (n.pose !== want) { n.poseLag = (n.poseLag || rnd(.2, 1.6)) - dt; if (n.poseLag <= 0) { n.pose = want; n.poseLag = 0; } }
  }
  // NPC thưa
  if (S.call && Math.random() < dt * 3) { const c = pick(npcs.filter(n => n.state === 'seated')); if (c) say(c, S.call[1], 1.8); }
  if (ph.peace && Math.random() < dt * 4) { const c = pick(npcs.filter(n => n.state === 'seated')); if (c) say(c, '🙏', 1.5); }
}
function startCall(c) {
  S.call = c; S.callT = 6;
  const el = $('callout'); el.innerHTML = '<span class="dim">' + (S.massPhase.lector && priest.goal !== 'ambo' && !S.massPhase.peace ? 'Người đọc' : 'Linh mục') + ':</span> «' + esc(c[0]) + '»<br><span class="key">R</span> Thưa: <b>' + esc(c[1]) + '</b>';
  el.style.display = inChurch() ? 'block' : 'none';
  say(S.massPhase.lector && priest.goal !== 'ambo' ? lector : priest, c[0], 3);
}
const commQueue = [];
function communionFlow(dt) {
  const p = S.phaseP; const rows = PEW_ROWS.length;
  const rowsGo = Math.min(rows, Math.floor(p / .6 * rows) + 1);
  for (const n of npcs) {
    if (n.state !== 'seated' || n.commState || !n.seat) continue;
    const r = PEW_ROWS.indexOf(n.seat.row); if (r < 0 || r >= rowsGo) continue;
    if (n.commSkip === undefined) n.commSkip = Math.random() < .3;
    if (n.commSkip) continue;
    n.commState = 'go'; const s = n.seat, lane = s.y - 19;
    walk(n, [[s.x, lane], [s.x < 576 ? 566 : 586, lane]], () => { n.commState = 'queue'; commQueue.push(n); });
  }
}
function communionQueueTick(dt) {
  for (let i = 0; i < commQueue.length; i++) {
    const n = commQueue[i]; const tx = 576, ty = 290 + i * 10;
    if (!n.route.length || n.route[n.route.length - 1][1] !== ty) n.route = [[tx, ty]];
    if (i === 0 && dist(n.x, n.y, tx, ty) < 2) { n.commT = (n.commT || 0) + dt; if (n.commT > 1.1) { say(priest, 'Mình Thánh Chúa Kitô.', 1); say(n, 'Amen.', 1); commQueue.shift(); n.commState = 'back'; const s = n.seat, lane = s.y - 19; walk(n, [[s.x < 576 ? 556 : 596, 300], [s.x < 576 ? 556 : 596, lane], [s.x, lane], [s.x, s.y]], () => { n.commState = 'done'; n.pose = 'kneel'; n.dir = 'up'; }); i--; } }
  }
}
function endMass(mass) {
  SFX.organ(false); S.call = null; $('callout').style.display = 'none'; S.ring = null; $('alarm').style.display = 'none'; commQueue.length = 0;
  for (const n of npcs) { n.commState = null; n.commSkip = undefined; if (n.state === 'seated') leaveChurch(n, rnd(0, 6)); }
  const ms = S.ms; S.ms = null; if (!ms) return;
  const att = ms.total ? ms.inTime / ms.total : 0, acc = ms.poseTotal ? ms.poseOk / ms.poseTotal : 0;
  P.daily.masses[mass.start] = { att, acc };
  if (att < .2) return;
  const full = att >= .75 && !ms.lateBad;
  const xp = Math.round(10 + 20 * att + 20 * acc);
  P.faith += xp; P.peace = Math.min(100, P.peace + (full ? 15 : 5)); if (full) { P.masses++; qAdd('mass'); }
  modal.show('Kết thúc ' + mass.name, '<p>Có mặt: <b>' + Math.round(att * 100) + '%</b> · Đúng tư thế: <b>' + Math.round(acc * 100) + '%</b> · Thưa: <b>' + ms.responses + '</b> lần</p><p>' + (ms.communion === 1 ? 'Bạn đã rước lễ. ' : ms.communion === 2 ? 'Bạn đã nhận phép lành. ' : '') + (ms.offering ? 'Bạn đã dâng tiền. ' : '') + '</p><p>Đức tin <b>+' + xp + '</b>' + (full ? ' · Tham dự trọn Thánh Lễ ✔' : ms.lateBad ? ' · Đến muộn sau Tin Mừng nên chưa tính trọn lễ' : '') + '</p>', [{ label: 'Tạ ơn Chúa' }]);
}

/* ------------------------------------------------------------------ cập nhật NPC */
function updateNPCs(dt) {
  buildNpcGrid();
  for (let i = npcs.length - 1; i >= 0; i--) {
    const n = npcs[i];
    scriptTick(n, dt);
    if (n.bubbleT > 0) n.bubbleT -= dt;
    if (n.kneelT > 0) { n.kneelT -= dt; if (n.kneelT <= 0) n.pose = S.massPhase ? S.massPhase.pose : 'sit'; }
    if (n.signT > 0) { n.signT -= dt; if (n.signT <= 0) say(n, '✝', 1.2); }
    if (n.state === 'leaving') {
      n.leaveT -= dt;
      if (n.leaveT <= 0) {
        n.state = 'exit'; n.pose = 'stand'; const s = n.seat; if (s) { s.taken = null; }
        const pts = s ? [[s.x, s.y - 19], [576 + rnd(-8, 8), s.y - 19]] : [];
        const park = Math.random() < .4, left = Math.random() < .5, x = left ? 504 : 648;
        walk(n, pts.concat([[576, 610], [576, 664], [576, 698], [576, 744], [x, 744], [x, 880]], park ? [[192, 880], [180, 900]] : [[568, 880], [568, 1000]]), () => { if (n === oldLady) oldLady = null; removeNPC(n); });
        n.seat = null;
      }
    }
    if (n.route && n.route.length) {
      const tgt = n.route[0], dx = tgt[0] - n.x, dy = tgt[1] - n.y, d = Math.hypot(dx, dy), sp = n.speed * dt;
      if (n.pose === 'sit' || n.pose === 'kneel') n.pose = 'stand';
      if (d <= sp) { n.x = tgt[0]; n.y = tgt[1]; n.route.shift(); if (n.routeNodes) n.node = n.routeNodes.shift(); if (!n.route.length) { n.frame = 0; if (n.onArrive) { const f = n.onArrive; n.onArrive = null; f(n); } } }
      else { let mx = dx / d * sp, my = dy / d * sp; if (d > 8 && AVOID_ROLES.has(n.role)) { const av = avoidVec(n, dx / d, dy / d); if (av[0] || av[1]) { const ex = av[0] * n.speed * dt, ey = av[1] * n.speed * dt; if (boxFree(n.x + mx + ex, n.y + my + ey)) { mx += ex; my += ey; } } } n.x += mx; n.y += my; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); n.animT += dt; if (n.animT > .085) { n.animT = 0; n.frame = (n.frame + 1) % 8; } }
      n.moving = true;
    } else {
      n.moving = false;
      if (n.role === 'priest' || n.role === 'lector' && n.goal === 'ambo') n.dir = n.goal === 'confess' ? 'up' : 'down';
      if (n.role === 'priest' && n.goal === 'office') n.dir = 'down';
    }
  }
  updateOldLady(dt);
  updateCritters(dt);
}

/* ------------------------------------------------------------------ mini game */
const MG = {
  active: null,
  open(kind) { this.active = kind; $('ov').classList.remove('hidden'); pauseSolo(true); },
  close() { this.active = null; $('ov').classList.add('hidden'); pauseSolo(false); },
  key(e) { if (e.key === 'Escape') { this.finish && this.finish(true); return; } const k = e.key.toLowerCase(); if (this.held) { if (this.held[k] && e.repeat) return; this.held[k] = true; } if (this.onKey) this.onKey(k); },
  /* Lần chuỗi Mân Côi: nhấn SPACE khi vòng sáng trùng hạt chuỗi */
  rosary(atGrotto) {
    const dow = S.date.getDay(), mys = MYSTERIES[MYSTERY_BY_DOW[dow]], dec = (P.daily.rosaryN || 0) % 5;
    const beads = [{ k: 'Lạy Cha', txt: PRAYERS.ourFather }].concat(Array.from({ length: 10 }, (_, i) => ({ k: 'Kính Mừng ' + (i + 1), txt: PRAYERS.hailMary })), [{ k: 'Sáng Danh', txt: PRAYERS.glory }]);
    let i = 0, ph = 0, good = 0, msg = '', msgT = 0;
    this.open('rosary');
    const oc = $('ovCv'), g = oc.getContext('2d'); oc.width = 960; oc.height = 540; g.setTransform(4, 0, 0, 4, 0, 0); g.imageSmoothingEnabled = false;
    $('ovTitle').textContent = 'Kinh Mân Côi — ' + mys.name; $('ovSub').textContent = 'Thứ ' + ['nhất', 'hai', 'ba', 'tư', 'năm'][dec] + ': ' + mys.list[dec];
    $('ovHint').innerHTML = '<span class="key">SPACE</span> khi vòng sáng khép vào hạt chuỗi · <span class="key">Esc</span> dừng';
    this.onKey = k => {
      if (k !== ' ') return;
      const err = Math.abs(ph - 1); if (err < .2) { good++; msg = 'Sốt sắng ✨'; SFX.tone(660 + i * 20, .25, { vol: .05 }); } else { msg = 'Hơi vội…'; SFX.tone(220, .15, { vol: .04 }); }
      msgT = .8; i++; ph = 0; if (i >= beads.length) this.finish(false);
    };
    this.finish = aborted => {
      this.close(); this.tick = null;
      if (aborted || i < beads.length) { toast('Bạn dừng lần chuỗi.'); return; }
      P.daily.rosaryN = (P.daily.rosaryN || 0) + 1;
      const score = good / beads.length; P.faith += Math.round(8 + 12 * score); P.peace = Math.min(100, P.peace + (atGrotto ? 18 : 10));
      qAdd('rosary'); if (P.penance) { P.penance = false; toast('Bạn đã làm xong việc đền tội.', 'good'); }
      toast('📿 Xong một chục — sốt sắng ' + Math.round(score * 100) + '%', 'good');
    };
    this.tick = dt => {
      ph += dt / 2.0; if (ph > 1.45) { ph = 0; msg = 'Lỡ nhịp'; msgT = .6; i++; if (i >= beads.length) { this.finish(false); return; } }
      if (msgT > 0) msgT -= dt;
      g.fillStyle = '#120f19'; g.fillRect(0, 0, 240, 135);
      const cx = 120, cy = 62, R = 44;
      for (let b = 0; b < 12; b++) {
        const a = -Math.PI / 2 + b / 12 * Math.PI * 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
        const done = b < i, cur = b === i, big = b === 0 || b === 11;
        g.fillStyle = done ? '#ffcf5a' : cur ? '#f4efe6' : '#4a4360'; const s = big ? 6 : 4; g.fillRect(x - s / 2 | 0, y - s / 2 | 0, s, s);
        if (cur) { const rr = (1 - Math.min(ph, 1)) * 18 + 4; g.strokeStyle = Math.abs(ph - 1) < .2 ? '#5be08a' : '#9fd2ee'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.stroke(); }
      }
      g.fillStyle = '#d7b14a'; g.fillRect(cx - 1, cy + R + 4, 3, 14); g.fillRect(cx - 5, cy + R + 8, 11, 3);
      g.fillStyle = '#f4efe6'; g.font = '10px VT323, monospace'; g.textAlign = 'center';
      g.fillText(i < beads.length ? beads[i].k : '', cx, cy + 3);
      if (msgT > 0) { g.fillStyle = '#5be08a'; g.fillText(msg, cx, cy - 12); }
      $('ovText').textContent = i < beads.length ? beads[i].txt : '';
    };
  },
  /* Trò chơi nhịp: tập hát ca đoàn / kéo chuông Truyền Tin */
  rhythm({ title, sub, notes, lanes, keysL, onDone, play }) {
    this.open('rhythm'); this._lanes = lanes;
    const oc = $('ovCv'), g = oc.getContext('2d'); oc.width = 960; oc.height = 540; g.setTransform(4, 0, 0, 4, 0, 0);
    $('ovTitle').textContent = title; $('ovSub').textContent = sub;
    $('ovHint').innerHTML = keysL.map(k => '<span class="key">' + k.toUpperCase() + '</span>').join(' ') + ' khi nốt chạm vạch · <span class="key">Esc</span> dừng';
    $('ovText').textContent = '';
    let t = -2, hit = 0, miss = 0; const fx = [];
    const st = notes.map(n => ({ ...n, done: false }));
    const lw = 30, x0 = 120 - lanes * lw / 2, lineY = 112, speed = 46;
    this.onKey = k => {
      const lane = keysL.indexOf(k); if (lane < 0) return;
      let best = null, bd = .22;
      for (const n of st) if (!n.done && n.lane === lane) { const d = Math.abs(n.t - t); if (d < bd) { bd = d; best = n; } }
      if (best) { best.done = true; hit++; play(best, true); fx.push({ x: x0 + lane * lw + lw / 2, y: lineY, t: .4, c: '#5be08a' }); }
      else { fx.push({ x: x0 + lane * lw + lw / 2, y: lineY, t: .3, c: '#ff5a5a' }); }
    };
    this.finish = aborted => { this.close(); this.tick = null; if (!aborted) onDone(hit / st.length); else toast('Bạn dừng lại giữa chừng.'); };
    const end = st[st.length - 1].t + 1.5;
    this.tick = dt => {
      t += dt;
      for (const n of st) if (!n.done && t - n.t > .22) { n.done = true; miss++; if (play.missSound) play(n, false); }
      if (t > end) { this.finish(false); return; }
      g.fillStyle = '#120f19'; g.fillRect(0, 0, 240, 135);
      for (let l = 0; l < lanes; l++) { g.fillStyle = l % 2 ? '#1b1824' : '#221e2e'; g.fillRect(x0 + l * lw, 0, lw, 135); g.fillStyle = '#9a93ab'; g.font = '10px VT323, monospace'; g.textAlign = 'center'; g.fillText(keysL[l].toUpperCase(), x0 + l * lw + lw / 2, 130); }
      g.fillStyle = '#ffcf5a'; g.fillRect(x0, lineY, lanes * lw, 2);
      for (const n of st) { if (n.done) continue; const y = lineY - (n.t - t) * speed; if (y < -8 || y > 140) continue; g.fillStyle = '#58a6ff'; g.fillRect(x0 + n.lane * lw + 5, y - 3, lw - 10, 6); g.fillStyle = '#b4dcff'; g.fillRect(x0 + n.lane * lw + 5, y - 3, lw - 10, 1); }
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t -= dt; if (f.t <= 0) { fx.splice(i, 1); continue; } g.strokeStyle = f.c; g.beginPath(); g.arc(f.x, f.y, 14 - f.t * 20, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = '#f4efe6'; g.textAlign = 'left'; g.fillText('Trúng ' + hit + '/' + st.length, 6, 12);
    };
  },
  choir(forQuest) { this.sing('silent', forQuest); },
  sing(song, forQuest) {
    const joy = song === 'joy', mel = joy ? SFX.JOY : SFX.SILENT_NIGHT, beat = joy ? .55 : .42, pitches = [...new Set(mel.map(n => n[0]))].sort((a, b) => SFX.MIDI[a] - SFX.MIDI[b]);
    const laneOf = p => Math.min(3, Math.floor(pitches.indexOf(p) / pitches.length * 4));
    let t = 0; const notes = mel.map(([p, d]) => { const n = { t, lane: laneOf(p), midi: SFX.MIDI[p] }; t += d * beat; return n; });
    const play = (n, ok) => { SFX.tone(SFX.NOTE(n.midi), .4, { type: 'triangle', vol: ok ? .08 : .02, attack: .02 }); if (ok) SFX.tone(SFX.NOTE(n.midi - 12), .4, { type: 'sine', vol: .03 }); };
    play.missSound = true;
    const quest = joy ? 'xcarol' : 'choir';
    this.rhythm({ title: joy ? 'Đêm thánh ca — «Joy to the World»' : 'Tập hát ca đoàn', sub: joy ? 'L. Mason, 1839 — hát cùng ca đoàn Cêcilia trên sân khấu chợ' : '«Đêm Thánh Vô Cùng» (Stille Nacht) — cùng ca đoàn Cêcilia', notes, lanes: 4, keysL: ['d', 'f', 'j', 'k'], play,
      onDone: r => {
        toast('Bạn hát đúng ' + Math.round(r * 100) + '% nốt.', r > .6 ? 'good' : ''); P.faith += Math.round(r * 10);
        if (joy && r >= .4) { P.peace = Math.min(100, P.peace + 6); npcs.forEach(n => { if (n.role === 'shopper' && dist(n.x, n.y, STAGE_C[0], STAGE_C[1]) < 140 && Math.random() < .6) say(n, pick(['👏', 'Hay quá!', 'Hát nữa đi!']), 2); }); }
        if (forQuest && r >= .5) qAdd(quest); else if (forQuest) toast('Cần đúng ít nhất 50% để hoàn thành.');
      } });
  },
  /* Ném vòng: vạch sáng chạy qua lại trên hàng chai, bấm Space/E khi vạch nằm trên chai được đánh dấu */
  toss() {
    this.open('toss');
    const oc = $('ovCv'), g = oc.getContext('2d'); oc.width = 960; oc.height = 540; g.setTransform(4, 0, 0, 4, 0, 0); g.imageSmoothingEnabled = false;
    $('ovTitle').textContent = 'Ném vòng trúng thưởng'; $('ovSub').textContent = '3 vòng — ném khi vạch vàng nằm trên chai có ngôi sao';
    $('ovHint').innerHTML = '<span class="key">Space</span> / <span class="key">E</span> / chạm để ném · <span class="key">Esc</span> dừng';
    const BX = [36, 64, 92, 120, 148, 176, 204], COL = ['#5be08a', '#58a6ff', '#ff5a5a', '#ffd84a', '#c78bff', '#5be08a', '#ff9a3c'];
    let T = 0, thrown = 0, hits = 0, target = Math.random() * 7 | 0, fly = null, msg = '', msgT = 0; const ringed = [];
    const mx = () => 120 + Math.sin(T * (1.6 + thrown * .5)) * 96;
    this.onKey = k => {
      if ((k !== ' ' && k !== 'e' && k !== 'enter') || fly || thrown >= 3) return;
      fly = { x: mx(), t: 0 }; SFX.tone(440, .08, { type: 'triangle', vol: .04 });
    };
    this.finish = aborted => {
      this.close(); this.tick = null;
      if (aborted) { toast('Bạn bỏ dở lượt ném vòng.'); return; }
      const prize = hits >= 3 ? 'teddy' : hits === 2 ? 'cotton' : hits === 1 ? 'cane' : null;
      if (prize) { P.items[prize] = (P.items[prize] || 0) + 1; SFX.chime(); toast('🎯 Trúng ' + hits + '/3! Phần thưởng: ' + XITEMS[prize].icon + ' ' + XITEMS[prize].name + '.', 'good'); }
      else toast('Trượt cả ba vòng — chúc may mắn lần sau!');
    };
    this.tick = dt => {
      T += dt; if (msgT > 0) msgT -= dt;
      if (fly) {
        fly.t += dt * 2.2;
        if (fly.t >= 1) {
          const hit = Math.abs(fly.x - BX[target]) < 7;
          if (hit) { hits++; ringed.push(target); msg = 'Trúng rồi!'; SFX.chime(); } else { msg = 'Trượt!'; SFX.tone(180, .15, { type: 'square', vol: .03 }); }
          msgT = 1; fly = null; thrown++; target = Math.random() * 7 | 0;
          if (thrown >= 3) setTimeout(() => this.active === 'toss' && this.finish(false), 900);
        }
      }
      g.fillStyle = '#1a1424'; g.fillRect(0, 0, 240, 135);
      g.fillStyle = '#7a4f2c'; g.fillRect(16, 82, 208, 8); g.fillStyle = '#a8733f'; g.fillRect(16, 82, 208, 2);
      BX.forEach((x, i) => {
        g.fillStyle = '#1a1420'; g.fillRect(x - 4, 58, 9, 25); g.fillStyle = COL[i]; g.fillRect(x - 3, 66, 7, 16); g.fillRect(x - 1, 59, 3, 8); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x - 2, 67, 1, 12);
        if (i === target && thrown < 3) starPx(g, x, 50, 4, '#ffd84a', '#fff3b0');
        if (ringed.includes(i)) { g.fillStyle = '#ff5a5a'; g.fillRect(x - 6, 74, 13, 2); }
      });
      if (thrown < 3 && !fly) { const x = mx(); g.fillStyle = 'rgba(255,216,74,.35)'; g.fillRect(x - 1, 40, 3, 46); g.fillStyle = '#ffd84a'; g.fillRect(x - 3, 92, 7, 2); }
      if (fly) { const y = 120 - fly.t * 50 - Math.sin(fly.t * Math.PI) * 26; g.strokeStyle = '#ff5a5a'; g.lineWidth = 2; g.beginPath(); g.ellipse(fly.x, y, 7, 3, 0, 0, Math.PI * 2); g.stroke(); }
      g.font = '10px VT323, monospace'; g.textAlign = 'center'; g.fillStyle = '#d8d2e6';
      g.fillText('Vòng: ' + (3 - thrown) + '   Trúng: ' + hits, 120, 120);
      if (msgT > 0) { g.fillStyle = msg === 'Trượt!' ? '#ff8a8a' : '#5be08a'; g.fillText(msg, 120, 30); }
    };
  },
  /* Làm đèn ngôi sao: mỗi cánh sao là một chuỗi phím mũi tên phải bấm đúng trước khi hết giờ */
  craft(forQuest) {
    this.open('craft');
    const oc = $('ovCv'), g = oc.getContext('2d'); oc.width = 960; oc.height = 540; g.setTransform(4, 0, 0, 4, 0, 0); g.imageSmoothingEnabled = false;
    $('ovTitle').textContent = 'Làm đèn ngôi sao'; $('ovSub').textContent = 'Uốn khung tre, dán giấy kiếng cho đủ năm cánh — cùng chị Hoa';
    $('ovHint').innerHTML = 'Bấm đúng chuỗi <span class="key">←</span><span class="key">↑</span><span class="key">→</span><span class="key">↓</span> (hoặc WASD) · <span class="key">Esc</span> dừng';
    const ARR = ['arrowleft', 'arrowup', 'arrowright', 'arrowdown'], WASD = { a: 0, w: 1, d: 2, s: 3 }, SYM = ['←', '↑', '→', '↓'];
    const COLS = ['#e83a3a', '#ffd84a', '#58a6ff', '#5be08a', '#ff9a3c'], LIM = 6;
    let round = 0, seq = [], pos = 0, T = LIM, flash = 0, flashC = '#5be08a'; const res = [];
    const newRound = () => { seq = Array.from({ length: 4 + Math.min(2, round >> 1) }, () => Math.random() * 4 | 0); pos = 0; T = LIM; };
    const next = ok => { res.push(ok); round++; if (round >= 5) this.finish(false); else newRound(); };
    newRound();
    this.dirKey = d => this.onKey(ARR[d]);
    this.onKey = k => {
      const d = ARR.indexOf(k) >= 0 ? ARR.indexOf(k) : (k in WASD ? WASD[k] : -1); if (d < 0 || round >= 5) return;
      if (d === seq[pos]) { pos++; SFX.tone(520 + pos * 90, .08, { type: 'square', vol: .03 }); if (pos >= seq.length) { flash = .4; flashC = '#5be08a'; SFX.chime(); next(true); } }
      else { flash = .3; flashC = '#ff5a5a'; SFX.tone(160, .15, { type: 'square', vol: .04 }); pos = 0; T -= .8; }
    };
    this.finish = aborted => {
      this.close(); this.tick = null; this.dirKey = null;
      if (aborted) { toast('Bạn bỏ dở chiếc đèn.'); return; }
      const good = res.filter(Boolean).length;
      if (good >= 3) { P.items.star = (P.items.star || 0) + 1; P.peace = Math.min(100, P.peace + 4); toast('⭐ Bạn làm xong một chiếc đèn ngôi sao (' + good + '/5 cánh đẹp)! Mở túi đồ (I) để cầm đèn.', 'good'); if (forQuest) qAdd('xlantern'); say(xTeacher, 'Đèn đẹp quá, khéo tay ghê!', 3); }
      else toast('Đèn hơi méo (' + good + '/5 cánh). Làm lại nhé!', 'warn');
    };
    const cx = 120, cy = 56, R1 = 34, R2 = 14, pt = (i, r) => [cx + Math.cos(-Math.PI / 2 + i * Math.PI / 5) * r, cy + Math.sin(-Math.PI / 2 + i * Math.PI / 5) * r];
    this.tick = dt => {
      if (round < 5) { T -= dt; if (T <= 0) { flash = .3; flashC = '#ff9a3c'; SFX.tone(200, .2, { type: 'triangle', vol: .04 }); next(false); if (!this.active) return; } }
      if (flash > 0) flash -= dt;
      g.fillStyle = '#120f19'; g.fillRect(0, 0, 240, 135);
      for (let i = 0; i < 5; i++) {   // cánh sao i: đỉnh ngoài 2i, hai đỉnh trong 2i±1
        const a = pt(2 * i, R1), b = pt(2 * i - 1, R2), c = pt(2 * i + 1, R2);
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.closePath();
        const cur = i === round && round < 5;
        g.fillStyle = i < res.length ? (res[i] ? COLS[i] : '#5a4a50') : cur ? (Math.sin(S.t * 8) > 0 ? '#3a3450' : '#2a2438') : '#1f1b2b'; g.fill();
        g.strokeStyle = '#c8a25a'; g.lineWidth = 1; g.stroke();
        if (i < res.length && res[i]) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(a[0] - 1, a[1] + 3, 2, 2); }
      }
      g.fillStyle = '#c8a25a'; g.fillRect(cx - 1, cy + R1 - 4, 2, 30);
      if (flash > 0) { g.strokeStyle = flashC; g.lineWidth = 2; g.strokeRect(2, 2, 236, 131); }
      if (round < 5) {
        g.font = '12px VT323, monospace'; g.textAlign = 'center';
        const w = 14, x0 = cx - seq.length * w / 2;
        seq.forEach((d, i) => { g.fillStyle = i < pos ? '#5be08a' : i === pos ? '#ffcf5a' : '#6a6280'; g.fillText(SYM[d], x0 + i * w + w / 2, 104); });
        g.fillStyle = '#2a2438'; g.fillRect(60, 112, 120, 4); g.fillStyle = T > 2 ? '#58a6ff' : '#ff5a5a'; g.fillRect(60, 112, 120 * Math.max(0, T) / LIM, 4);
        g.fillStyle = '#9a93ab'; g.font = '9px VT323, monospace'; g.fillText('Cánh ' + (round + 1) + '/5', cx, 126);
      }
    };
  },
  bell(win) {
    const notes = []; let t = 0; for (const grp of [3, 3, 3]) { for (let i = 0; i < grp; i++) { notes.push({ t, lane: 0 }); t += 1.1; } t += 1.6; } for (let i = 0; i < 9; i++) { notes.push({ t, lane: 0 }); t += .9; }
    const play = (n, ok) => { if (ok) { SFX.bell(0, 220, .3); S.bellSwing = 1.2; } };
    this.rhythm({ title: 'Kéo chuông Truyền Tin', sub: 'Ba hồi ba tiếng, rồi chín tiếng — lúc ' + hhmm(win), notes, lanes: 1, keysL: [' '], play,
      onDone: r => { P.daily.angelusDone[win] = 1; Net.send({ t: 'bell', n: 9 }); if (r >= .5) { qAdd('angelus'); modal.show('Kinh Truyền Tin', '<p class="prayer">' + esc(PRAYERS.angelus) + '</p><p class="prayer">' + esc(PRAYERS.hailMary) + '</p>', [{ label: 'Amen' }]); } else toast('Chuông đổ lộn xộn quá… thử lại lần sau nhé.'); } });
    $('ovHint').innerHTML = '<span class="key">SPACE</span> khi nốt chạm vạch · <span class="key">Esc</span> dừng';
  },
};
function startRosary(atGrotto) {
  if (S.massPhase && inChurch()) { toast('Đang Thánh Lễ — lần chuỗi sau lễ nhé.'); return; }
  if (modal.open) return; MG.rosary(atGrotto);
}

/* ------------------------------------------------------------------ chat */
function openChat() { if (Net.mode === 'solo') { toast('Trò chuyện chỉ có khi chơi cùng giáo xứ.'); return; } chatOpen = true; const i = $('chatIn'); i.style.display = 'block'; i.value = ''; i.focus(); }
function closeChat() { chatOpen = false; const i = $('chatIn'); i.blur(); i.style.display = 'none'; }
$('chatIn').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const v = $('chatIn').value.trim().slice(0, 120);
    if (v) {
      if (S.massPhase && inChurch()) { toast('Đang Thánh Lễ — xin giữ thinh lặng 🤫', 'warn'); P.peace = Math.max(0, P.peace - 2); }
      Net.send({ t: 'chat', text: v, name: P.name }); setBubble(v, 5); addChat(P.name, v, true);
    }
    closeChat(); e.preventDefault();
  }
  e.stopPropagation();
});
function addChat(name, text, mine) {
  const d = document.createElement('div'); const b = document.createElement('b'); b.textContent = name + ': '; if (mine) b.className = 'me';
  d.appendChild(b); d.appendChild(document.createTextNode(text)); $('chatlog').appendChild(d);
  while ($('chatlog').children.length > 6) $('chatlog').firstChild.remove();
  setTimeout(() => d.classList.add('old'), 15000);
}
Net.on('chat', ({ p, name, text }) => { if (isMuted(p)) return; addChat(name || 'Khách', text); });
Net.on('join', p => p && toast('👋 ' + p.name + ' đã đến giáo xứ'));
Net.on('leave', p => p && toast(p.name + ' đã về'));
Net.on('peace', p => { toast('🙏 ' + (p ? p.name : 'Ai đó') + ' chúc bạn bình an!'); if (S.massPhase && S.massPhase.peace && p && !P.daily.peaceGreeted.includes(p.id)) { P.daily.peaceGreeted.push(p.id); qAdd('peace'); } });
Net.on('candle', m => { const sl = S.candles[m.prop] = S.candles[m.prop] || []; if (typeof m.slot === 'number' && m.slot >= 0 && m.slot < 12) sl[m.slot] = +m.until || 0; });
Net.on('bell', m => { if (m.n === 9) SFX.angelus(); else SFX.bell(0, 196, .25); S.bellSwing = m.n === 9 ? 14 : 3; });
Net.on('welcome', m => { if (m.name && m.name !== P.name) toast('Tên của bạn có từ không phù hợp nên mọi người sẽ thấy là «' + m.name + '».', 'warn'); if (m.candles) for (const k in m.candles) S.candles[k] = m.candles[k]; toast('Đã vào giáo xứ — ' + (Net.peers.size + 1) + ' người đang ở đây', 'good'); hudDirty = true; });
Net.on('fallback', () => { toast('Không kết nối được máy chủ — chuyển sang chơi nhiều tab trên máy này.', 'warn'); });

/* ------------------------------------------------------------------ vẽ */
const _seedC = new Map();
function lookSeed(l) { const k = lookKey(l); let s = _seedC.get(k); if (s === undefined) { s = 0; for (let i = 0; i < k.length; i++) s = (s * 31 + k.charCodeAt(i)) % 9973; s = s / 9973 * 4.3; _seedC.set(k, s); } return s; }
function inPew(x, y) { for (const s of seats) if (Math.abs(s.x - x) < 2 && Math.abs(s.y - y) < 2) return true; return false; }
const _bare = new WeakMap();   // trong nhà thờ: bỏ mũ (giữ nơ cài tóc, bịt tai)
function bareHead(l) {
  const c = l.cap | 0; if (!l.hat && (!c || c === 2 || c === 6)) return l;
  let b = _bare.get(l); if (!b || b._k !== lookKey(l)) { b = Object.assign({}, l, { hat: false, cap: 0 }); b._k = lookKey(l); _bare.set(l, b); }
  return b;
}
const inNave = (x, y) => areaAt(x, y).id === "church";
function drawChar(g, look, x, y, dir, pose, frame, moving, tool) {
  if (look.kind !== 'santa' && inNave(x, y)) look = bareHead(look);
  let f = 0, ps = pose;
  if (moving) { ps = moving === 2 ? 'run' : 'walk'; f = (frame | 0) % 8; }
  else { const t = S.t + lookSeed(look); f = (pose !== 'kneel' && t % 4.3 < .13 ? 1 : 0) | (((t % 2) / .5) | 0) << 1; }   // bit 1 chớp mắt, bit 2–3 pha nhún khi đứng
  const pew = !moving && pose !== 'stand' && inPew(x, y);
  const dy = pew && pose === 'kneel' ? -6 : 0;                                        // quỳ: nhoài lên bục quỳ phía trước
  if (!pew) charShadow(g, x, y, ps === 'sit' || ps === 'kneel' ? 12 : 10);
  g.drawImage(getSprite(look, dir, f, ps), Math.round(x - SPRITE_W / 2), Math.round(y - SPRITE_H + 1 + dy));
  if (tool) drawTool(g, tool, x, y + dy, dir, S.t, moving);
}
let flashT = 0;
/* dịch canvas thế giới và canvas chữ theo phần lẻ của camera (đơn vị: pixel khung nhìn) */
let _sub = '';
function subPixelShift(fx, fy) {
  const key = fx.toFixed(3) + ',' + fy.toFixed(3); if (key === _sub) return; _sub = key;
  cv.style.transform = 'translate(' + (-fx / CVW * 100) + '%,' + (-fy / CVH * 100) + '%)';
  tx.style.transform = 'translate(' + (-fx / VW * 100) + '%,' + (-fy / VH * 100) + '%)';
}
function watchingStage() { return S.xm.show && S.xm.show.cur.id !== 'rest' && player.y > STAGE_C[1] && dist(player.x, player.y, STAGE_C[0], STAGE_C[1]) < 200; }
function render() {
  if (S.started) {
    // khi ngồi trong nhà thờ, camera nhìn về phía bàn thờ; khi xem sân khấu chợ, nhìn về sân khấu
    const watchStage = watchingStage();
    const look = player.seat ? player.y - VH + 46 : watchStage ? STAGE_C[1] - VH / 2 + 12 : player.y - VH / 2 - 10;
    const tx0 = clamp((watchStage ? (player.x + STAGE_C[0]) / 2 : player.x) - VW / 2, 0, WORLD_W - CVW), ty0 = clamp(look, 0, WORLD_H - CVH);
    if (!cam.init || Math.abs(tx0 - cam.fx) > 200 || Math.abs(ty0 - cam.fy) > 200) { cam.fx = tx0; cam.fy = ty0; cam.init = 1; }
    // bám theo mục tiêu kiểu hàm mũ, cùng một độ trễ cho hai trục, không phụ thuộc tốc độ khung hình
    const k = 1 - Math.exp(-camDt * 6.5);
    cam.fx += (tx0 - cam.fx) * k; cam.fy += (ty0 - cam.fy) * k;
    if (Math.abs(tx0 - cam.fx) < .02) cam.fx = tx0; if (Math.abs(ty0 - cam.fy) < .02) cam.fy = ty0;
  }
  else { cam.fx = T16(36) - VW / 2 + Math.sin(S.t * .12) * 160; cam.fy = T16(22) + Math.sin(S.t * .07) * 140; }
  cam.x = Math.floor(cam.fx); cam.y = Math.floor(cam.fy);
  subPixelShift(cam.fx - cam.x, cam.fy - cam.y);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, CVW, CVH);
  ctx.drawImage(mapCanvas, cam.x, cam.y, CVW, CVH, 0, 0, CVW, CVH);
  ctx.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
  const vis = o => o.x + (o.w || 16) > cam.x - 40 && o.x < cam.x + VW + 40 && o.y + (o.h || 16) > cam.y - 60 && o.y < cam.y + VH + 60;
  for (const p of props) if (p.flat && vis(p)) DRAW[p.k](ctx, p, S.t, S);
  for (const l of S.leaves) DRAW.leaf(ctx, l);
  const list = [];
  for (const p of props) if (!p.flat && vis(p)) list.push({ y: p.sy, f: () => DRAW[p.k](ctx, p, S.t, S) });
  for (const n of npcs) if (!n.hidden && vis({ x: n.x - 8, y: n.y - 28, w: 16, h: 30 })) list.push({ y: n.y, f: () => n.mascot ? drawMascot(ctx, n, S.t) : drawChar(ctx, n.look, n.x, n.y, n.dir, n.pose, n.frame, n.moving, n.tool) });
  paradeDraw(list, vis);
  for (const d of doves) if (d.st !== 'gone' && d.z <= 0 && vis({ x: d.x - 4, y: d.y - 6, w: 8, h: 8 })) list.push({ y: d.y, f: () => drawDove(ctx, d, S.t) });
  for (const [, p] of Net.peers) if (p.look && !p.rd) list.push({ y: p.y, f: () => drawChar(ctx, p.look, p.x, p.y, p.dir || 'down', p.pose || 'stand', p.frame, p.mv, (p.pose || 'stand') === 'stand' ? p.h : null) });
  for (const b of snowballs) list.push({ y: b.y + 12, f: () => drawSnowball(b) });
  const ptool = player.carry || holdTool();
  if (S.started && !player.hidden && (!player.ride || player.ride.st === 'queue')) list.push({ y: player.y + .1, f: () => drawChar(ctx, P.look, player.x, player.y, player.dir, player.pose, player.frame, player.moving ? (player.run ? 2 : 1) : 0, player.pose === 'stand' ? ptool : null) });
  list.sort((a, b) => a.y - b.y); for (const d of list) d.f();
  // tuyết bông rơi trên chợ (toạ độ màn hình)
  if (S.xm.snow.length) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const sc = 1; ctx.fillStyle = 'rgba(255,255,255,.85)'; for (const f of S.xm.snow) ctx.fillRect(Math.round(f.x) * sc, Math.round(f.y) * sc, f.s * sc, f.s * sc); ctx.restore(); }
  drawSplats();
  if (flashT > 0) { flashT -= camDt; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(255,255,255,' + Math.min(.8, flashT * 1.8) + ')'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }
  if (S.xm.on) GARLANDS.forEach(([a, b], i) => { if (Math.max(a[0], b[0]) > cam.x - 10 && Math.min(a[0], b[0]) < cam.x + VW + 10 && Math.max(a[1], b[1]) + 30 > cam.y && Math.min(a[1], b[1]) < cam.y + VH) drawGarland(ctx, a, b, S.t, S.xm.lightsOn, i * 7); });
  for (const d of doves) if (d.z > 0) drawDove(ctx, d, S.t);
  drawButterflies(ctx, S.t);
  drawRays(ctx, S, S.t);
  if (S.seatMark && S.seatMark.t > 0) { const m = S.seatMark, b = Math.round(Math.sin(S.t * 8) * 2); ctx.fillStyle = '#1a1420'; ctx.fillRect(m.x - 3, m.y - 32 + b, 7, 6); ctx.fillStyle = '#ffcf5a'; ctx.fillRect(m.x - 2, m.y - 31 + b, 5, 2); ctx.fillRect(m.x - 1, m.y - 29 + b, 3, 2); ctx.fillRect(m.x, m.y - 27 + b, 1, 1); ctx.fillStyle = 'rgba(255,207,90,.25)'; ctx.fillRect(m.x - 7, m.y - 3, 14, 5); }
  // vòng chỉ dẫn mục tiêu tương tác
  if (target && target.kind === 'prop') { const p = target.p; const ix = p.ix !== undefined ? p.ix : p.x + p.w / 2, iy = p.iy !== undefined ? p.iy : p.y + p.h + 4; ctx.fillStyle = '#ffcf5a'; const b = Math.sin(S.t * 6) > 0 ? 1 : 0; ctx.fillRect(ix - 1, iy - 3 - b, 3, 2); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawLight();
  if (S.park.fw.length) { ctx.setTransform(1, 0, 0, 1, -cam.x, -cam.y); drawFireworks(ctx, S.park.fw); ctx.setTransform(1, 0, 0, 1, 0, 0); }
  parkOverlay();
  if (S.sleep > 0 || (S.massPhase && S.massPhase.homily && inChurch() && S.alert < 35)) {
    const a = S.sleep > 0 ? .85 : (35 - S.alert) / 35 * .6; ctx.fillStyle = 'rgba(5,3,10,' + a + ')'; ctx.fillRect(0, 0, CVW, CVH);
  }
  drawText();
}
function drawLight() {
  const nt = S.night; if (nt <= .02) return;
  lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, CVW, CVH);
  lctx.fillStyle = 'rgba(12,14,42,' + nt + ')'; lctx.fillRect(0, 0, CVW, CVH);
  lctx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a = 1) => { const gx = x - cam.x, gy = y - cam.y; if (gx < -r || gy < -r || gx > VW + r || gy > VH + r) return; const gr = lctx.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); lctx.fillStyle = gr; lctx.fillRect(gx - r, gy - r, r * 2, r * 2); };
  const room = (a, b, c, d, al) => { lctx.fillStyle = 'rgba(0,0,0,' + al + ')'; lctx.fillRect(T16(a) - cam.x, T16(b) - cam.y, T16(c - a + 1), T16(d - b + 1)); };
  room(25, 9, 46, 40, .78); room(48, 9, 52, 15, .6);
  if (!secretary.hidden) room(55, 21, 64, 28, .7);
  if (!sister.hidden || !choirPractice[0].hidden) room(53, 39, 67, 52, .7);
  for (const p of props) if (p.light) hole(p.x + 8, p.y - 20, 60, .85);
  for (const p of props) if (p.k === 'candles') { const sl = S.candles[p.id] || []; if (sl.some(v => v > S.clock)) hole(p.x + p.w / 2, p.y, 30, .8); }
  hole(player.x, player.y - 8, 26, .35);
  parkLights(hole);
  if (!player.carry && (player.hold === 'star' || player.hold === 'paperlantern') && P.items[player.hold] > 0) hole(player.x, player.y - 16, 46, .75);
  if (S.xm.on) {
    for (const k of KIOSKS) if (k.front && S.xm.open) { hole(k.front.x + 24, k.front.y + 26, 54, 1); hole(k.front.x + 24, k.front.y + 6, 22, .8); }
    if (S.xm.treeLit) hole(TREE_C[0], 660, 80, .85);
    for (const [a, b] of GARLANDS) for (let u = .1; u < 1; u += .2) hole(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + Math.sin(Math.PI * u) * 20, 16, .5);
    if (S.xm.show && S.xm.show.cur.id !== 'rest') hole(STAGE_C[0], 815, 90, .8);
    hole(CAR_C[0], CAR_C[1] - 10, 60, .7); hole(2184, 830, 70, .8); hole(1836, 650, 70, .7); hole(1600, 600, 40, .6);
    for (const ax of [1472, 1952]) for (const ay of [100, 212, 324]) hole(ax, ay, 46, .55);
    for (const n of npcs) if (!n.hidden && n.tool === 'lantern') hole(n.x, n.y - 18, 24, .6);
    hole(1140, 520, 24, .6); hole(1140, 860, 24, .6);
  }
  ctx.drawImage(lightCv, 0, 0);
  // ánh nến ấm
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,170,60,' + nt * .06 + ')';
  for (const p of props) if (p.k === 'candles') { const sl = S.candles[p.id] || []; if (sl.some(v => v > S.clock)) ctx.fillRect(p.x - cam.x - 6, p.y - cam.y - 8, p.w + 12, 18); }
  ctx.globalCompositeOperation = 'source-over';
}
/* biển tên các khu (toạ độ thế giới, chân biển) */
const PLACE_TAGS = [
  [576, 690, 'Nhà thờ Giáo xứ Bình An'], [800, 134, 'Phòng thánh'], [928, 506, 'Văn phòng giáo xứ'], [960, 900, 'Nhà giáo lý'],
  [144, 196, 'Hang đá Đức Mẹ'], [336, 526, 'Tháp chuông'], [150, 744, 'Bãi giữ xe'], [712, 722, 'Hang đá Giáng Sinh'],
  [1092, 500, 'Lối vào chợ Giáng Sinh →'], [1536, 738, 'Sân khấu lễ hội'], [1720, 562, 'Vòng quay ngựa gỗ'], [1476, 664, 'Ông già Noel'],
  [1214, 586, 'Lều làm đèn ngôi sao'], [1400, 600, 'Cây thông Giáng Sinh'],
  [2184, 488, 'Sân trượt băng'], [2184, 772, 'Tháp quay Giáng Sinh'], [1600, 580, 'Đài phun nước'], [1322, 594, 'Nhà bánh gừng khổng lồ'], [1836, 584, 'Vòng đu quay'],
  [2392, 148, 'Khu trò chơi →', 160], [2392, 596, 'Khu trò chơi →', 160], [2700, 140, 'Khu trò chơi — chơi miễn phí, thưởng đồng vàng', 220], [2900, 360, 'Công viên Giáng Sinh →', 150],
  // tên các dãy, hiện ở hai lối đi dọc
  ...[[64, 'Dãy món nóng'], [176, 'Dãy bánh kẹo'], [288, 'Dãy đồ uống · đồ trang trí'], [400, 'Dãy quà thủ công']].flatMap(([y, t]) => [[1472, y, t, 90], [1944, y, t, 90]]),
];
function drawText() {
  tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, tx.width, tx.height);
  const k = TK, fs = Math.max(11, Math.round(5.6 * k));
  tctx.font = fs + 'px VT323, monospace'; tctx.textAlign = 'center'; tctx.textBaseline = 'alphabetic';
  const sx = x => (x - cam.x) * k, sy = y => (y - cam.y) * k;
  const label = (x, y, text, col) => { tctx.lineWidth = Math.max(2, k * .9); tctx.strokeStyle = '#0d0b12'; tctx.strokeText(text, sx(x), sy(y)); tctx.fillStyle = col; tctx.fillText(text, sx(x), sy(y)); };
  const bubble = (x, y, text) => {
    const maxW = 70 * k; const words = String(text).split(' '); const lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (tctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur);
    const lh = fs * .95, w = Math.min(maxW, Math.max(...lines.map(l => tctx.measureText(l).width))) + fs * .8, h = lines.length * lh + fs * .5;
    const bx = sx(x) - w / 2, by = sy(y) - h;
    tctx.fillStyle = '#f4efe6'; tctx.fillRect(bx, by, w, h); tctx.strokeStyle = '#0d0b12'; tctx.lineWidth = Math.max(1.5, k * .6); tctx.strokeRect(bx, by, w, h);
    tctx.fillRect(sx(x) - k * 2, by + h, k * 3, k * 2); tctx.fillStyle = '#1b1824';
    lines.forEach((l, i) => tctx.fillText(l, sx(x), by + fs * .85 + i * lh));
  };
  const near = (x, y) => Math.abs(x - player.x) < VW * .6 && Math.abs(y - player.y) < VH * .6;
  // chữ trên bảng tên gian trò chơi, bảng kỷ lục, biển khu trò chơi (vẽ ở đây cho sắc nét)
  const signText = (x, y, text, col, size) => { tctx.save(); tctx.font = Math.round(fs * (size || 1)) + 'px VT323, monospace'; tctx.lineWidth = Math.max(2, k * .7); tctx.strokeStyle = '#2a160c'; tctx.strokeText(text, sx(x), sy(y)); tctx.fillStyle = col; tctx.fillText(text, sx(x), sy(y)); tctx.restore(); };
  if (player.x > 2860) parkSigns(signText, near);
  if (player.x > 2300) {
    for (const b of ARC.booths) if (near(b.x + 40, b.y)) signText(b.x + 40, b.y + .5, b.game.short, '#ffe9a8');
    if (near(ARC.board.x, ARC.board.y)) signText(ARC.board.x + ARC.board.w / 2, ARC.board.y + 7.5, 'BẢNG KỶ LỤC', '#ffd84a', .9);
    if (near(ARC.sign.x, ARC.sign.y)) signText(ARC.sign.x + ARC.sign.w / 2, ARC.sign.y + 10.5, 'KHU TRÒ CHƠI', '#ffe680', .9);
  }
  for (const n of npcs) {
    if (n.hidden || !near(n.x, n.y)) continue;
    if (n.name && n.role !== 'xvendor' && dist(n.x, n.y, player.x, player.y) < 70) label(n.x, n.y - 30, n.name, n.role === 'priest' ? '#ffcf5a' : '#cfc6e0');
    if (n.bubbleT > 0) bubble(n.x, n.y - (n.name ? 36 : 30), n.bubble);
  }
  for (const [, p] of Net.peers) { if (!near(p.x, p.y) || p.rd) continue; label(p.x, p.y - 30, p.name, '#7fe0ff'); if (p.g) label(p.x, p.y - 37, '🎮 ' + arcShort(p.g), '#ffd84a'); else if (p.bubbleT > 0 && !isMuted(p)) bubble(p.x, p.y - 36, p.bubble); }
  if (!S.started) return;
  // biển tên: khu vực (thấy từ xa) và tên món của các quầy gần
  const tag = (x, y, text, col, bg) => {
    const w = tctx.measureText(text).width + fs * .7, h = fs * 1.05, bx = sx(x) - w / 2, by = sy(y) - h;
    tctx.fillStyle = bg; tctx.fillRect(bx, by, w, h); tctx.strokeStyle = '#0d0b12'; tctx.lineWidth = Math.max(1.5, k * .5); tctx.strokeRect(bx, by, w, h);
    tctx.fillStyle = col; tctx.fillText(text, sx(x), by + h * .8);
  };
  for (const [x, y, text, rr] of PLACE_TAGS) { const d = dist(x, y, player.x, player.y); if (d < (rr || 210) && near(x, y)) tag(x, y, text, '#ffe6a0', 'rgba(40,24,30,.82)'); }
  // chỉ hiện tên quầy gần nhất (các quầy đứng sát nhau, hiện hết sẽ đè lên nhau)
  let kn = null, kd = 90; for (const kq of KIOSKS) { if (!kq.front) continue; const d = dist(kq.fx, kq.fy, player.x, player.y); if (d < kd) { kd = d; kn = kq; } }
  if (kn) tag(kn.vx, kn.front.y - 27, XSHOPS[kn.kind].title + '  ' + (XSHOPS[kn.kind].price ? fmtMoney(XSHOPS[kn.kind].price) : ''), '#ffffff', kd < 36 ? 'rgba(168,38,44,.94)' : 'rgba(40,24,30,.86)');
  // mũi tên nhấp nhô trên vật / người đang có thể tương tác (E)
  if (target && !modal.open && !MG.active) {
    let ax = null, ay = 0;
    if (target.kind === 'prop') { const p = target.p; ax = p.k === 'kioskFront' ? p.x + 24 : (p.ix !== undefined ? p.ix : p.x + p.w / 2); ay = p.k === 'kioskFront' ? p.y + 20 : p.y - 2; if (ay < p.y - 2) ay = p.y - 2; }
    else if (target.kind === 'npc') { ax = target.n.x; ay = target.n.y - (target.n.name ? 40 : 32); }
    if (ax !== null) {
      const bob = Math.sin(S.t * 6) * 1.5, X0 = sx(ax), Y0 = sy(ay - 3 + bob), s = k * 3;
      tctx.fillStyle = '#0d0b12'; tctx.beginPath(); tctx.moveTo(X0 - s - k, Y0 - s - k); tctx.lineTo(X0 + s + k, Y0 - s - k); tctx.lineTo(X0, Y0 + s * .6 + k); tctx.closePath(); tctx.fill();
      tctx.fillStyle = '#ffcf5a'; tctx.beginPath(); tctx.moveTo(X0 - s, Y0 - s); tctx.lineTo(X0 + s, Y0 - s); tctx.lineTo(X0, Y0 + s * .6); tctx.closePath(); tctx.fill();
    }
  }
  if (!player.hidden) label(player.x, player.y - 30, P.name, '#ffe6a0');
  if (player.bubbleT > 0) bubble(player.x, player.y - 36, player.bubble);
  else if (player.emoT > 0) { tctx.font = Math.round(fs * 1.4) + 'px sans-serif'; tctx.fillText(player.emo, sx(player.x), sy(player.y - 36)); tctx.font = fs + 'px VT323, monospace'; }
  if (S.sleep > 0) { tctx.fillStyle = '#9fd2ee'; tctx.fillText('Z z z…', sx(player.x + 10), sy(player.y - 32 - Math.sin(S.t * 3) * 3)); }
  else if (S.massPhase && S.massPhase.homily && inChurch() && S.alert < 35) { tctx.fillStyle = '#ffcf5a'; tctx.fillText('Buồn ngủ quá… nhấn SPACE', VW * k / 2, VH * k * .62); }
}

/* ------------------------------------------------------------------ HUD */
let hudT = 0, miniT = 0;
function updateHUD(dt) {
  hudT -= dt; if (hudT > 0 && !hudDirty) return; hudT = .15; hudDirty = false;
  $('clock').textContent = hhmm(S.minute);
  $('hud').classList.toggle('watch', watchingStage());
  $('day').textContent = '🎄 Lễ hội Giáng Sinh · ngày ' + (S.dayIdx + 1) + ' · ' + DOW_VN[S.date.getDay()];
  const L = S.lit; $('lit').innerHTML = '<span class="sw" style="background:' + L.hex + '"></span>' + esc(L.feastName || L.label);
  $('money').textContent = '🪙 ' + P.money.toLocaleString('vi-VN');
  $('rank').textContent = rankOf(P.faith + P.charity);
  $('phoneSt').textContent = P.phoneSilent ? '🔕' : '🔔';
  $('netst').textContent = Net.mode === 'solo' ? 'Một mình' : (Net.mode === 'online' ? (Net.status === 'online' ? '🟢 Online' : '🟡 Đang kết nối') : '🟣 Nhiều tab') + ' · ' + (Net.peers.size + 1) + ' người';
  $('faithV').textContent = P.faith; $('peaceV').textContent = Math.round(P.peace); $('energyV').textContent = Math.round(P.energy); $('charV').textContent = Math.round(P.charity);
  $('peaceB').style.width = P.peace + '%'; $('energyB').style.width = P.energy + '%';
  const next = rankNext(P.faith + P.charity); $('faithB').style.width = next.pct + '%'; $('faithL').textContent = next.label;
  // sự kiện kế
  const m = S.minute; let nx = '';
  if (S.mass) nx = '✝ ' + S.mass.name + ' đang diễn ra';
  else { const nm = S.plan.masses.find(ma => ma.start > m); if (nm) { const d = nm.start - m; nx = nm.name + ' lúc ' + hhmm(nm.start) + (d < 60 ? ' (còn ' + Math.ceil(d) + ' phút)' : ''); } else nx = 'Hết lễ hôm nay'; }
  if (S.confessionOpen) nx += ' · Đang giải tội';
  if (S.xm.show) nx += ' · 🎭 ' + (S.xm.show.cur.id === 'rest' ? S.xm.show.next.name + ' sau ' + Math.ceil(S.xm.show.left) + 's' : S.xm.show.cur.name);
  $('next').textContent = nx;
  // chương trình sân khấu
  const sh = S.xm.show;
  if (sh) {
    let html = '';
    for (const it of SHOW) if (it.id !== 'rest') { const cur = it === sh.cur; html += '<div class="q' + (cur ? ' now' : '') + '"><span>' + (cur ? '▶' : '·') + '</span><span>' + esc(it.name) + '</span><span class="pg">' + (cur ? Math.ceil(sh.left) + 's' : '') + '</span></div>'; }
    if (sh.cur.id === 'rest') html += '<div class="q"><span>⏳</span><span>Giải lao — tiếp theo: ' + esc(sh.next.name) + '</span><span class="pg">' + Math.ceil(sh.left) + 's</span></div>';
    $('qlist').innerHTML = html; $('qcount').textContent = '';
  }
  // lời nhắc
  const pr = $('prompt');
  if (target && !modal.open && !MG.active) { pr.innerHTML = '<span class="key">E</span>' + esc(target.label); pr.style.display = 'block'; } else pr.style.display = 'none';
  // khung thánh lễ
  const mb = $('mass');
  if (S.massPhase && (inChurch() || areaAt(player.x, player.y).id === 'yard' && player.y < T16(46))) {
    const ph = S.massPhase, poseTxt = { stand: '🧍 Đứng', sit: '🪑 Ngồi', kneel: '🧎 Quỳ' }[ph.pose];
    mb.style.display = 'block';
    $('massH').innerHTML = '<span class="dim">' + esc(S.mass.name) + ' · ' + hhmm(S.mass.start) + '</span> — <b>' + esc(ph.name) + '</b> <span class="pose">' + poseTxt + '</span>';
    $('massC').textContent = caption(ph);
  } else mb.style.display = 'none';
  if (!S.call) $('callout').style.display = 'none'; else if (inChurch()) $('callout').style.display = 'block';
  $('musBtn').textContent = SFX.muted ? '🔇' : P.music === false ? '🔈' : '🔊';
}
function rankNext(xp) { let cur = 0, nxt = null, name = RANKS[0][1]; for (let i = 0; i < RANKS.length; i++) { if (xp >= RANKS[i][0]) { cur = RANKS[i][0]; name = RANKS[i][1]; nxt = RANKS[i + 1]; } } return { pct: nxt ? (xp - cur) / (nxt[0] - cur) * 100 : 100, label: name }; }
function caption(ph) {
  const p = S.phaseP, season = VERSES[S.lit.season] ? S.lit.season : 'ordinary';
  if (ph.intention && S.intentionMsg && p < .6) return S.intentionMsg;
  if (ph.verse) { const vs = VERSES[season]; const v = vs[(S.dayIdx + (ph.gospel ? 1 : 0) + ph.t) % vs.length]; return '«' + v[0] + '» (' + v[1] + ', trích)'; }
  if (ph.homily) { const hs = HOMILY[season]; return 'Cha giảng: «' + hs[Math.floor(p * hs.length * 1.999) % hs.length] + '»'; }
  if (ph.notices) return 'Thông báo: ' + NOTICES[Math.floor(p * NOTICES.length) % NOTICES.length];
  if (ph.text) { const t = ph.text, n = t.length, w = 90, s = Math.floor(clamp(p * 1.1, 0, 1) * Math.max(0, n - w)); return (s > 0 ? '…' : '') + t.slice(s, s + w) + (s + w < n ? '…' : ''); }
  if (ph.communion) return 'Hàng ghế lần lượt lên rước lễ. Đi lên đầu lối giữa gặp linh mục và nhấn E.';
  if (ph.id === 'entrance') return 'Ca nhập lễ mừng Chúa Giáng Sinh. Đoàn đồng tế tiến lên bàn thờ, cộng đoàn đứng hát.';
  if (ph.id === 'entrance') return 'Đoàn đồng tế tiến lên bàn thờ. Cộng đoàn đứng hát.';
  if (ph.id === 'consecration') return 'Linh mục đọc lời truyền phép. Chuông rung — cộng đoàn quỳ thinh lặng thờ lạy.';
  if (ph.id === 'greeting') return PRAYERS.sign;
  if (ph.id === 'offertory') return 'Ông Biện chuyền giỏ dâng tiền. Linh mục chuẩn bị bánh và rượu.';
  if (ph.id === 'gloria') return 'Vinh danh Thiên Chúa trên các tầng trời, và bình an dưới thế cho người thiện tâm…';
  if (ph.id === 'sanctus') return 'Thánh! Thánh! Thánh! Chúa là Thiên Chúa các đạo binh…';
  if (ph.id === 'agnus') return 'Lạy Chiên Thiên Chúa, Đấng xóa tội trần gian, xin thương xót chúng con.';
  if (ph.peace) return 'Hãy chúc bình an cho người bên cạnh: nhấn B khi đứng gần.';
  if (ph.id === 'postcomm') return 'Mọi người thinh lặng cảm tạ Chúa.';
  if (ph.blessing) return 'Xin Thiên Chúa toàn năng là Cha, và Con, và Thánh Thần, ban phúc lành cho anh chị em.';
  if (ph.id === 'recessional') return 'Ca kết lễ. Mọi người ra về bình an.';
  if (ph.id === 'psalm') return 'Ca đoàn hát Thánh Vịnh đáp ca, cộng đoàn hát câu đáp.';
  if (ph.id === 'alleluia') return S.lit.alleluia ? 'Alleluia, alleluia!' : 'Lạy Chúa Kitô, vinh danh Chúa.';
  if (ph.id === 'collect') return 'Chúng ta dâng lời cầu nguyện…';
  return '';
}

/* ------------------------------------------------------------------ bản đồ nhỏ */
let miniBase = null;
function drawMini() {
  const mc = $('miniCv'), g = mc.getContext('2d');
  if (!miniBase) {
    miniBase = document.createElement('canvas'); miniBase.width = MAP_W * 2; miniBase.height = MAP_H * 2; const b = miniBase.getContext('2d');
    const col = { [T.GRASS]: '#3f7032', [T.FLOWER]: '#5a8a3c', [T.PATH]: '#a89e8a', [T.WALL]: '#efe3c8', [T.TWALL]: '#e7c9b8', [T.FLOOR]: '#8a8070', [T.CARPET]: '#9d2428', [T.MARBLE]: '#c8c0b0', [T.STEP]: '#c8c0b0', [T.ASPHALT]: '#45464c', [T.WOOD]: '#8a6040', [T.FENCE]: '#2b2b33', [T.DOOR]: '#5b4030', [T.ROCK]: '#6d6f78', [T.DIRT]: '#7a5c3e', [T.BRICK]: '#8e7c72', [T.DECK]: '#8e6040' };
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) { b.fillStyle = col[map.get(x, y)] || '#000'; b.fillRect(x * 2, y * 2, 2, 2); }
  }
  mc.width = MAP_W * 2; mc.height = MAP_H * 2; g.drawImage(miniBase, 0, 0);
  g.fillStyle = '#ffcf5a'; for (const n of npcs) if (!n.hidden && n.role !== 'parish') g.fillRect(n.x / 8 - 1, n.y / 8 - 1, 2, 2);
  g.fillStyle = '#cfc6e0'; for (const n of npcs) if (!n.hidden && n.role === 'parish') g.fillRect(n.x / 8, n.y / 8, 1, 1);
  g.fillStyle = '#7fe0ff'; for (const [, p] of Net.peers) g.fillRect(p.x / 8 - 1, p.y / 8 - 1, 3, 3);
  g.fillStyle = Math.sin(S.t * 8) > 0 ? '#fff' : '#ff5a5a'; g.fillRect(player.x / 8 - 1, player.y / 8 - 1, 3, 3);
  g.strokeStyle = '#ffffff55'; g.strokeRect(cam.x / 8, cam.y / 8, VW / 8, VH / 8);
}

/* ------------------------------------------------------------------ ngày mới / tổng kết */
function startDay(idx) {
  S.dayIdx = idx; S.plan = dayPlan(idx); S.date = S.plan.date; S.lit = S.plan.lit; player.carry = null;
  if (!P.daily || P.daily.day !== idx) {
    P.daily = newDaily(idx); P.phoneSilent = false; P.energy = Math.min(100, P.energy + 60); P.money += 20;
    if (S.started) toast('☀ Ngày mới: ' + fmtDate(S.date) + ' — mẹ cho 20 đồng vàng đi lễ.');
  }
  for (const n of npcs.slice()) if (n.role === 'parish') removeNPC(n);
  seats.forEach(s => { if (s.taken !== 'me' && s.taken !== 'lector') s.taken = null; }); spawnPlan = []; S._planned = '';
  hudDirty = true;
}
function showSummary() {
  if (P.daily.summary) return; P.daily.summary = true;
  const gained = P.faith + P.charity - P.daily.xp0;
  const html = '<p><b>🎄 Ngày lễ hội thứ ' + (S.dayIdx + 1) + '</b> đã khép lại.</p><ul>' + (qDone('mass') ? '<li>✝ Đã dự trọn Thánh Lễ Giáng Sinh</li>' : '') + '<li>🛍 Mua ' + (P.daily.bought || 0) + ' món ở chợ, tiêu ' + fmtMoney(P.daily.spent || 0) + '</li><li>🎄 Đồ trang trí của bạn trên cây thông: ' + XM().orn + '</li><li>Ân phúc hôm nay: <b>+' + gained + '</b></li></ul><p>Danh hiệu: <b>' + esc(rankOf(P.faith + P.charity)) + '</b></p>';
  const cont = () => { if (Net.mode === 'solo') S.elapsed = elapsedAtDayStart(S.dayIdx + 1); };
  if (MG.active) MG.close(); if (modal.open) modal.close(true);
  modal.show('Tổng kết ngày', html, [{ label: Net.mode === 'solo' ? 'Sang ngày mới ☀' : 'Đóng (ngày mới sẽ tự bắt đầu)', fn: cont }], { onClose: cont });
  save();
}

/* ------------------------------------------------------------------ vòng lặp */
let last = performance.now(), netT = 0, saveT = 0;
let camDt = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; S.t += dt; camDt = dt;
  if (S.started) step(dt);
  render(); requestAnimationFrame(frame);
}
function step(dt) {
  // đồng hồ
  if (Net.mode === 'solo') {
    if (!S.paused) {
      let mult = 1;
      if ((player.bench || (player.seat && !S.mass)) && !player.moving) mult = 6;
      S.timeMult = mult; S.elapsed += dt * 1000 * mult;
    }
  } else if (Net.t0) S.elapsed = Math.max(0, Net.serverNow() - Net.t0);
  // đồng hồ sân khấu: giây thật (online lấy theo đồng hồ chung của phòng)
  if (Net.mode !== 'solo' && Net.t0) S.showSec = (Net.serverNow() - Net.t0) / 1000; else if (!S.paused) S.showSec += dt;
  if (!isFinite(S.elapsed) || S.elapsed < 0) S.elapsed = 0;
  const ta = timeAt(S.elapsed);
  if (ta.idx !== S.dayIdx) startDay(ta.idx);
  S.minute = ta.minute; S.clock = S.dayIdx * 1440 + S.minute;
  if (ta.night) { if (!P.daily.summary) showSummary(); }
  const m = S.minute; S.night = m < 400 ? (400 - m) / 40 * .5 : m > 1050 ? Math.min(.72, (m - 1050) / 100 * .72) : 0;
  if (!S.paused || Net.mode !== 'solo') updateSchedule(dt);
  parkTick(dt);
  updatePlayer(dt);
  updateNPCs(dt); updateSnow(dt); S.adventN = adventShown();
  Net.tick(dt);
  target = (modal.open || MG.active) ? null : findTarget();
  if (MG.tick) MG.tick(dt);
  // chỉ số
  const resting = player.bench || player.seat;
  P.energy = clamp(P.energy + dt * (resting ? 1.2 : player.moving ? -.05 : .1), 0, 100);
  if (S.bellSwing > 0) S.bellSwing -= dt;
  if (S.seatMark && S.seatMark.t > 0) { S.seatMark.t -= dt; if (player.seat) S.seatMark.t = 0; }
  const area = areaAt(player.x, player.y).id;
  SFX.organTick(dt); SFX.ambient(dt, area === 'yard' || area === 'grotto' || area === 'market', S.night > .3);
  const quietMG = !!MG.active || modal.open && S.paused;
  const dStage = dist(player.x, player.y, STAGE_C[0], STAGE_C[1]);
  const singing = !quietMG && ((S.xm.carolOn && xCarolers.some(c => c.st === 'on' && !c.route.length)) || (S.xm.playOn && S.xm.playK >= XPLAY.length - 2));
  SFX.carol(dt, singing && dStage < 420, .015 + .05 * Math.max(0, 1 - dStage / 420));
  const dance = !quietMG && S.xm.danceOn && dStage < 460;
  if (S.musicT > 0) S.musicT -= dt;
  const music = P.music !== false;
  SFX.chip(dt, music && area === 'arcade' && !quietMG, .014);
  SFX.hymn(dt, music && area === 'church' && !S.mass && !singing && !quietMG, .018);
  SFX.musicBox(dt, !quietMG && !singing && ((music && (area === 'market' || area === 'park') && !S.mass) || dance || S.musicT > 0), dance ? .02 + .06 * Math.max(0, 1 - dStage / 460) : S.musicT > 0 ? .05 : .022);
  // mạng
  netT -= dt; if (netT <= 0 && Net.mode !== 'solo') { netT = .1; Net.state(netState()); }
  saveT -= dt; if (saveT <= 0) { saveT = 5; save(); }
  updateHUD(dt);
  miniT -= dt; if (miniT <= 0 && !$('mini').classList.contains('hide')) { miniT = .25; drawMini(); }
}

/* ------------------------------------------------------------------ màn hình bắt đầu (tạo nhân vật) */
function setupStart() {
  const look = P.look || { kind: 'normal', skin: SKINS[0], hair: HAIRS[2], hairStyle: 0, top: TOPS[3], bottom: BOTTOMS[0], bag: true, outfit: 0, glasses: 0 };
  $('nameIn').value = P.name || '';
  let mode = P.mode === 'solo' ? 'solo' : 'online';
  /* --- nhân vật xem trước: chuyển động, xoay hướng, đi thử --- */
  const pv = $('preview'), pg = pv.getContext('2d'); pv.width = 30; pv.height = 40; pg.imageSmoothingEnabled = false;
  const DIRS = ['down', 'left', 'up', 'right']; let pvDir = 0, pvWalk = false;
  const pvTick = now => {
    if (S.started) return;
    const t = now / 1000; let f, pose;
    if (pvWalk) { pose = 'walk'; f = Math.floor(t / .09) % 8; } else { pose = 'stand'; f = (t % 4.3 < .13 ? 1 : 0) | (((t % 2) / .5) | 0) << 1; }
    pg.clearRect(0, 0, 30, 40); pg.fillStyle = 'rgba(10,8,16,.35)'; pg.beginPath(); pg.ellipse(15, 36, 7, 2, 0, 0, 7); pg.fill();
    pg.drawImage(getSprite(look, DIRS[pvDir], f, pose), 6, 36 - SPRITE_H + 1);
    requestAnimationFrame(pvTick);
  };
  requestAnimationFrame(pvTick);
  $('pvL').onclick = () => { pvDir = (pvDir + 1) % 4; }; $('pvR').onclick = () => { pvDir = (pvDir + 3) % 4; };
  $('pvWalk').onclick = () => { pvWalk = !pvWalk; $('pvWalk').classList.toggle('on', pvWalk); };
  $('pvRand').onclick = () => { const r = randomLook(Math.random, look.kind === 'normal' || look.kind === 'kid' || look.kind === 'old' || look.kind === 'aodai' ? look.kind : 'normal'); for (const k in r) look[k] = r[k]; render(); };
  /* --- các nhóm tuỳ chỉnh --- */
  const N = (...a) => a.map((n, i) => [i, n]);
  const SEC = [
    { name: 'Dáng', items: [
      { t: 'opts', label: 'Kiểu người', key: 'kind', list: [['normal', 'Thường phục'], ['aodai', 'Áo dài'], ['old', 'Lớn tuổi'], ['kid', 'Thiếu nhi']] },
      { t: 'sw', label: 'Màu da', key: 'skin', list: SKINS.concat(['#fbe6d6', '#c89470', '#6e4430']) }] },
    { name: 'Tóc', items: [
      { t: 'th', label: 'Kiểu tóc', key: 'hairStyle', crop: 'head', list: N('Bồng rối', 'Dài mái bằng', 'Búi', 'Ngắn rẽ ngôi', 'Dựng đứng', 'Đuôi ngựa', 'Hai bím', 'Xoăn', 'Bob ngang cằm', 'Húi cua') },
      { t: 'sw', label: 'Màu tóc', key: 'hair', list: HAIR_COLORS, custom: 1 }] },
    { name: 'Mặt', items: [
      { t: 'th', label: 'Đôi mắt', key: 'eyes', crop: 'face', list: N('Anime', 'Tròn long lanh', 'Sắc lạnh', 'Hiền', 'Cười híp') },
      { t: 'sw', label: 'Màu mắt', key: 'eyeC', list: EYE_COLORS, custom: 1 },
      { t: 'th', label: 'Miệng', key: 'mouth', crop: 'face', list: N('Mỉm', 'Cười', 'Cười toe', 'Ngạc nhiên', 'Nghiêm') },
      { t: 'th', label: 'Điểm nhấn', key: 'mark', crop: 'face', list: N('Không', 'Má hồng', 'Tàn nhang', 'Nốt ruồi', 'Băng dán') },
      { t: 'th', label: 'Râu', key: 'beard', crop: 'face', list: N('Không', 'Ria mép', 'Quai nón', 'Râu dê'), hide: () => look.kind === 'kid' }] },
    { name: 'Áo', items: [
      { t: 'th', label: 'Kiểu áo', key: 'outfit', crop: 'body', list: N('Hoodie', 'Áo dạ + khăn', 'Áo len Noel', 'Khoác + sọc', 'Áo thun', 'Áo phao', 'Sơ mi + gile', 'Cổ lọ', 'Váy liền', 'Quần yếm', 'Cardigan'), hide: () => look.kind === 'aodai' },
      { t: 'sw', label: 'Màu áo', key: 'top', list: TOP_COLORS, custom: 1 },
      { t: 'sw', label: 'Màu phụ (khăn, hoa văn, cà vạt, nơ, dây buộc tóc)', key: 'acc', list: ACC_COLORS, custom: 1 }] },
    { name: 'Quần & giày', items: [
      { t: 'th', label: 'Quần / váy', key: 'pants', crop: 'legs', list: N('Quần dài', 'Jeans', 'Short + tất', 'Váy ngắn', 'Váy dài'), hide: () => look.kind === 'aodai' || look.outfit === 8 },
      { t: 'sw', label: 'Màu quần / váy', key: 'bottom', list: BOTTOM_COLORS, custom: 1, hide: () => look.kind === 'aodai' },
      { t: 'th', label: 'Giày', key: 'shoe', crop: 'feet', list: N('Thể thao', 'Bốt', 'Giày da', 'Ủng lông') },
      { t: 'sw', label: 'Màu giày', key: 'shoeC', list: SHOE_COLORS, custom: 1 }] },
    { name: 'Phụ kiện', items: [
      { t: 'th', label: 'Mũ', key: 'cap', crop: 'head', list: N('Không', 'Mũ len', 'Bịt tai', 'Lưỡi trai', 'Sừng tuần lộc', 'Mũ nồi', 'Nơ', 'Mũ Noel') },
      { t: 'sw', label: 'Màu mũ', key: 'capC', list: ACC_COLORS, custom: 1 },
      { t: 'th', label: 'Kính', key: 'glasses', crop: 'face', list: N('Không', 'Gọng vuông', 'Gọng tròn', 'Kính râm') },
      { t: 'opts', label: 'Khăn quàng', key: 'scarf', list: [[false, 'Không'], [true, 'Quàng khăn']] },
      { t: 'sw', label: 'Màu khăn', key: 'scarfC', list: ACC_COLORS, custom: 1 },
      { t: 'opts', label: 'Ba lô', key: 'bag', list: [[false, 'Không'], [true, 'Đeo ba lô']] }] },
  ];
  // vùng cắt ảnh nhỏ (toạ độ trong sprite, đã gồm SPRITE_TOP)
  const CROP = { head: [0, 0, 18, 17], face: [2, 7, 14, 10], body: [0, 14, 18, 15], legs: [1, 21, 16, 10], feet: [1, 24, 16, 7] };
  let tab = 0;
  const same = (a, b) => (a === b) || (!a && !b);
  function thumb(item, v) {
    const lk = Object.assign({}, look, { [item.key]: v }); if (item.key === 'cap') lk.hat = false;
    const spr = getSprite(lk, 'down', 0, 'stand'), [x, y0, w, h] = CROP[item.crop], y = y0 + (look.kind === 'kid' && item.crop !== 'legs' && item.crop !== 'feet' ? (item.crop === 'body' ? 4 : 5) : 0);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g2 = c.getContext('2d'); g2.drawImage(spr, x, y, w, h, 0, 0, w, h); return c;
  }
  function render() {
    const tabs = $('ccTabs'); tabs.innerHTML = '';
    SEC.forEach((sec, i) => { const b = document.createElement('button'); b.className = 'tab' + (i === tab ? ' on' : ''); b.textContent = sec.name; b.onclick = () => { tab = i; render(); }; tabs.appendChild(b); });
    const body = $('ccBody'); body.innerHTML = '';
    for (const it of SEC[tab].items) {
      if (it.hide && it.hide()) continue;
      const grp = document.createElement('div'); grp.className = 'grp';
      grp.innerHTML = '<div class="gl">' + it.label + '</div>';
      const box = document.createElement('div');
      if (it.t === 'th') {
        box.className = 'thumbs';
        for (const [v, name] of it.list) {
          const b = document.createElement('button'); b.className = 'th' + (same(look[it.key], v) ? ' on' : ''); b.title = name;
          b.appendChild(thumb(it, v)); const sp = document.createElement('span'); sp.textContent = name; b.appendChild(sp);
          b.onclick = () => { look[it.key] = v; if (it.key === 'cap') look.hat = false; render(); }; box.appendChild(b);
        }
      } else if (it.t === 'opts') {
        box.className = 'opts';
        for (const [v, name] of it.list) { const b = document.createElement('button'); b.className = 'opt' + (same(look[it.key], v) ? ' on' : ''); b.textContent = name; b.onclick = () => { look[it.key] = v; render(); }; box.appendChild(b); }
      } else {
        box.className = 'swl';
        for (const c of it.list) { const b = document.createElement('button'); b.className = 'sw' + (look[it.key] === c ? ' on' : ''); b.style.background = c; b.title = c; b.onclick = () => { look[it.key] = c; render(); }; box.appendChild(b); }
        if (it.custom) {
          const b = document.createElement('span'); b.className = 'sw cust' + (look[it.key] && !it.list.includes(look[it.key]) ? ' on' : ''); b.title = 'Chọn màu khác';
          const inp = document.createElement('input'); inp.type = 'color'; inp.value = /^#[0-9a-f]{6}$/i.test(look[it.key] || '') ? look[it.key] : '#888888';
          inp.oninput = () => { look[it.key] = inp.value; }; inp.onchange = () => { look[it.key] = inp.value; render(); };
          b.appendChild(inp); box.appendChild(b);
        }
      }
      grp.appendChild(box); body.appendChild(grp);
    }
  }
  render();
  const modeBtns = () => { document.querySelectorAll('#modeOpts .opt').forEach(b => b.classList.toggle('on', b.dataset.m === mode)); };
  document.querySelectorAll('#modeOpts .opt').forEach(b => b.onclick = () => { mode = b.dataset.m; modeBtns(); });
  modeBtns();
  if (P.name) $('startBtn').textContent = 'Tiếp tục đi lễ ✝';
  $('resetBtn').style.display = P.name ? 'inline-block' : 'none';
  $('resetBtn').onclick = () => modal.show('Chơi lại từ đầu?', '<p>Xóa toàn bộ tiến trình đã lưu trên trình duyệt này và tạo nhân vật mới.</p>', [{ label: 'Xóa và chơi lại', fn: () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } P = DEF(); $('nameIn').value = ''; setupStart(); } }, { label: 'Thôi' }]);
  $('startBtn').onclick = () => {
    const name = $('nameIn').value.trim().slice(0, 16);
    if (!name) { $('nameIn').focus(); $('nameIn').classList.add('err'); return; }
    P.name = name; P.look = look; P.mode = mode; delete P.room;
    begin();
  };
  $('nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('startBtn').click(); e.stopPropagation(); });
}
function begin() {
  if (S.started) return;
  SFX.ctx(); SFX.setMuted(!!P.muted);
  $('start').classList.add('hidden'); $('hud').classList.remove('hidden');
  if (P.mode === 'solo') { migrateClock(); S.elapsed = P.elapsed || 0; }
  else {
    // mọi người chung một phòng; không có máy chủ thì tự chuyển sang nhiều tab (đồng hồ tính từ lúc mở)
    Net.connect('online', { name: P.name, look: P.look }, Date.now() - elapsedAtDayStart(0) - 30000);
  }
  if (Net.mode === 'solo' || P.mode === 'solo') Net.connect('solo');
  const ta = timeAt(Net.mode === 'solo' ? S.elapsed : (Net.t0 ? Net.serverNow() - Net.t0 : 0));
  startDay(ta.idx); S.started = true; fitText(); save();
  toast('Chào ' + P.name + '! Hôm nay là ' + fmtDate(S.date) + '.');
  toast('✝ ' + (S.lit.feastName || S.lit.label) + ' — áo lễ màu ' + S.lit.colorName + '.');
  if (!localStorage.getItem('church.help')) { localStorage.setItem('church.help', '1'); setTimeout(showHelp, 600); }
}
function toggleMute() {
  if (SFX.muted) { SFX.setMuted(false); P.music = true; toast('🔊 Bật âm thanh và nhạc nền'); }
  else if (P.music !== false) { P.music = false; toast('🔈 Tắt nhạc nền, vẫn giữ tiếng động'); }
  else { SFX.setMuted(true); toast('🔇 Tắt hết âm thanh'); }
  P.muted = SFX.muted; hudDirty = true; save();
}
$('musBtn').onclick = () => toggleMute();
/* bảng phím cho điện thoại: theo đúng các nút trên màn hình */
const HELP_TOUCH = '<p>🕹 Kéo <b>cần điều khiển</b> bên trái để đi · nút <span class="key">Chạy</span> bật/tắt chạy</p>' +
  '<p><span class="key">E</span> tương tác: nói chuyện, mua hàng, vào ghế, chơi trò, gặp người chơi khác</p>' +
  '<p><span class="key">Ngồi</span> <span class="key">Quỳ</span> <span class="key">Thưa</span> trong Thánh Lễ · <span class="key">🙏</span> chúc bình an · <span class="key">❄</span> ném tuyết</p>' +
  '<p><span class="key">📱</span> tắt chuông điện thoại · <span class="key">Túi</span> đồ đạc, sổ sưu tập · <span class="key">Chat</span> trò chuyện</p>' +
  '<p><span class="key">🎭</span> mở/thu bảng sân khấu · <span class="key">?</span> trợ giúp · nút 🔊 trên cùng bật/tắt nhạc</p>' +
  '<p class="dim">Trong mini-game: chạm hoặc kéo ngón tay trên khung trò chơi. Xoay ngang điện thoại để thấy rộng hơn.</p>';
function showHelp() {
  modal.show('Cách chơi', '<div class="help"><p><b>Christmas Day</b> là lễ hội Giáng Sinh ở Giáo Xứ Bình An. Không có nhiệm vụ bắt buộc: cứ dạo chơi tự do, gặp gỡ mọi người, dự Thánh Lễ và vui hội.</p>' +
    '<p>🎄 <b>Chợ Giáng Sinh</b> (phía đông): 120 gian ăn uống và quà, sân khấu, ngựa gỗ, đu quay, sân băng, ông già Noel. Mua bằng <b>đồng vàng</b> 🪙.</p>' +
    '<p>🎮 <b>Khu trò chơi</b> (mép đông chợ): 10 trò chơi miễn phí, chơi càng giỏi càng được nhiều đồng vàng để tiêu ở chợ. Có bảng xếp hạng cả giáo xứ và lịch Mùa Vọng mở mỗi ngày một ô.</p>' +
    '<p>🎢 <b>Công Viên Giáng Sinh</b> (đi tiếp qua cổng phía đông khu trò chơi): 11 trò cưỡi như tàu lượn, tháp rơi, thuyền lắc, xe điện đụng, lâu đài băng… Mua vé từng trò hoặc vé trọn ngày. Có linh vật để chụp ảnh, đoàn diễu hành và pháo hoa buổi tối.</p>' +
    '<p>⛪ <b>Thánh Lễ</b> lúc 7:00 và 17:30: làm theo khung hướng dẫn phía trên (Đứng / Ngồi / Quỳ, thưa lời đáp).</p>' +
    (document.body.classList.contains('touch') ? HELP_TOUCH :     '<p><span class="key">←↑↓→</span>/<span class="key">WASD</span> đi · <span class="key">Shift</span> chạy · <span class="key">E</span> tương tác / vào–ra ghế</p>' +
    '<p><span class="key">F</span> đứng/ngồi · <span class="key">K</span> quỳ · <span class="key">R</span> thưa lời đáp · <span class="key">B</span> chúc bình an</p>' +
    '<p><span class="key">P</span> tắt chuông điện thoại · <span class="key">Y</span> lần chuỗi · <span class="key">I</span> túi đồ · <span class="key">T</span> trò chuyện · <span class="key">1-4</span> biểu cảm</p>' +
    '<p><span class="key">G</span> ném tuyết (ngoài trời) · <span class="key">E</span> cạnh người chơi khác: chào, tặng quà, ẩn tin nhắn</p>' +
    '<p><span class="key">Q</span> ẩn bảng sân khấu · <span class="key">N</span> bản đồ · <span class="key">M</span> âm thanh / nhạc nền · <span class="key">H</span> trợ giúp</p>') +
    '<p class="dim">Mỗi sáng có thêm 20 đồng vàng. Ngồi ghế đá hoặc ngồi trong nhà thờ khi chưa có lễ để thời gian trôi nhanh hơn (chỉ khi chơi một mình).</p></div>', [{ label: 'Bắt đầu thôi!' }]);
}

/* ------------------------------------------------------------------ cảm ứng */
const touch = { x: 0, y: 0, run: false };
function setupTouch() {
  if (!('ontouchstart' in window) && !navigator.maxTouchPoints) return;
  document.body.classList.add('touch');
  if (innerWidth > innerHeight) $('quests').classList.add('hide');   // màn ngang: thu gọn bảng sân khấu, bấm 🎭 để mở
  const pad = $('pad'), knob = $('knob'); let id = null, cx = 0, cy = 0;
  pad.addEventListener('touchstart', e => { const t = e.changedTouches[0]; id = t.identifier; const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(t); e.preventDefault(); SFX.ctx(); }, { passive: false });
  pad.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === id) move(t); e.preventDefault(); }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; touch.x = touch.y = 0; knob.style.transform = ''; } };
  pad.addEventListener('touchend', end); pad.addEventListener('touchcancel', end);
  function move(t) { const dx = t.clientX - cx, dy = t.clientY - cy, r = 40, d = Math.min(r, Math.hypot(dx, dy)), a = Math.atan2(dy, dx); touch.x = Math.cos(a) * d / r; touch.y = Math.sin(a) * d / r; knob.style.transform = 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px)'; }
  document.querySelectorAll('#tbtns [data-k]').forEach(b => {
    b.addEventListener('touchstart', e => {
      e.preventDefault(); const k = b.dataset.k; SFX.ctx();
      if (k === 'run') { touch.run = !touch.run; b.classList.toggle('on', touch.run); return; }
      if (modal.open) { if (k === 'e') modal.choose(0); return; }
      if (MG.active) { MG.key({ key: MG.active === 'rhythm' && b.dataset.lane ? b.dataset.lane : ' ' }); return; }
      dispatchEvent(new KeyboardEvent('keydown', { key: k })); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', { key: k })), 60);
    }, { passive: false });
  });
  $('ov').addEventListener('touchstart', e => { if (MG.active === 'craft' && MG.dirKey) { const r = $('ovCv').getBoundingClientRect(), t = e.changedTouches[0], dx = (t.clientX - r.left) / r.width - .5, dy = (t.clientY - r.top) / r.height - .5; MG.dirKey(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : (dy < 0 ? 1 : 3)); e.preventDefault(); return; } if (MG.active === 'rosary' || MG.active === 'toss') { MG.key({ key: ' ' }); e.preventDefault(); } else if (MG.active === 'rhythm') { const r = $('ovCv').getBoundingClientRect(); const t = e.changedTouches[0]; const x = (t.clientX - r.left) / r.width; const lanes = MG._lanes || 4; MG.key({ key: lanes === 1 ? ' ' : ['d', 'f', 'j', 'k'][Math.min(3, Math.floor(x * 4))] }); e.preventDefault(); } }, { passive: false });
}

/* ------------------------------------------------------------------ khởi động */
buildWorld(); buildSeats(); renderMapCanvas(); spawnVendors();
const lectorSeatObj = seats.find(s => s.row === 20 && s.tx === 33); if (lectorSeatObj) lectorSeatObj.taken = 'lector';   // ghế dành cho người đọc sách
S.plan = dayPlan(0); S.lit = S.plan.lit; S.date = S.plan.date;
setupStart(); setupTouch(); fitText();
addEventListener('beforeunload', () => { save(); Net.leave(); });
/* =====================================================================
   CHƠI CÙNG NHAU, SƯU TẬP, LỊCH MÙA VỌNG, MÃ KHÔI PHỤC, NHẠC, NPC NÉ NHAU
   ===================================================================== */
const arcShort = g => { const d = ARCADE.find(a => a.id === g); return d ? d.name : 'trò chơi'; };
function netState() {
  const st = { x: Math.round(player.x), y: Math.round(player.y), dir: player.dir, pose: player.pose, mv: player.moving ? (player.run ? 2 : 1) : 0, area: areaAt(player.x, player.y).id };
  const tool = player.carry || holdTool(); if (tool && player.pose === 'stand' && !player.ride) st.h = tool;
  if (player.ride) { const r = player.ride; if (r.park) { if (r.st !== 'queue') st.rd = r.park + r.slot; } else st.rd = (r.wheel ? 'w' : 'c') + r.slot; }
  if (MG.active === 'arcade' && MG.gameId) st.g = MG.gameId;
  return st;
}
/* người chơi khác đang cưỡi ngựa gỗ / ngồi đu quay: đặt vào đúng chỗ để vẽ cùng NPC */
function syncPeerRides() {
  const xm = S.xm;
  for (let i = 0; i < 6; i++) if (xm.riders[i] && xm.riders[i].peer) xm.riders[i] = null;
  for (let i = 0; i < 8; i++) if (xm.wheel[i] && xm.wheel[i].peer) xm.wheel[i] = null;
  for (const id in S.park.r) S.park.r[id].forEach((v, i, a) => { if (v && v.peer) a[i] = null; });
  for (const [, p] of Net.peers) {
    if (!p.rd || !p.look) continue;
    const m = /^([a-z]+)(\d+)$/.exec(p.rd);
    if (m && RIDE[m[1]]) { const a = S.park.r[m[1]], i = +m[2]; if (i < a.length && !(a[i] && a[i].me)) a[i] = { look: p.look, peer: true }; continue; }
    const arr = p.rd[0] === 'w' ? xm.wheel : xm.riders, i = +p.rd[1];
    if (i < arr.length && !(arr[i] && arr[i].me)) arr[i] = { look: p.look, peer: true };
  }
}
/* ---- gặp người chơi khác: chào, tặng quà, ẩn tin nhắn ---- */
function isMuted(p) { return !!p && (P.mutedNames || []).includes(p.name); }
function peerDialog(p) {
  const it = P.items, muted = isMuted(p), sent = P.daily.giftCoins || 0;
  const gifts = Object.keys(XITEMS).filter(id => (it[id] || 0) > 0 && XITEMS[id].price > 0).slice(0, 8);
  modal.show('👤 ' + p.name, '<p>Người chơi trong giáo xứ' + (p.g ? ', đang chơi <b>' + esc(arcShort(p.g)) + '</b>' : '') + '.</p><p class="dim">Bạn có ' + fmtMoney(P.money) + '. Mỗi ngày tặng tối đa 100 đồng vàng.</p>', [
    { label: '👋 Chào ' + p.name, fn: () => { emote('👋'); setBubble('Chào ' + p.name + '!', 2.5); } },
    ...gifts.map(id => ({ label: '🎁 Tặng ' + XITEMS[id].icon + ' ' + XITEMS[id].name, sub: 'bạn có ' + it[id], fn: () => sendGift(p, id, 0) })),
    { label: '🪙 Tặng 10 đồng vàng', disabled: P.money < 10 || sent + 10 > 100, sub: 'hôm nay đã tặng ' + sent + '/100', fn: () => sendGift(p, null, 10) },
    { label: muted ? '🔈 Hiện lại tin nhắn của ' + p.name : '🔇 Ẩn tin nhắn của ' + p.name, fn: () => { const L = P.mutedNames = P.mutedNames || []; if (muted) L.splice(L.indexOf(p.name), 1); else L.push(p.name); toast(muted ? 'Đã hiện lại tin nhắn của ' + p.name + '.' : 'Đã ẩn tin nhắn của ' + p.name + '. Gặp lại bạn ấy để hiện lại.'); save(); } },
    { label: 'Đóng' }]);
}
function sendGift(p, item, coins) {
  if (!Net.peers.has(p.id)) { toast(p.name + ' đã rời đi.', 'warn'); return; }
  if (item) { if (!(P.items[item] > 0)) return; P.items[item]--; if (player.hold === item && !(P.items[item] > 0)) player.hold = null; }
  if (coins) { if (P.money < coins) return; P.money -= coins; P.daily.giftCoins = (P.daily.giftCoins || 0) + coins; }
  Net.send({ t: 'gift', to: p.id, item: item || undefined, coins });
  P.charity += 2; SFX.coin(); setBubble('🎁 Tặng ' + p.name + '!', 2.5);
  toast('🎁 Bạn đã tặng ' + p.name + ' ' + (item ? XITEMS[item].name.toLowerCase() : fmtMoney(coins)) + '.', 'good'); save(); hudDirty = true;
}
Net.on('gift', ({ p, item, coins }) => {
  const okItem = item && XITEMS[item], c = Math.min(10, coins | 0);
  if (!okItem && !c) return;
  if (okItem) P.items[item] = (P.items[item] || 0) + 1;
  if (c) P.money += c;
  SFX.chime(); toast('🎁 ' + (p ? p.name : 'Một người chơi') + ' tặng bạn ' + (okItem ? XITEMS[item].icon + ' ' + XITEMS[item].name.toLowerCase() : fmtMoney(c)) + '!', 'good'); save(); hudDirty = true;
});
/* ---- ném tuyết (G): trúng người chơi khác thì họ thấy vết tuyết, trúng NPC thì NPC kêu lên ---- */
const snowballs = [], puffs = []; let snowCD = 0, splatT = 0, splats = [];
function throwSnow() {
  if (player.seat || player.ride || player.bench || modal.open) return;
  const a = areaAt(player.x, player.y).id; if (a === 'church' || a === 'sacristy') { toast('Không ném tuyết trong nhà thờ nhé.', 'warn'); return; }
  if (snowCD > 0) return; snowCD = .6;
  const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[player.dir] || [0, 1];
  snowballs.push({ x: player.x + D[0] * 6, y: player.y - 12 + D[1] * 4, dx: D[0], dy: D[1], t: 0, mine: true });
  Net.send({ t: 'snow', x: Math.round(player.x), y: Math.round(player.y), dx: D[0], dy: D[1] });
  SFX.tone(380, .06, { type: 'triangle', vol: .04 });
}
Net.on('snow', m => snowballs.push({ x: m.x + m.dx * 6, y: m.y - 12 + m.dy * 4, dx: m.dx, dy: m.dy, t: 0, mine: false }));
Net.on('snowhit', p => {
  splatT = 1.6; splats = Array.from({ length: 6 }, () => [Math.random() * VW, Math.random() * VH, 7 + Math.random() * 12]);
  SFX.tone(220, .12, { type: 'triangle', vol: .05 }); toast('❄ ' + (p ? p.name : 'Ai đó') + ' ném tuyết trúng bạn! Nhấn G để ném lại.');
});
function updateSnow(dt) {
  if (snowCD > 0) snowCD -= dt; if (splatT > 0) splatT -= dt;
  for (let i = snowballs.length - 1; i >= 0; i--) {
    const b = snowballs[i]; b.t += dt; b.x += b.dx * 210 * dt; b.y += b.dy * 210 * dt;
    let done = b.t > .55 || solidAt(b.x, b.y + 12);
    if (!done && b.mine) {
      for (const [id, p] of Net.peers) if (!p.rd && Math.abs(p.x - b.x) < 8 && b.y > p.y - 26 && b.y < p.y + 2) { Net.send({ t: 'snowhit', to: id }); toast('❄ Trúng ' + p.name + '!', 'good'); done = true; break; }
      if (!done) for (const n of npcs) if (!n.hidden && n.role !== 'priest' && n.state !== 'seated' && Math.abs(n.x - b.x) < 7 && b.y > n.y - 24 && b.y < n.y + 2) { say(n, pick(['Ối!', 'Hihi, lạnh quá!', 'Ném lại nè!', '❄❄', 'Trúng rồi!']), 2); done = true; break; }
    }
    if (done) { puffs.push({ x: b.x, y: b.y, t: .35 }); snowballs.splice(i, 1); }
  }
  for (let i = puffs.length - 1; i >= 0; i--) { puffs[i].t -= dt; if (puffs[i].t <= 0) puffs.splice(i, 1); }
}
function drawSnowball(b) {
  ctx.fillStyle = 'rgba(30,30,60,.25)'; ctx.fillRect(Math.round(b.x) - 2, Math.round(b.y) + 12, 4, 1);
  disc(ctx, '#c8d4e4', Math.round(b.x), Math.round(b.y), 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, 2, 1);
}
function drawSplats() {
  for (const q of puffs) { ctx.fillStyle = 'rgba(244,248,252,' + q.t * 2.5 + ')'; for (let k = 0; k < 5; k++) ctx.fillRect(Math.round(q.x + Math.cos(k * 1.3) * (1 - q.t) * 12), Math.round(q.y + Math.sin(k * 1.3) * (1 - q.t) * 8), 2, 2); }
  if (splatT <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, splatT);
  for (const [x, y, r] of splats) { disc(ctx, '#dfe8f0', x, y, r); disc(ctx, '#ffffff', x - 1, y - 1, r - 2); for (let k = 0; k < 6; k++) disc(ctx, '#f4f8fc', x + Math.cos(k) * r * 1.2, y + Math.sin(k) * r * 1.2, 2); }
  ctx.restore();
}
/* ---- ảnh nhóm bên cây thông: cắt cảnh quanh cây, phóng to, thêm khung và chú thích ---- */
function groupPhoto() {
  const T = MKT.tree, cx = T.x + T.w / 2, cy = T.y + T.h - 30;
  SFX.tone(1200, .05, { type: 'square', vol: .04 }); SFX.tone(800, .08, { type: 'square', vol: .03, at: .05 });
  requestAnimationFrame(() => {
    const W = 200, H = 128, K = 3, pad = 14;
    const sx = clamp(Math.round(cx - cam.x - W / 2), 0, CVW - W), sy = clamp(Math.round(cy - cam.y - H / 2), 0, CVH - H);
    const c = document.createElement('canvas'); c.width = W * K + pad * 2; c.height = H * K + pad * 2 + 64;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(cv, sx, sy, W, H, pad, pad, W * K, H * K);
    g.strokeStyle = '#1a1420'; g.lineWidth = 2; g.strokeRect(pad, pad, W * K, H * K);
    const names = [P.name].concat([...Net.peers.values()].filter(p => dist(p.x, p.y, cx, cy + 30) < 170).map(p => p.name));
    g.fillStyle = '#9d2428'; g.font = '30px VT323, monospace'; g.textAlign = 'center';
    g.fillText('Christmas Day · Giáo Xứ Bình An · ' + S.date.toLocaleDateString('vi-VN'), c.width / 2, H * K + pad + 34);
    g.fillStyle = '#3a3450'; g.font = '22px VT323, monospace'; g.fillText(names.slice(0, 8).join(' · ') + (names.length > 8 ? ' …' : ''), c.width / 2, H * K + pad + 58);
    const url = c.toDataURL('image/png'); flashT = .5;
    P.photos = (P.photos || 0) + 1; P.peace = Math.min(100, P.peace + 2); save();
    modal.show('📸 Ảnh nhóm bên cây thông', '<img src="' + url + '" style="width:100%;image-rendering:pixelated;border:2px solid #4a4360"><p><a href="' + url + '" download="christmas-day.png" style="color:var(--accent)">⬇ Tải ảnh về máy</a></p>', [{ label: 'Đóng' }]);
  });
}
/* ---- sổ sưu tập: các món đã thử ở chợ; mốc thưởng ---- */
const COLLECT = [...new Set(STALLS.map(r => r[0]))].filter(id => XITEMS[id] && XITEMS[id].price > 0);
const COLLECT_MS = [[10, 10], [25, 15], [50, 20], [80, 30], [COLLECT.length, 60]];
const triedCount = () => Object.keys(P.tried || {}).filter(id => COLLECT.includes(id)).length;
function markTried(id) {
  if (!COLLECT.includes(id)) return; P.tried = P.tried || {}; if (P.tried[id]) return;
  P.tried[id] = 1; const n = triedCount();
  const ms = COLLECT_MS.find(([k]) => k === n);
  if (ms) { P.money += ms[1]; SFX.chime(); toast('📒 Sổ sưu tập: đã thử ' + n + ' món! Thưởng ' + fmtMoney(ms[1]) + '.', 'good'); }
  else toast('📒 Món mới trong sổ sưu tập (' + n + '/' + COLLECT.length + ')');
}
const _iconURL = {};
const iconURL = id => _iconURL[id] || (_iconURL[id] = itemIcon(id).toDataURL());
function collectionDialog() {
  const T = P.tried || {}, n = triedCount();
  const next = COLLECT_MS.find(([k]) => k > n);
  modal.show('📒 Sổ sưu tập (' + n + '/' + COLLECT.length + ')', '<p>Mỗi món mua ở chợ lần đầu được đánh dấu. ' + (next ? 'Đủ ' + next[0] + ' món được thưởng ' + fmtMoney(next[1]) + '.' : 'Bạn đã thử hết mọi món — tuyệt vời!') + '</p><div class="coll">' +
    COLLECT.map(id => '<img src="' + iconURL(id) + '" title="' + esc(XITEMS[id].name + (T[id] ? '' : ' (chưa thử)')) + '"' + (T[id] ? '' : ' class="no"') + '>').join('') + '</div>', [{ label: 'Đóng' }]);
}
/* ---- lịch Mùa Vọng: mỗi ngày lễ hội mở một ô, 24 ô rồi quay lại từ đầu ---- */
const ADVENT = [{ coins: 5 }, { item: 'cane' }, { coins: 8 }, { item: 'cocoa' }, { item: 'gingerman' }, { coins: 10 }, { item: 'orn' }, { item: 'cotton' }, { coins: 12 }, { item: 'star' }, { item: 'chocofruit' }, { coins: 15 },
  { item: 'jbell' }, { item: 'macaron' }, { coins: 15 }, { item: 'globe' }, { item: 'strawstar' }, { coins: 20 }, { item: 'musicbox' }, { item: 'lebkuchen' }, { coins: 20 }, { item: 'teddy' }, { item: 'snowmanplush' }, { coins: 50, item: 'angel' }];
function adventShown() { const A = P.advent; if (!A || !A.n) return 0; return A.n % 24 === 0 ? 24 : A.n % 24; }
function adventDialog() {
  const A = P.advent = P.advent || { n: 0, day: -1 };
  const done = A.day === S.dayIdx, cur = A.n % 24;
  const cell = i => { const open = i < (done ? (cur === 0 ? 24 : cur) : cur), r = ADVENT[i]; return '<div class="adv' + (open ? ' open' : '') + (i === cur && !done ? ' now' : '') + '">' + (open ? (r.item && XITEMS[r.item] ? XITEMS[r.item].icon : '🪙') : (i + 1)) + '</div>'; };
  const grid = '<div class="advgrid">' + ADVENT.map((_, i) => cell(i)).join('') + '</div>';
  if (done) { modal.show('🗓 Lịch Mùa Vọng', '<p>Hôm nay bạn đã mở ô số ' + (cur === 0 ? 24 : cur) + '. Quay lại vào ngày lễ hội mai nhé!</p>' + grid, [{ label: 'Đóng' }]); return; }
  modal.show('🗓 Lịch Mùa Vọng', '<p>Mỗi ngày lễ hội được mở một ô. Hôm nay là ô số <b>' + (cur + 1) + '</b>.</p>' + grid, [{ label: '🎁 Mở ô số ' + (cur + 1), fn: () => {
    const r = ADVENT[cur]; A.n++; A.day = S.dayIdx; const got = [];
    if (r.item && XITEMS[r.item]) { P.items[r.item] = (P.items[r.item] || 0) + 1; got.push(XITEMS[r.item].icon + ' ' + XITEMS[r.item].name.toLowerCase()); }
    const c = r.coins || (r.item && !XITEMS[r.item] ? 10 : 0); if (c) { P.money += c; got.push(fmtMoney(c)); }
    SFX.chime(); toast('🗓 Ô số ' + (cur + 1) + ': ' + got.join(' và ') + '!', 'good'); save(); hudDirty = true;
  } }, { label: 'Để sau' }]);
}
/* ---- mã khôi phục: chép toàn bộ tiến trình sang máy khác ---- */
function saveCode() { save(); return 'CD1.' + btoa(unescape(encodeURIComponent(JSON.stringify(P)))); }
function loadCode(code) {
  try { const o = JSON.parse(decodeURIComponent(escape(atob(String(code).trim().replace(/^CD1\./, ''))))); if (!o || typeof o !== 'object' || !o.name) return false; localStorage.setItem(SAVE_KEY, JSON.stringify(o)); return true; }
  catch (e) { return false; }
}
function recoveryDialog() {
  const code = P.name ? saveCode() : '';
  modal.show('🔑 Mã khôi phục', (code ? '<p>Chép mã này cất đi. Ở máy khác, dán vào ô bên dưới để lấy lại nhân vật, đồ đạc, đồng vàng và kỷ lục.</p><textarea id="rcOut" readonly rows="3" class="rc">' + code + '</textarea><p><button class="btn" id="rcCopy">📋 Chép mã</button></p>' : '') +
    '<p>Dán mã khôi phục:</p><textarea id="rcIn" rows="3" class="rc" placeholder="CD1.…"></textarea><p><button class="btn" id="rcLoad">↺ Khôi phục từ mã</button></p><p class="dim">Khôi phục sẽ thay nhân vật đang lưu trên máy này.</p>', [{ label: 'Đóng' }]);
  document.querySelectorAll('#mBody textarea').forEach(t => t.addEventListener('keydown', e => e.stopPropagation()));
  if ($('rcCopy')) $('rcCopy').onclick = () => { const t = $('rcOut'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => toast('Đã chép mã khôi phục.', 'good'), () => { document.execCommand('copy'); toast('Đã chọn mã, nhấn Ctrl+C để chép.'); }); };
  $('rcLoad').onclick = () => { if (loadCode($('rcIn').value)) { toast('Khôi phục thành công, đang tải lại…', 'good'); setTimeout(() => location.reload(), 600); } else toast('Mã không hợp lệ.', 'warn'); };
}
/* ---- NPC đi bộ né nhau và né người chơi (lưới 32px dựng mỗi khung) ---- */
const AVOID_ROLES = new Set(['mascot', 'parkgoer', 'shopper', 'visitor', 'pilgrim', 'playkid', 'kid', 'balloonman']);
const npcGrid = new Map();
function buildNpcGrid() {
  npcGrid.clear();
  const put = o => { const k = (o.x >> 5) + ',' + (o.y >> 5); let L = npcGrid.get(k); if (!L) npcGrid.set(k, L = []); L.push(o); };
  for (const n of npcs) if (!n.hidden && n.state !== 'seated') put(n);
  if (S.started && (!player.ride || player.ride.st === 'queue')) put(player);
}
function avoidVec(n, fx, fy) {
  let ax = 0, ay = 0; const cx = n.x >> 5, cy = n.y >> 5;
  for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gy = cy - 1; gy <= cy + 1; gy++) {
    const L = npcGrid.get(gx + ',' + gy); if (!L) continue;
    for (const o of L) {
      if (o === n) continue;
      const dx = n.x - o.x, dy = n.y - o.y, d2 = dx * dx + dy * dy; if (d2 > 196 || d2 < .01) continue;
      const d = Math.sqrt(d2), k = (14 - d) / 14;
      ax += dx / d * k; ay += dy / d * k;
      // người ngay phía trước: bước chếch sang phải để vượt qua thay vì đẩy nhau
      if (-(dx * fx + dy * fy) / d > .6) { ax += -fy * k * .8; ay += fx * k * .8; }
    }
  }
  const m = Math.hypot(ax, ay); return m > 1 ? [ax / m, ay / m] : [ax, ay];
}

/* =====================================================================
   CÔNG VIÊN GIÁNG SINH: đi trò chơi, khách, linh vật, diễu hành, pháo hoa
   (bố cục và hình vẽ ở park.js; đồng hồ trò chơi = S.showSec, chung cho cả phòng online)
   ===================================================================== */
const parkgoers = [], mascots = [];
const PK_LINES = ['Đi tàu lượn chưa? Hú hồn luôn!', 'Tối nay có pháo hoa trên lâu đài đó.', 'Xếp hàng tháp rơi hơi lâu nhưng đáng lắm.', 'Bỏng ngô ở đây thơm ghê.', 'Con muốn đi tách trà xoay nữa!',
  'Đoàn diễu hành sắp đi qua đây.', 'Chụp hình với tuần lộc đi!', 'Vé trọn ngày đi bao nhiêu trò cũng được.', 'Thuyền lắc làm mình hét khản cổ.', 'Lâu đài băng bên trong đẹp lắm.'];
const pkNow = () => S.showSec;
const pkArea = () => player.x > T16(185);
function parkPOIs() {
  const L = [];
  for (const r of RIDES) { const p = PK.rides[r.id]; L.push({ p: [p.ix + rnd(-16, 16), p.iy + rnd(-2, 8)], d: 'up', k: 'ride', ride: r.id }); }
  for (const c of PK.carts) L.push({ p: [c.ix + rnd(-6, 6), c.iy + 2], d: 'up', k: 'cart', item: c.item });
  L.push({ p: [3872 + rnd(-60, 60), 320 + rnd(-10, 30)], d: 'up', k: 'castle' }, { p: [3872 + rnd(-40, 40), 330], d: 'up', k: 'castle' }, { p: [4080 + rnd(-30, 30), 700], d: 'up', k: 'tree' });
  return L;
}
function spawnParkgoer(pre) {
  const r = Math.random, kid = r() < .3, look = randomLook(r, kid ? 'kid' : r() < .1 ? 'old' : undefined);
  if (r() < .3) look.hat = true;
  const start = r() < .55 ? NODES.k_gate : NODES.k_sg;
  const n = mkNPC({ role: 'parkgoer', x: start[0] + rnd(-6, 6), y: start[1], speed: rnd(26, 38), talk: PK_LINES, look });
  if (kid && r() < .45) n.tool = 'balloon:' + pick(BALLOON_C);
  const steps = [];
  if (pre) { const a = pick(parkPOIs()); n.x = a.p[0]; n.y = a.p[1]; n.dir = a.d; steps.push({ wait: rnd(1, 8) }); }
  for (let i = 0, k = 3 + (r() * 4 | 0); i < k; i++) {
    const a = pick(parkPOIs());
    steps.push({ to: a.p }, { wait: a.k === 'ride' ? rnd(6, 16) : rnd(3, 10), dir: a.d, say: r() < .2 ? pick(PK_LINES) : null, fn: q => { if (a.k === 'cart' && r() < .5) q.tool = a.item === 'cocoa' ? 'cocoa' : q.tool; } });
  }
  steps.push({ to: start }, { fn: q => { parkgoers.splice(parkgoers.indexOf(q), 1); removeNPC(q); } });
  runScript(n, steps); parkgoers.push(n);
}
/* linh vật đi dạo giữa các điểm, dừng lại vẫy tay */
const MASCOT_INFO = { reindeer: ['Tuần Lộc Mũi Đỏ', 'Tuần lộc nháy mắt và cọ mũi đỏ vào tay bạn.'], snowman: ['Người Tuyết Bông', 'Người tuyết ôm bạn một cái thật mềm, mát lạnh.'], ginger: ['Bé Bánh Gừng', 'Bánh gừng nhảy một điệu nhỏ rồi đập tay với bạn.'] };
function mascotLoop(n) {
  const a = pick(parkPOIs());
  runScript(n, [{ to: a.p }, { wait: rnd(8, 18), dir: 'down', say: Math.random() < .5 ? pick(['Chào bạn! 👋', 'Chụp hình nha!', 'Giáng Sinh vui vẻ!', 'Ôm cái nào!']) : null }, { fn: q => mascotLoop(q) }]);
}
function spawnMascots() {
  for (const kind of ['reindeer', 'snowman', 'ginger']) {
    const a = pick(parkPOIs()), n = mkNPC({ role: 'mascot', mascot: kind, name: MASCOT_INFO[kind][0], x: a.p[0], y: a.p[1], speed: 22, talk: ['Giáng Sinh vui vẻ!'], look: randomLook(Math.random) });
    mascots.push(n); mascotLoop(n);
  }
}
function mascotDialog(n) {
  const [nm, hug] = MASCOT_INFO[n.mascot];
  modal.show('🎄 ' + nm, '<p>' + esc(hug) + '</p>', [
    { label: '📸 Chụp ảnh cùng ' + nm, fn: () => mascotPhoto(n) },
    { label: '🤗 Ôm / đập tay', fn: () => { emote('❤'); setBubble('Yeah!', 2); if (!P.daily.hugs) { P.daily.hugs = 1; P.peace = Math.min(100, P.peace + 3); toast('Bình an +3'); } } },
    { label: 'Đóng' }]);
}
function mascotPhoto(n) {
  const cx = (player.x + n.x) / 2, cy = (player.y + n.y) / 2 - 16;
  SFX.tone(1200, .05, { type: 'square', vol: .04 }); n.waitT = Math.max(n.waitT, 3); n.dir = 'down'; player.dir = 'down';
  requestAnimationFrame(() => {
    const W = 120, H = 90, K = 4, pad = 14;
    const sx = clamp(Math.round(cx - cam.x - W / 2), 0, CVW - W), sy = clamp(Math.round(cy - cam.y - H / 2), 0, CVH - H);
    const c = document.createElement('canvas'); c.width = W * K + pad * 2; c.height = H * K + pad * 2 + 46;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(cv, sx, sy, W, H, pad, pad, W * K, H * K);
    g.strokeStyle = '#1a1420'; g.lineWidth = 2; g.strokeRect(pad, pad, W * K, H * K);
    g.fillStyle = '#9d2428'; g.font = '22px VT323, monospace'; g.textAlign = 'center';
    g.fillText(P.name + ' & ' + MASCOT_INFO[n.mascot][0] + ' · Công Viên Giáng Sinh', c.width / 2, H * K + pad + 32);
    const url = c.toDataURL('image/png'); flashT = .5; P.photos = (P.photos || 0) + 1; save();
    modal.show('📸 Ảnh cùng ' + MASCOT_INFO[n.mascot][0], '<img src="' + url + '" style="width:100%;image-rendering:pixelated;border:2px solid #4a4360"><p><a href="' + url + '" download="cong-vien.png" style="color:var(--accent)">⬇ Tải ảnh về máy</a></p>', [{ label: 'Đóng' }]);
  });
}

/* ---- đi trò chơi ---- */
const hasPass = () => P.daily.pass === S.dayIdx + 1;
function rideStatus(id) { const c = rideClock(id, pkNow()); return c.run ? 'đang chạy, còn ' + Math.ceil(c.left) + ' giây' : 'đang mời khách lên (' + Math.ceil(c.wait) + ' giây)'; }
function rideDialog(id) {
  const r = RIDE[id], pass = hasPass(), done = (P.rides || {})[id] || 0;
  if (player.ride) return;
  modal.show(r.icon + ' ' + r.name, '<p>' + esc(r.desc) + '</p><p class="dim">Giá vé: ' + fmtMoney(r.price) + (pass ? ' · bạn có vé trọn ngày' : '') + ' · Trò chơi ' + rideStatus(id) + '.' + (done ? ' Bạn đã đi ' + done + ' lần.' : '') + '</p>', [
    pass ? { label: '🎟 Lên ' + r.short.toLowerCase() + ' (vé trọn ngày)', fn: () => boardRide(id, 0) }
      : { label: '🎟 Mua vé ' + fmtMoney(r.price), disabled: P.money < r.price, sub: 'bạn có ' + fmtMoney(P.money), fn: () => boardRide(id, r.price) },
    ...(pass ? [] : [{ label: '🎫 Mua vé trọn ngày ' + fmtMoney(PARK_PASS), sub: 'đi mọi trò trong hôm nay', disabled: P.money < PARK_PASS, fn: () => { buyPass(); boardRide(id, 0); } }]),
    { label: 'Để sau' }]);
}
function buyPass() { P.money -= PARK_PASS; P.daily.spent = (P.daily.spent || 0) + PARK_PASS; P.daily.pass = S.dayIdx + 1; SFX.coin && SFX.coin(); toast('🎫 Đã mua vé trọn ngày: đi mọi trò không giới hạn trong hôm nay!'); save(); }
function boardRide(id, price) {
  const arr = S.park.r[id]; let slot = arr.findIndex(v => !v);
  if (slot < 0) slot = arr.findIndex(v => v && !v.me && !v.peer);   // nhường chỗ của khách
  if (slot < 0) { toast('Trò này đã kín chỗ, đợi chuyến sau nhé.', 'warn'); return; }
  if (price) { P.money -= price; P.daily.spent = (P.daily.spent || 0) + price; }
  const c = rideClock(id, pkNow());
  player.bench = null; player.seat = null;
  player.ride = { park: id, slot, st: c.run ? 'queue' : 'seat', paid: price };
  if (c.run) { player.x = PK.rides[id].ix; player.y = PK.rides[id].iy; player.dir = 'up'; toast('⏳ Xếp hàng chờ chuyến sau (khoảng ' + Math.ceil(c.left) + ' giây). E: rời hàng.'); }
  else { arr[slot] = { look: P.look, me: true }; toast(RIDE[id].icon + ' Đã lên ' + RIDE[id].name + '. Chuyến bắt đầu sau ' + Math.ceil(c.wait) + ' giây.' + (id === 'bumper' ? ' Dùng phím đi để lái xe!' : '')); }
  save();
}
function parkLeave(early) {
  const rd = player.ride; if (!rd || !rd.park) return;
  const arr = S.park.r[rd.park], p = PK.rides[rd.park];
  if (arr[rd.slot] && arr[rd.slot].me) arr[rd.slot] = null;
  player.ride = null; player.hidden = false; player.x = p.ix; player.y = p.iy; player.dir = 'down'; player.pose = 'stand';
  if (early) { if (rd.paid) { P.money += rd.paid; toast('Đã rời hàng, hoàn lại ' + fmtMoney(rd.paid) + '.'); } else toast('Đã rời hàng.'); return; }
  const r = RIDE[rd.park]; P.rides = P.rides || {}; P.rides[r.id] = (P.rides[r.id] || 0) + 1;
  P.peace = Math.min(100, P.peace + r.peace); P.energy = Math.max(0, P.energy - 2);
  const tried = RIDES.filter(q => P.rides[q.id]).length;
  toast(r.icon + ' ' + r.done + ' (Bình an +' + r.peace + ')');
  if (P.rides[r.id] === 1 && tried === RIDES.length && !P.allRides) { P.allRides = 1; P.money += 50; setTimeout(() => toast('🏆 Bạn đã đi đủ ' + RIDES.length + ' trò của công viên! Thưởng 50 đồng vàng.', 'good'), 1600); }
  else if (P.rides[r.id] === 1) setTimeout(() => toast('🎢 Đã thử ' + tried + '/' + RIDES.length + ' trò công viên.'), 1600);
  save();
}
/* khách NPC ngồi kín dần mỗi lượt mới */
function refillRide(id) {
  const arr = S.park.r[id], busy = { coaster: .8, drop: .7, ship: .75, swing: .6, bumper: .7, cups: .6, octo: .65, train: .55, ice: .7, tube: .7, bounce: .9 }[id] || .6;
  for (let i = 0; i < arr.length; i++) if (!(arr[i] && (arr[i].me || arr[i].peer))) arr[i] = Math.random() < busy ? { look: randomLook(Math.random, (id === 'bounce' || Math.random() < .25) ? 'kid' : undefined) } : null;
}
function parkInput() {
  let dx = 0, dy = 0;
  if (keys['arrowleft'] || keys['a'] || touch.x < -.3) dx -= 1;
  if (keys['arrowright'] || keys['d'] || touch.x > .3) dx += 1;
  if (keys['arrowup'] || keys['w'] || touch.y < -.3) dy -= 1;
  if (keys['arrowdown'] || keys['s'] || touch.y > .3) dy += 1;
  const l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l];
}
let parkInit = false, pkWas = {}, fwT = 0, paradeOn = false;
function parkTick(dt) {
  const t = pkNow();
  if (!parkInit) { parkInit = true; for (const r of RIDES) refillRide(r.id); for (let i = 0; i < 34; i++) spawnParkgoer(true); spawnMascots(); }
  // giữ 28–40 khách trong công viên
  if (parkgoers.length < 28 || (parkgoers.length < 40 && Math.random() < dt * .25)) spawnParkgoer(false);
  for (const r of RIDES) {
    const c = rideClock(r.id, t), was = pkWas[r.id];
    if (was !== undefined && was && !c.run) {   // vừa hết lượt: khách xuống, khách mới lên
      if (player.ride && player.ride.park === r.id && player.ride.st === 'run') parkLeave(false);
      refillRide(r.id);
    }
    pkWas[r.id] = c.run;
  }
  const rd = player.ride;
  if (rd && rd.park) {
    const c = rideClock(rd.park, t), arr = S.park.r[rd.park];
    if (rd.st === 'queue' && !c.run) {
      if (arr[rd.slot] && (arr[rd.slot].me || arr[rd.slot].peer)) { const s = arr.findIndex(v => !v || (!v.me && !v.peer)); if (s >= 0) rd.slot = s; }
      arr[rd.slot] = { look: P.look, me: true }; rd.st = 'seat'; toast('🎟 Tới lượt bạn! Chuyến bắt đầu sau ' + Math.ceil(c.wait) + ' giây.');
    }
    if (rd.st === 'seat' && c.run) { rd.st = 'run'; if (rd.park === 'ice') toast('🏰 Xe trôi vào lâu đài băng…'); }
    if (rd.st !== 'queue') {
      if (!(arr[rd.slot] && arr[rd.slot].me)) arr[rd.slot] = { look: P.look, me: true };
      const q = RIDE_GEO[rd.park](PK.rides[rd.park], rd.slot, t, S);
      player.x = q.x; player.y = q.y; player.dir = q.dir; player.hidden = !!q.hide;
      if (rd.park === 'drop' && rd.st === 'run' && c.u > 12.4 && c.u < 12.6 && !rd.yelled) { rd.yelled = 1; setBubble('Áaaaa!', 1.6); }
      if (rd.park === 'coaster' && rd.st === 'run' && q.y < PK.rides.coaster.y + 200 && !rd.yelled) { rd.yelled = 1; setBubble('Wiii!', 1.6); }
    }
  }
  // xe điện đụng mô phỏng khi người chơi ở gần
  const bp = PK.rides.bumper;
  if (Math.abs(player.x - bp.x - 240) < 520 && Math.abs(player.y - bp.y - 140) < 360) {
    const B = S.park.bump || bumperState(S, bp), n0 = B.bonk || 0;
    bumperStep(S, bp, dt, t, rd && rd.park === 'bumper' && rd.st === 'run' ? parkInput() : null);
    if ((B.bonk || 0) > n0 && B.bonkAt && rd && rd.park === 'bumper' && (B.bonkAt[2] === rd.slot || B.bonkAt[3] === rd.slot)) SFX.tone(140, .12, { type: 'square', vol: .05 });
  }
  paradeTick(t);
  fireworkTick(dt);
}

/* ---- đoàn diễu hành: mỗi 6 phút, đi quanh khu giữa công viên ---- */
const PARADE_EVERY = 360, PARADE_SPEED = 24;
const PARADE_PATH = [[2990, 392], [4280, 392], [4280, 712], [3384, 712], [3384, 392], [3700, 392]];
const PARADE_LEN = PARADE_PATH.reduce((s, p, i) => i ? s + dist(p[0], p[1], PARADE_PATH[i - 1][0], PARADE_PATH[i - 1][1]) : 0, 0);
const PARADE_UNITS = [['band', 0], ['band', 14], ['reindeer', 34], ['float:sleigh', 70], ['snowman', 108], ['band', 128], ['band', 142], ['float:gift', 176], ['ginger', 214], ['float:globe', 252], ['band', 288], ['band', 302]];
const PARADE_DUR = (PARADE_LEN + 320) / PARADE_SPEED;
function paradeAt(s) {
  if (s < 0) return null;
  for (let i = 1; i < PARADE_PATH.length; i++) {
    const a = PARADE_PATH[i - 1], b = PARADE_PATH[i], L = dist(a[0], a[1], b[0], b[1]);
    if (s <= L) { const f = s / L; return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, dir: Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? (b[0] > a[0] ? 'right' : 'left') : (b[1] > a[1] ? 'down' : 'up') }; }
    s -= L;
  }
  return null;
}
const paradeClock = t => { const c = ((t - 90) % PARADE_EVERY + PARADE_EVERY) % PARADE_EVERY; return c < PARADE_DUR ? c : -1; };
const BAND_LOOKS = [0, 1, 2, 3].map(i => Object.assign(randomLook(mulberry(700 + i)), { outfit: 1, top: '#c8262c', bottom: '#f7f3ea', cap: 7, capC: '#c8262c' }));
function paradeTick(t) {
  const c = paradeClock(t), on = c >= 0;
  if (on && !paradeOn && pkArea()) toast('🎉 Đoàn diễu hành Giáng Sinh bắt đầu ở cổng công viên!');
  paradeOn = on;
}
function paradeDraw(list, vis) {
  const c = paradeClock(pkNow()); if (c < 0) return;
  const head = c * PARADE_SPEED;
  PARADE_UNITS.forEach(([k, off], i) => {
    const q = paradeAt(head - off); if (!q || !vis({ x: q.x - 30, y: q.y - 50, w: 60, h: 60 })) return;
    const bob = Math.abs(Math.sin(S.t * 6 + i)) * 1.5;
    if (k === 'band') list.push({ y: q.y, f: () => { drawChar(ctx, BAND_LOOKS[i % 4], q.x, q.y - bob, q.dir, 'stand', (S.t * 9 | 0) % 8, 1, null); } });
    else if (k.startsWith('float:')) list.push({ y: q.y + 6, f: () => drawFloat(k.slice(6), q.x, q.y) });
    else list.push({ y: q.y, f: () => drawMascot(ctx, { mascot: k, x: q.x, y: q.y, moving: true }, S.t) });
  });
}
function drawFloat(kind, x, y) {
  const spr = cachedSprite('pkFloat' + kind, 56, 46, g => {
    const P2 = pp(g);
    P2('#2f6aa8', 2, 30, 52, 10); P2('#4a8ad8', 2, 30, 52, 2); for (let k = 4; k < 54; k += 8) P2('#ffd84a', k, 36, 4, 2);
    P2('#1a1420', 8, 40, 8, 6); P2('#1a1420', 40, 40, 8, 6);
    if (kind === 'sleigh') { P2('#c8262c', 8, 14, 40, 16); P2('#e84a4a', 8, 14, 40, 3); P2('#ffd84a', 6, 28, 44, 2); P2('#8a5a32', 30, 4, 14, 10); P2('#ffd84a', 32, 6, 4, 4); P2('#3f9a4a', 12, 6, 12, 8); P2('#c8262c', 16, 2, 4, 6); }
    else if (kind === 'gift') { P2('#3f9a4a', 10, 6, 36, 24); P2('#5ab86a', 10, 6, 36, 3); P2('#ffd84a', 26, 6, 4, 24); P2('#ffd84a', 10, 16, 36, 4); P2('#ffd84a', 20, 0, 6, 6); P2('#ffd84a', 30, 0, 6, 6); }
    else { for (let yy = 0; yy < 28; yy++) { const hw = Math.round(Math.sqrt(196 - (yy - 14) * (yy - 14))); P2(yy < 6 ? '#e8f4ff' : '#bfe0f4', 28 - hw, 2 + yy, hw * 2, 1); } P2('#f7f8fc', 18, 20, 20, 8); P2('#3b7a3a', 24, 10, 8, 10); P2('#8a5a32', 14, 28, 28, 4); }
  });
  g_float(spr, x, y);
}
function g_float(spr, x, y) { ctx.drawImage(spr, Math.round(x - spr.width / 2), Math.round(y - spr.height + 6)); }

/* ---- pháo hoa trên lâu đài khi trời tối ---- */
const FW_COLS = ['#ff5a5a', '#ffd84a', '#5be08a', '#5c8fd6', '#c78bff', '#ff9ac0', '#ffffff'];
function fireworkTick(dt) {
  const L = S.park.fw;
  if (S.night > .3 && player.x > T16(186)) {   // trời tối trong công viên: pháo hoa nở trên nửa trên khung nhìn
    fwT -= dt;
    if (fwT <= 0) { fwT = .45 + Math.random() * 1; const x = player.x + rnd(-170, 170); L.push({ st: 'up', x, y: player.y + 100, vy: -170 - Math.random() * 60, ty: player.y - 50 - Math.random() * 55, c: pick(FW_COLS) }); }
  }
  for (const f of L) {
    if (f.st === 'up') { f.y += f.vy * dt; if (f.y <= f.ty) { f.st = 'boom'; f.age = 0; f.life = 1.4 + Math.random() * .6; f.r = 0; const n = 26 + (Math.random() * 14 | 0); f.sp = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; }); if (Math.abs(player.x - f.x) < 500) SFX.tone(90 + Math.random() * 40, .25, { type: 'triangle', vol: .03 }); } }
    else { f.age += dt; f.r = 44 * (1 - Math.pow(1 - Math.min(1, f.age / .8), 3)); }
  }
  S.park.fw = L.filter(f => f.st === 'up' || f.age < f.life);
}
/* ánh sáng ban đêm cho công viên */
function parkLights(hole) {
  if (player.x < T16(170)) return;
  for (const r of RIDES) { const p = PK.rides[r.id]; hole(p.x + p.w / 2, p.y + p.h * .6, Math.min(140, p.w * .4), .5); }
  hole(PK.castle.x + 160, PK.castle.y + 170, 150, .6);
  for (const c of PK.carts) hole(c.x + 18, c.y + 20, 30, .5);
  for (const f of S.park.fw) if (f.st === 'boom') hole(f.x, f.y, 60, Math.max(0, .6 - f.age / f.life * .6));
}
/* chữ trên biển trò chơi (vẽ ở canvas chữ cho sắc nét) */
function parkSigns(signText, near) {
  if (near(PK.sign.x + 60, PK.sign.y)) signText(PK.sign.x + 60, PK.sign.y + 21, 'CÔNG VIÊN GIÁNG SINH', '#ffe680', .9);
  for (const r of RIDES) { const p = PK.rides[r.id]; if (p.sign && near(p.sign[0], p.sign[1])) signText(p.sign[0], p.sign[1], r.short, '#ffe9a8', .85); }
  if (near(3872, 220)) signText(3872, 191, 'LÂU ĐÀI GIÁNG SINH', '#ffe680', .8);
}
/* cảnh bên trong lâu đài băng (vẽ phủ khung nhìn khi xe đã vào trong) */
const ICE_SCENES = [['Hang pha lê', '#0e2a4a', '#3a7ab8'], ['Rừng thông tuyết dưới cực quang', '#0c2238', '#2a5a5a'], ['Xưởng đồ chơi của các chú lùn', '#2a160c', '#6e3a1e'], ['Bầu trời sao Giáng Sinh', '#05060f', '#1a1a3a']];
function parkOverlay() {
  const rd = player.ride; if (!rd || rd.park !== 'ice' || !player.hidden) return;
  const c = rideClock('ice', pkNow()), u = c.u - 2.5, dur = RIDE.ice.run - 5, k = Math.min(3, Math.floor(u / dur * 4)), sc = ICE_SCENES[Math.max(0, k)], lu = (u / dur * 4) % 1;
  if (rd.scene !== k) { rd.scene = k; toast('🏰 ' + sc[0]); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const W = CVW, H = CVH, gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sc[1]); gr.addColorStop(1, sc[2]); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  const sh = u * 26;
  if (k === 0) { for (let i = 0; i < 26; i++) { const x = ((i * 53 - sh * (1 + (i % 3) * .5)) % (W + 60) + W + 60) % (W + 60) - 30, h = 30 + (i * 37 % 70), top = i % 2; ctx.fillStyle = ['#9fd2ee', '#c8ecff', '#6ab0e0'][i % 3]; for (let y = 0; y < h; y++) { const w = Math.max(1, (h - y) / h * 10); ctx.fillRect(Math.round(x - w / 2), top ? y : H - y, Math.ceil(w), 1); } } }
  if (k === 1) { for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(' + (60 + i * 20) + ',230,' + (160 + i * 15) + ',.34)'; for (let x = 0; x < W; x += 2) ctx.fillRect(x, 30 + i * 8 + Math.sin(x * .03 + S.t + i) * 10, 2, 10); } for (let i = 0; i < 18; i++) { const x = ((i * 41 - sh * 1.4) % (W + 40) + W + 40) % (W + 40) - 20; ctx.fillStyle = '#123018'; for (let y = 0; y < 50; y++) ctx.fillRect(Math.round(x - y / 3), H - 60 + y, Math.ceil(y / 1.5), 1); ctx.fillStyle = '#f4f8fc'; ctx.fillRect(Math.round(x - 2), H - 60, 4, 2); } ctx.fillStyle = '#f4f8fc'; ctx.fillRect(0, H - 12, W, 12); }
  if (k === 2) { ctx.fillStyle = '#4a2a14'; ctx.fillRect(0, H - 50, W, 50); for (let i = 0; i < 9; i++) { const x = ((i * 70 - sh * 1.2) % (W + 70) + W + 70) % (W + 70) - 35; ctx.fillStyle = '#8a5a32'; ctx.fillRect(x - 24, H - 70, 48, 8); ctx.fillStyle = ['#c8262c', '#3f9a4a', '#5c8fd6', '#ffd84a'][i % 4]; ctx.fillRect(x - 8, H - 84 + Math.abs(Math.sin(S.t * 4 + i)) * -6, 14, 14); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 2, H - 84 + Math.abs(Math.sin(S.t * 4 + i)) * -6, 2, 14); ctx.fillStyle = '#3f9a4a'; ctx.fillRect(x + 14, H - 66, 6, 10); ctx.fillStyle = '#c8262c'; ctx.fillRect(x + 14, H - 70, 6, 4); } }
  if (k === 3) { for (let i = 0; i < 90; i++) { const x = (i * 97) % W, y = (i * 61) % (H - 40); ctx.fillStyle = Math.sin(S.t * 3 + i) > .3 ? '#fff3b0' : '#7a7aa8'; ctx.fillRect(x, y, 1, 1); } ctx.fillStyle = '#ffd84a'; const sx = W / 2, sy = 40; for (let r = 0; r < 4; r++) { ctx.fillRect(sx - r, sy - 10 + r * 2, r * 2 + 1, 1); ctx.fillRect(sx - 10 + r * 2, sy - r, 1, r * 2 + 1); } ctx.fillRect(sx - 2, sy - 2, 5, 5); }
  // chiếc xe của mình ở dưới khung
  const vx = W / 2, vy = H - 14 + Math.sin(S.t * 3) * 1;
  const spr = getSprite(P.look, 'up', 0, 'sit'); ctx.drawImage(spr, Math.round(vx - spr.width / 2), Math.round(vy - spr.height + 4));
  ctx.fillStyle = '#1a1420'; ctx.fillRect(vx - 13, vy - 4, 26, 10); ctx.fillStyle = '#5c8fd6'; ctx.fillRect(vx - 12, vy - 3, 24, 8); ctx.fillStyle = '#bfe8ff'; ctx.fillRect(vx - 12, vy - 3, 24, 1);
  const fade = Math.min(1, u / .6, (dur - u) / .6, Math.min(lu, 1 - lu) * 12 + .0); if (fade < 1) { ctx.fillStyle = 'rgba(0,0,0,' + (1 - Math.max(0, fade)) + ')'; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
/* hộp thoại: bản đồ công viên, lâu đài, xe đồ ăn */
function parkMapDialog() {
  const rows = RIDES.map(r => '<tr><td>' + r.icon + ' ' + esc(r.name) + ((P.rides || {})[r.id] ? ' ✓' : '') + '</td><td>' + r.price + '</td><td class="dim">' + rideStatus(r.id) + '</td></tr>').join('');
  const pc = paradeClock(pkNow()), next = pc >= 0 ? 'đang diễn ra' : 'sau khoảng ' + Math.ceil((PARADE_EVERY - ((pkNow() - 90) % PARADE_EVERY + PARADE_EVERY) % PARADE_EVERY) / 60) + ' phút';
  modal.show('🗺 Công Viên Giáng Sinh', '<table class="lb"><tr><th>Trò chơi</th><th>Giá</th><th>Trạng thái</th></tr>' + rows + '</table><p class="dim">Đoàn diễu hành: ' + next + '. Pháo hoa trên lâu đài mỗi tối. Đã thử ' + RIDES.filter(r => (P.rides || {})[r.id]).length + '/' + RIDES.length + ' trò.</p>', [
    hasPass() ? { label: '🎫 Bạn đã có vé trọn ngày', disabled: true } : { label: '🎫 Mua vé trọn ngày ' + fmtMoney(PARK_PASS), disabled: P.money < PARK_PASS, sub: 'bạn có ' + fmtMoney(P.money), fn: buyPass },
    { label: 'Đóng' }]);
}
function castleDialog() {
  modal.show('🏰 Lâu đài Giáng Sinh', '<p>Biểu tượng của công viên, phủ tuyết và đèn sao. ' + (S.night > .3 ? 'Pháo hoa đang nở rộ trên các ngọn tháp!' : 'Khi trời tối, pháo hoa sẽ bắn lên từ phía sau lâu đài.') + '</p>', [
    { label: '🙏 Ngắm lâu đài một lúc', fn: () => { emote('✨'); if (!P.daily.castle) { P.daily.castle = 1; P.peace = Math.min(100, P.peace + 2); toast('Bình an +2'); } } },
    { label: 'Đóng' }]);
}
function cartDialog(p) {
  const it = XITEMS[p.item];
  modal.show(it.icon + ' Xe ' + it.name.toLowerCase(), '<p>Món ngon nóng hổi cho chuyến đi chơi.</p>', [
    { label: 'Mua ' + it.icon + ' ' + it.name + ' — ' + fmtMoney(it.price), disabled: P.money < it.price, sub: 'bạn có ' + fmtMoney(P.money), fn: () => { buy(p.item, it.price); toast('Đã mua ' + it.icon + ' ' + it.name + '. Mở túi (I) để dùng.'); save(); } },
    { label: 'Đóng' }]);
}

window.__church = { S, get P() { return P; }, player, npcs, Net, timeAt, dayPlan, MG, ACTS, XM, useItem, talkTo, arcade: arcadeAPI };   // tiện gỡ lỗi
requestAnimationFrame(frame);
})();
