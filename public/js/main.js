'use strict';
/* =====================================================================
   ĐI LỄ — game chính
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
const cv = $('cv'), ctx = cv.getContext('2d'); cv.width = VW; cv.height = VH; ctx.imageSmoothingEnabled = false;
const tx = $('tx'), tctx = tx.getContext('2d');
const lightCv = document.createElement('canvas'); lightCv.width = VW; lightCv.height = VH; const lctx = lightCv.getContext('2d');
let TK = 2;   // hệ số phóng của canvas chữ
function fitText() {
  const r = $('stage').getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  tx.width = Math.round(r.width * dpr); tx.height = Math.round(r.height * dpr); TK = tx.width / VW;
}
window.addEventListener('resize', fitText);

/* ------------------------------------------------------------------ hồ sơ người chơi */
const SAVE_KEY = 'church.profile.v1';
function todayISO() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function parseISO(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
const DEF = () => ({ name: '', look: null, money: 100000, faith: 0, charity: 0, peace: 60, energy: 100,
  items: { candle: 0, bread: 1, water: 1, book: 0 }, phoneSilent: false, startDate: todayISO(), elapsed: 0,
  masses: 0, intention: null, penance: false, lastAte: -9999, mode: 'solo', room: 'GIAOXU', muted: false, daily: null, best: {} });
let P = loadProfile();
function loadProfile() { try { const o = JSON.parse(localStorage.getItem(SAVE_KEY)); if (o && o.name) return Object.assign(DEF(), o); } catch (e) { } return DEF(); }
function save() { if (!P.name) return; if (Net.mode === 'solo') P.elapsed = S.elapsed; try { localStorage.setItem(SAVE_KEY, JSON.stringify(P)); } catch (e) { } }

/* ------------------------------------------------------------------ nhiệm vụ trong ngày */
const QUESTS = [
  { id: 'early', name: 'Đến nhà thờ trước giờ lễ', xp: 10 },
  { id: 'holywater', name: 'Làm dấu nước thánh', xp: 5 },
  { id: 'silent', name: 'Tắt chuông điện thoại (P)', xp: 5 },
  { id: 'mass', name: 'Tham dự trọn Thánh Lễ', xp: 40 },
  { id: 'respond', name: 'Thưa lời đáp (R)', xp: 10, n: 5 },
  { id: 'offering', name: 'Dâng tiền trong lễ', xp: 10 },
  { id: 'peace', name: 'Chúc bình an (B)', xp: 10, n: 3 },
  { id: 'candle', name: 'Thắp nến khấn', xp: 5 },
  { id: 'rosary', name: 'Lần một chục Mân Côi (Y)', xp: 15 },
  { id: 'stations', name: 'Đi Đàng Thánh Giá', xp: 25, n: 14 },
  { id: 'confess', name: 'Xưng tội', xp: 25 },
  { id: 'class', name: 'Học giáo lý (9:00)', xp: 15 },
  { id: 'choir', name: 'Tập hát ca đoàn (15:00)', xp: 15 },
  { id: 'angelus', name: 'Kéo chuông Truyền Tin', xp: 10 },
  { id: 'charity', name: 'Làm việc bác ái', xp: 10 },
  { id: 'intention', name: 'Xin lễ ở văn phòng', xp: 5 },
];
function newDaily(idx) { return { day: idx, q: {}, stationNext: 1, peaceGreeted: [], prayed: {}, angelusDone: {}, leaves: 0, masses: {}, xp0: P.faith + P.charity, summary: false }; }
function qProg(id) { return (P.daily.q[id] || 0); }
function qDone(id) { const q = QUESTS.find(x => x.id === id); return qProg(id) >= (q.n || 1); }
function qAdd(id, n = 1) {
  const q = QUESTS.find(x => x.id === id); if (!q || qDone(id)) return;
  P.daily.q[id] = Math.min(q.n || 1, qProg(id) + n);
  if (qDone(id)) { P.faith += q.xp; toast('✔ ' + q.name + '  +' + q.xp + ' ✝', 'good'); SFX.blip(true); }
  hudDirty = true;
}
function rankOf(xp) { let r = RANKS[0][1]; for (const [v, n] of RANKS) if (xp >= v) r = n; return r; }

/* ------------------------------------------------------------------ thời gian & lịch */
const DAY_START = 360, DAY_END = 1200, NIGHT_MS = 14000, MASS_MS = 3000, PRE_MS = 900, NORMAL_MS = 500;
const MASS_TIMES = [420, 1050];
const planCache = new Map();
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
  const date = addDays(baseDate(), idx), lit = liturgy(date);
  const masses = MASS_TIMES.map((st, i) => { const b = buildPhases(lit); return { start: st, end: st + b.dur, phases: b.phases, dur: b.dur, name: i ? 'Thánh Lễ chiều' : 'Thánh Lễ sáng', i }; });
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
};
const EDGES = [['sacIn', 'sacDoorIn'], ['sacDoorIn', 'sacDoorOut'], ['sacDoorOut', 'chair'], ['chair', 'altarBackR'], ['altarBackR', 'altarBack'],
  ['altarBackR', 'altarSideR'], ['altarSideR', 'altarFront'], ['altarFront', 'ambo'], ['altarFront', 'communion'], ['communion', 'aisleTop'],
  ['aisleTop', 'narthex'], ['narthex', 'door'], ['door', 'plaza'], ['plaza', 'plazaE'], ['plazaE', 'sacOutDoor'], ['sacOutDoor', 'sacOutIn'], ['sacOutIn', 'sacIn'],
  ['narthex', 'confess'], ['aisleTop', 'lectorSeat'], ['altarBack', 'serverL'], ['altarBackR', 'serverR'], ['sacDoorOut', 'serverR'],
  ['plazaE', 'officePath'], ['officePath', 'officeDoor'], ['officeDoor', 'officeIn'], ['officeIn', 'office'], ['ambo', 'serverL'],
  ['plaza', 'ringE'], ['ringE', 'southE'], ['southE', 'gateIn'], ['gateIn', 'gateOut'], ['southE', 'hallDoor'], ['hallDoor', 'hallIn'],
  ['plaza', 'westPath'], ['westPath', 'grottoPath'], ['grottoPath', 'grottoN']];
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
function pathTo(fx, fy, x, y) {
  if (clearLine(fx, fy, x, y)) return [[x, y]];
  const a = nearestNode(fx, fy), b = nearestNode(x, y);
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
  else if (k === 'm') toggleMute();
  else if (k === 'n') $('mini').classList.toggle('hide');
  else if (k === 'q') $('quests').classList.toggle('hide');
  else if (k === 'h') showHelp();
  else if (k === ' ') { if (S.massPhase && S.massPhase.homily) { S.alert = Math.min(100, S.alert + 14); } }
  else if (k >= '1' && k <= '4') emote(['🙏', '✝', '😊', '👋'][+k - 1]);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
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
  let dx = 0, dy = 0;
  if (keys['arrowleft'] || keys['a'] || touch.x < -.3) dx -= 1;
  if (keys['arrowright'] || keys['d'] || touch.x > .3) dx += 1;
  if (keys['arrowup'] || keys['w'] || touch.y < -.3) dy -= 1;
  if (keys['arrowdown'] || keys['s'] || touch.y > .3) dy += 1;
  if (S.sleep > 0) { dx = dy = 0; }
  if ((dx || dy) && player.seat) { if (!player._seatHint) { toast('Nhấn E để ra khỏi hàng ghế.'); player._seatHint = 1; } dx = dy = 0; }
  if ((dx || dy) && player.bench) { player.bench = null; player.pose = 'stand'; }
  player.moving = !!(dx || dy);
  if (player.moving) {
    if (player.pose === 'kneel' || player.pose === 'sit') player.pose = 'stand';
    const wantRun = (keys['shift'] || touch.run) && P.energy > 5;
    player.run = wantRun;
    let sp = wantRun ? 92 : 54; if (dx && dy) sp *= .7071;
    if (wantRun) { P.energy = Math.max(0, P.energy - dt * 4); if (inChurch() && !player._runWarn) { player._runWarn = 8; toast('Không nên chạy trong nhà thờ 🙏', 'warn'); P.peace = Math.max(0, P.peace - 3); } }
    const nx = player.x + dx * sp * dt, ny = player.y + dy * sp * dt;
    if (boxFree(nx, player.y)) player.x = nx; if (boxFree(player.x, ny)) player.y = ny;
    player.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    player.animT += dt * (wantRun ? 1.6 : 1); if (player.animT > .14) { player.animT = 0; player.frame = (player.frame + 1) % 4; }
    player.stepT -= dt; if (player.stepT <= 0) { player.stepT = wantRun ? .2 : .32; SFX.step(); }
  } else player.frame = 0;
  if (player._runWarn > 0) player._runWarn -= dt;
  if (player.emoT > 0) player.emoT -= dt; if (player.bubbleT > 0) player.bubbleT -= dt;
  player.x = clamp(player.x, 8, WORLD_W - 8); player.y = clamp(player.y, 8, WORLD_H - 4);
}

/* ------------------------------------------------------------------ tương tác */
let target = null;
function findTarget() {
  const px = player.x, py = player.y; let best = null, bd = 1e9;
  const consider = (o, d, r) => { if (d < r && d < bd) { bd = d; best = o; } };
  for (const p of props) if (p.act) { const ix = p.ix !== undefined ? p.ix : p.x + p.w / 2, iy = p.iy !== undefined ? p.iy : p.y + p.h + 4; consider({ kind: 'prop', p, label: p.label }, dist(px, py, ix, iy), p.ir || 20); }
  for (const n of npcs) if (!n.hidden && n.state !== 'seated' && (n.talk || n.role === 'old' || n.role === 'priest')) consider({ kind: 'npc', n, label: 'Nói chuyện với ' + (n.name || 'giáo dân') }, dist(px, py, n.x, n.y), 18);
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
  const act = ACTS[t.p.act]; if (act) act(t.p);
}

/* ------------------------------------------------------------------ hành động với đồ vật */
const ACTS = {
  cat(p) { p.pet = 3; emote('😊'); SFX.blip(true); toast('🐱 Chú mèo của ông từ dụi đầu vào tay bạn: «Meo~»'); P.peace = Math.min(100, P.peace + 1); },
  holywater() {
    emote('✝'); setBubble(PRAYERS.sign, 3); P.peace = Math.min(100, P.peace + 2); qAdd('holywater');
  },
  donate() {
    modal.show('Hòm tiền giúp nhà thờ', '<p>Đóng góp sửa chữa nhà thờ và giúp người nghèo trong giáo xứ.</p><p>Bạn đang có <b>' + fmtMoney(P.money) + '</b>.</p>',
      [5000, 10000, 20000, 50000].map(v => ({ label: fmtMoney(v), disabled: P.money < v, fn: () => { P.money -= v; P.charity += v / 2500; SFX.coin(); toast('Cảm ơn tấm lòng của bạn 🙏', 'good'); qAdd('charity'); } })).concat([{ label: 'Để lần sau' }]));
  },
  candle(p) {
    const slots = S.candles[p.id] = S.candles[p.id] || [];
    const n = Math.floor(p.w / 4); let i = 0; while (i < n && slots[i] > S.clock) i++;
    if (i >= n) { toast('Giá nến đã đầy. Hãy đợi một lát.'); return; }
    const has = P.items.candle > 0;
    const light = intent => {
      if (has) P.items.candle--; else { if (P.money < 5000) { toast('Bạn không đủ 5.000₫ để mua nến.', 'warn'); return; } P.money -= 5000; SFX.coin(); }
      slots[i] = S.clock + 150; Net.send({ t: 'candle', prop: p.id, slot: i, until: slots[i] });
      P.peace = Math.min(100, P.peace + 6); emote('🙏'); toast('🕯 Bạn thắp nến ' + intent.toLowerCase() + '.'); qAdd('candle');
    };
    modal.show('Thắp nến khấn', '<p>' + (has ? 'Bạn có ' + P.items.candle + ' cây nến.' : 'Một cây nến giá <b>5.000₫</b> (bỏ tiền vào hộp bên cạnh).') + '</p><p>Bạn thắp nến cầu nguyện cho:</p>',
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
    const xmas = S.lit.season === 'christmas', adv = S.lit.season === 'advent';
    modal.show('Hang đá Giáng Sinh', xmas ? '<p>Chúa Hài Đồng đã sinh ra trong máng cỏ! <b>Vinh danh Thiên Chúa trên các tầng trời, bình an dưới thế cho loài người Chúa thương.</b></p>' : adv ? '<p>Giáo xứ đang dựng hang đá để chuẩn bị mừng Chúa Giáng Sinh. Máng cỏ còn trống: Chúa Hài Đồng sẽ được đặt vào đêm 24/12.</p>' : '<p>Hang đá được giữ lại làm nơi cầu nguyện. Mùa Giáng Sinh sẽ được trang hoàng lại.</p>', [{ label: 'Cầu nguyện', fn: () => { if (!P.daily.prayed.nativity) { P.daily.prayed.nativity = 1; P.peace = Math.min(100, P.peace + 5); } emote('🙏'); } }]);
  },
  shop() { shopDialog(); },
  bike() {
    if (Net.mode !== 'solo') { toast('Đây là xe của bạn. (Chơi chung: ngày trôi theo cả giáo xứ.)'); return; }
    modal.show('Về nhà?', '<p>Kết thúc ngày hôm nay và về nhà nghỉ ngơi?</p>', [{ label: 'Về nhà', fn: () => { S.elapsed = elapsedAtDayStart(S.dayIdx) + dayPlan(S.dayIdx).cum[DAY_END - DAY_START]; } }, { label: 'Ở lại' }]);
  },
  restbench(p) { player.bench = p; player.pose = 'sit'; player.x = p.x + p.w / 2; player.y = p.y + 8; player.dir = 'down'; toast('Ngồi nghỉ: năng lượng hồi nhanh' + (Net.mode === 'solo' ? ', thời gian trôi nhanh hơn' : '') + '.'); },
};

/* ------------------------------------------------------------------ hội thoại */
function talkTo(n) {
  if (n.role === 'vendor') return shopDialog();
  if (n.role === 'sec') return officeDialog();
  if (n.role === 'beggar') {
    return modal.show('Ông lão', '<p>«' + esc(pick(NPC_LINES.beggar)) + '»</p>', [2000, 5000, 10000].map(v => ({ label: 'Biếu ' + fmtMoney(v), disabled: P.money < v, fn: () => { P.money -= v; P.charity += 3 + v / 2500; say(n, 'Cảm ơn con, Chúa thương con!'); SFX.coin(); qAdd('charity'); } })).concat([{ label: 'Hỏi thăm', fn: () => { say(n, 'Cảm ơn con đã hỏi thăm.'); P.charity += 1; } }]));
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
function openInventory() {
  const it = P.items;
  modal.show('Túi đồ', '<p>Tiền: <b>' + fmtMoney(P.money) + '</b> · Điện thoại: ' + (P.phoneSilent ? '🔕 im lặng' : '🔔 đang bật chuông') + '</p>', [
    { label: '🥖 Ăn bánh mì (' + (it.bread || 0) + ')', disabled: !it.bread || inChurch(), sub: inChurch() ? 'không ăn trong nhà thờ' : '+40 năng lượng', fn: () => { it.bread--; P.energy = Math.min(100, P.energy + 40); P.lastAte = S.clock; toast('Ngon quá! Năng lượng +40'); } },
    { label: '💧 Uống nước (' + (it.water || 0) + ')', disabled: !it.water, sub: '+15 năng lượng', fn: () => { it.water--; P.energy = Math.min(100, P.energy + 15); toast('Mát quá! Năng lượng +15'); } },
    { label: '📖 Đọc sách kinh (' + (it.book || 0) + ')', disabled: !it.book, sub: 'Kinh Lạy Cha', fn: () => { modal.show('Sách kinh', '<p class="prayer">' + PRAYERS.ourFather + '</p><p class="prayer">' + PRAYERS.glory + '</p>', [{ label: 'Amen', fn: () => { if (!P.daily.prayed.book) { P.daily.prayed.book = 1; P.peace = Math.min(100, P.peace + 6); P.faith += 2; } } }]); } },
    { label: '📿 Lần chuỗi Mân Côi', fn: () => startRosary(false) },
    { label: 'Đóng' }]);
}
function officeDialog() {
  modal.show('Văn phòng giáo xứ', '<p>«Văn phòng giáo xứ xin kính chào. Con cần giúp gì?»</p>', [
    { label: 'Xin lễ (cầu nguyện theo ý)', sub: P.intention ? 'đã xin: ' + P.intention : 'bổng lễ tùy tâm', fn: () => {
      modal.show('Xin lễ', '<p>Ý chỉ sẽ được đọc trong Thánh Lễ kế tiếp.</p>', ['Cầu cho linh hồn ông bà tổ tiên', 'Tạ ơn Chúa', 'Cầu bình an cho gia đình', 'Cầu cho việc học hành, làm ăn'].map(x => ({ label: x, sub: 'bổng lễ 20.000₫', disabled: P.money < 20000, fn: () => { P.money -= 20000; P.intention = x; SFX.coin(); toast('Đã ghi ý lễ: ' + x, 'good'); qAdd('intention'); } })).concat([{ label: 'Thôi' }]));
    } },
    { label: 'Đóng góp quỹ bác ái', sub: '20.000₫', disabled: P.money < 20000, fn: () => { P.money -= 20000; P.charity += 10; SFX.coin(); toast('Quỹ bác ái xin cảm ơn!', 'good'); qAdd('charity'); } },
    { label: 'Xem lịch giáo xứ', fn: noticeBoard },
    { label: 'Cảm ơn chị' }]);
}
function noticeBoard() {
  const L = S.lit, mys = MYSTERIES[MYSTERY_BY_DOW[S.date.getDay()]];
  modal.show('Bảng thông báo giáo xứ', '<p><b>' + esc(fmtDate(S.date)) + '</b> — <span style="color:' + L.hex + '">■</span> ' + esc(L.feastName ? L.feastName + ' · ' : '') + esc(L.label) + ' · màu áo lễ ' + L.colorName + '</p>' +
    '<p>Kinh Mân Côi hôm nay: <b>' + mys.name + '</b></p><ul>' + NOTICES.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>', [{ label: 'Đã xem' }]);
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
    modal.show('Dâng tiền', '<p>Ông Biện chuyền giỏ dâng tiền đến hàng ghế của bạn.</p>', [2000, 5000, 10000, 20000].map(v => ({ label: fmtMoney(v), disabled: P.money < v, fn: () => { P.money -= v; ms.offering = true; P.faith += 4; SFX.coin(); qAdd('offering'); } })).concat([{ label: 'Chuyền giỏ đi', fn: () => { } }]));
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
      else { n.x += dx / d * sp; n.y += dy / d * sp; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); n.animT += dt; if (n.animT > .16) { n.animT = 0; n.frame = (n.frame + 1) % 4; } }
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
  key(e) { if (e.key === 'Escape') { this.finish && this.finish(true); return; } if (this.onKey) this.onKey(e.key.toLowerCase()); },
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
  choir(forQuest) {
    const mel = SFX.SILENT_NIGHT, pitches = [...new Set(mel.map(n => n[0]))].sort((a, b) => SFX.MIDI[a] - SFX.MIDI[b]);
    const laneOf = p => Math.min(3, Math.floor(pitches.indexOf(p) / pitches.length * 4));
    let t = 0; const notes = mel.map(([p, d]) => { const n = { t, lane: laneOf(p), midi: SFX.MIDI[p] }; t += d * .42; return n; });
    const play = (n, ok) => { SFX.tone(SFX.NOTE(n.midi), .4, { type: 'triangle', vol: ok ? .08 : .02, attack: .02 }); if (ok) SFX.tone(SFX.NOTE(n.midi - 12), .4, { type: 'sine', vol: .03 }); };
    play.missSound = true;
    this.rhythm({ title: 'Tập hát ca đoàn', sub: '«Đêm Thánh Vô Cùng» (Stille Nacht) — cùng ca đoàn Cêcilia', notes, lanes: 4, keysL: ['d', 'f', 'j', 'k'], play,
      onDone: r => { toast('Bạn hát đúng ' + Math.round(r * 100) + '% nốt.', r > .6 ? 'good' : ''); P.faith += Math.round(r * 10); if (forQuest && r >= .5) qAdd('choir'); else if (forQuest) toast('Cần đúng ít nhất 50% để hoàn thành buổi tập.'); } });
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
Net.on('chat', ({ name, text }) => addChat(name || 'Khách', text));
Net.on('join', p => p && toast('👋 ' + p.name + ' đã đến giáo xứ'));
Net.on('leave', p => p && toast(p.name + ' đã về'));
Net.on('peace', p => { toast('🙏 ' + (p ? p.name : 'Ai đó') + ' chúc bạn bình an!'); if (S.massPhase && S.massPhase.peace && p && !P.daily.peaceGreeted.includes(p.id)) { P.daily.peaceGreeted.push(p.id); qAdd('peace'); } });
Net.on('candle', m => { const sl = S.candles[m.prop] = S.candles[m.prop] || []; if (typeof m.slot === 'number' && m.slot >= 0 && m.slot < 12) sl[m.slot] = +m.until || 0; });
Net.on('bell', m => { if (m.n === 9) SFX.angelus(); else SFX.bell(0, 196, .25); S.bellSwing = m.n === 9 ? 14 : 3; });
Net.on('welcome', m => { if (m.candles) for (const k in m.candles) S.candles[k] = m.candles[k]; toast('Đã vào giáo xứ «' + Net.room + '» — ' + (Net.peers.size + 1) + ' người đang ở đây', 'good'); hudDirty = true; });
Net.on('fallback', () => { toast('Không kết nối được máy chủ — chuyển sang chơi nhiều tab trên máy này.', 'warn'); });

/* ------------------------------------------------------------------ vẽ */
const _seedC = new Map();
function lookSeed(l) { const k = lookKey(l); let s = _seedC.get(k); if (s === undefined) { s = 0; for (let i = 0; i < k.length; i++) s = (s * 31 + k.charCodeAt(i)) % 9973; s = s / 9973 * 4.3; _seedC.set(k, s); } return s; }
function inPew(x, y) { for (const s of seats) if (Math.abs(s.x - x) < 2 && Math.abs(s.y - y) < 2) return true; return false; }
function drawChar(g, look, x, y, dir, pose, frame, moving, tool) {
  let f = 0, ps = pose;
  if (moving) { ps = 'walk'; f = (frame | 0) % 4; }
  else if (pose !== 'kneel' && (S.t + lookSeed(look)) % 4.3 < .13) f = 1;          // chớp mắt
  const pew = !moving && pose !== 'stand' && inPew(x, y);
  const dy = pew && pose === 'kneel' ? -6 : 0;                                        // quỳ: nhoài lên bục quỳ phía trước
  if (!pew) charShadow(g, x, y, ps === 'sit' || ps === 'kneel' ? 12 : 10);
  g.drawImage(getSprite(look, dir, f, ps), Math.round(x - SPRITE_W / 2), Math.round(y - SPRITE_H + 1 + dy));
  if (tool) drawTool(g, tool, x, y + dy, dir, S.t, moving);
}
function render() {
  if (S.started) {
    // khi ngồi trong nhà thờ, camera nhìn về phía bàn thờ
    const look = player.seat ? player.y - VH + 46 : player.y - VH / 2 - 10;
    const tx0 = clamp(player.x - VW / 2, 0, WORLD_W - VW), ty0 = clamp(look, 0, WORLD_H - VH);
    if (!cam.init || Math.abs(tx0 - cam.fx) > 200 || Math.abs(ty0 - cam.fy) > 200) { cam.fx = tx0; cam.fy = ty0; cam.init = 1; }
    cam.fx += (tx0 - cam.fx) * Math.min(1, camDt * 8); cam.fy += (ty0 - cam.fy) * Math.min(1, camDt * 5);
    cam.x = Math.round(cam.fx); cam.y = Math.round(cam.fy);
  }
  else { cam.x = Math.round(T16(36) - VW / 2 + Math.sin(S.t * .12) * 160); cam.y = Math.round(T16(22) + Math.sin(S.t * .07) * 140); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, VW, VH);
  ctx.drawImage(mapCanvas, cam.x, cam.y, VW, VH, 0, 0, VW, VH);
  ctx.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
  const vis = o => o.x + (o.w || 16) > cam.x - 40 && o.x < cam.x + VW + 40 && o.y + (o.h || 16) > cam.y - 60 && o.y < cam.y + VH + 60;
  for (const p of props) if (p.flat && vis(p)) DRAW[p.k](ctx, p, S.t, S);
  for (const l of S.leaves) DRAW.leaf(ctx, l);
  const list = [];
  for (const p of props) if (!p.flat && vis(p)) list.push({ y: p.sy, f: () => DRAW[p.k](ctx, p, S.t, S) });
  for (const n of npcs) if (!n.hidden && vis({ x: n.x - 8, y: n.y - 28, w: 16, h: 30 })) list.push({ y: n.y, f: () => drawChar(ctx, n.look, n.x, n.y, n.dir, n.pose, n.frame, n.moving, n.tool) });
  for (const d of doves) if (d.st !== 'gone' && d.z <= 0 && vis({ x: d.x - 4, y: d.y - 6, w: 8, h: 8 })) list.push({ y: d.y, f: () => drawDove(ctx, d, S.t) });
  for (const [, p] of Net.peers) if (p.look) list.push({ y: p.y, f: () => drawChar(ctx, p.look, p.x, p.y, p.dir || 'down', p.pose || 'stand', p.frame, p.mv) });
  if (S.started) list.push({ y: player.y + .1, f: () => drawChar(ctx, P.look, player.x, player.y, player.dir, player.pose, player.frame, player.moving) });
  list.sort((a, b) => a.y - b.y); for (const d of list) d.f();
  for (const d of doves) if (d.z > 0) drawDove(ctx, d, S.t);
  drawButterflies(ctx, S.t);
  drawRays(ctx, S, S.t);
  if (S.seatMark && S.seatMark.t > 0) { const m = S.seatMark, b = Math.round(Math.sin(S.t * 8) * 2); ctx.fillStyle = '#1a1420'; ctx.fillRect(m.x - 3, m.y - 32 + b, 7, 6); ctx.fillStyle = '#ffcf5a'; ctx.fillRect(m.x - 2, m.y - 31 + b, 5, 2); ctx.fillRect(m.x - 1, m.y - 29 + b, 3, 2); ctx.fillRect(m.x, m.y - 27 + b, 1, 1); ctx.fillStyle = 'rgba(255,207,90,.25)'; ctx.fillRect(m.x - 7, m.y - 3, 14, 5); }
  // vòng chỉ dẫn mục tiêu tương tác
  if (target && target.kind === 'prop') { const p = target.p; const ix = p.ix !== undefined ? p.ix : p.x + p.w / 2, iy = p.iy !== undefined ? p.iy : p.y + p.h + 4; ctx.fillStyle = '#ffcf5a'; const b = Math.sin(S.t * 6) > 0 ? 1 : 0; ctx.fillRect(ix - 1, iy - 3 - b, 3, 2); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawLight();
  if (S.sleep > 0 || (S.massPhase && S.massPhase.homily && inChurch() && S.alert < 35)) {
    const a = S.sleep > 0 ? .85 : (35 - S.alert) / 35 * .6; ctx.fillStyle = 'rgba(5,3,10,' + a + ')'; ctx.fillRect(0, 0, VW, VH);
  }
  drawText();
}
function drawLight() {
  const nt = S.night; if (nt <= .02) return;
  lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, VW, VH);
  lctx.fillStyle = 'rgba(12,14,42,' + nt + ')'; lctx.fillRect(0, 0, VW, VH);
  lctx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a = 1) => { const gx = x - cam.x, gy = y - cam.y; if (gx < -r || gy < -r || gx > VW + r || gy > VH + r) return; const gr = lctx.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); lctx.fillStyle = gr; lctx.fillRect(gx - r, gy - r, r * 2, r * 2); };
  const room = (a, b, c, d, al) => { lctx.fillStyle = 'rgba(0,0,0,' + al + ')'; lctx.fillRect(T16(a) - cam.x, T16(b) - cam.y, T16(c - a + 1), T16(d - b + 1)); };
  room(25, 9, 46, 40, .78); room(48, 9, 52, 15, .6);
  if (!secretary.hidden) room(55, 21, 64, 28, .7);
  if (!sister.hidden || !choirPractice[0].hidden) room(53, 39, 67, 52, .7);
  for (const p of props) if (p.light) hole(p.x + 8, p.y - 20, 60, .85);
  for (const p of props) if (p.k === 'candles') { const sl = S.candles[p.id] || []; if (sl.some(v => v > S.clock)) hole(p.x + p.w / 2, p.y, 30, .8); }
  hole(player.x, player.y - 8, 26, .35);
  ctx.drawImage(lightCv, 0, 0);
  // ánh nến ấm
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,170,60,' + nt * .06 + ')';
  for (const p of props) if (p.k === 'candles') { const sl = S.candles[p.id] || []; if (sl.some(v => v > S.clock)) ctx.fillRect(p.x - cam.x - 6, p.y - cam.y - 8, p.w + 12, 18); }
  ctx.globalCompositeOperation = 'source-over';
}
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
  for (const n of npcs) {
    if (n.hidden || !near(n.x, n.y)) continue;
    if (n.name && dist(n.x, n.y, player.x, player.y) < 70) label(n.x, n.y - 28, n.name, n.role === 'priest' ? '#ffcf5a' : '#cfc6e0');
    if (n.bubbleT > 0) bubble(n.x, n.y - (n.name ? 34 : 28), n.bubble);
  }
  for (const [, p] of Net.peers) { if (!near(p.x, p.y)) continue; label(p.x, p.y - 28, p.name, '#7fe0ff'); if (p.bubbleT > 0) bubble(p.x, p.y - 34, p.bubble); }
  if (!S.started) return;
  label(player.x, player.y - 28, P.name, '#ffe6a0');
  if (player.bubbleT > 0) bubble(player.x, player.y - 34, player.bubble);
  else if (player.emoT > 0) { tctx.font = Math.round(fs * 1.4) + 'px sans-serif'; tctx.fillText(player.emo, sx(player.x), sy(player.y - 34)); tctx.font = fs + 'px VT323, monospace'; }
  if (S.sleep > 0) { tctx.fillStyle = '#9fd2ee'; tctx.fillText('Z z z…', sx(player.x + 10), sy(player.y - 32 - Math.sin(S.t * 3) * 3)); }
  else if (S.massPhase && S.massPhase.homily && inChurch() && S.alert < 35) { tctx.fillStyle = '#ffcf5a'; tctx.fillText('Buồn ngủ quá… nhấn SPACE', VW * k / 2, VH * k * .62); }
}

/* ------------------------------------------------------------------ HUD */
let hudT = 0, miniT = 0;
function updateHUD(dt) {
  hudT -= dt; if (hudT > 0 && !hudDirty) return; hudT = .15; hudDirty = false;
  $('clock').textContent = hhmm(S.minute);
  $('day').textContent = fmtDate(S.date);
  const L = S.lit; $('lit').innerHTML = '<span class="sw" style="background:' + L.hex + '"></span>' + esc(L.feastName || L.label);
  $('money').textContent = fmtMoney(P.money);
  $('rank').textContent = rankOf(P.faith + P.charity);
  $('phoneSt').textContent = P.phoneSilent ? '🔕' : '🔔';
  $('netst').textContent = Net.mode === 'solo' ? 'Một mình' : (Net.mode === 'online' ? (Net.status === 'online' ? '🟢 ' : '🟡 ') : '🟣 ') + Net.room + ' · ' + (Net.peers.size + 1) + ' người';
  $('faithV').textContent = P.faith; $('peaceV').textContent = Math.round(P.peace); $('energyV').textContent = Math.round(P.energy); $('charV').textContent = Math.round(P.charity);
  $('peaceB').style.width = P.peace + '%'; $('energyB').style.width = P.energy + '%';
  const next = rankNext(P.faith + P.charity); $('faithB').style.width = next.pct + '%'; $('faithL').textContent = next.label;
  // sự kiện kế
  const m = S.minute; let nx = '';
  if (S.mass) nx = '✝ ' + S.mass.name + ' đang diễn ra';
  else { const nm = S.plan.masses.find(ma => ma.start > m); if (nm) { const d = nm.start - m; nx = nm.name + ' lúc ' + hhmm(nm.start) + (d < 60 ? ' (còn ' + Math.ceil(d) + ' phút)' : ''); } else nx = 'Hết lễ hôm nay'; }
  if (S.confessionOpen) nx += ' · Đang giải tội';
  $('next').textContent = nx;
  // nhiệm vụ
  const q = $('qlist'); let html = ''; let done = 0;
  for (const it of QUESTS) { const d = qDone(it.id); if (d) done++; }
  const shown = QUESTS.filter(it => !qDone(it.id)).slice(0, 7).concat(QUESTS.filter(it => qDone(it.id)).slice(-2));
  for (const it of shown) { const d = qDone(it.id), pg = it.n ? qProg(it.id) + '/' + it.n : ''; html += '<div class="q' + (d ? ' done' : '') + '"><span>' + (d ? '✔' : '·') + '</span><span>' + esc(it.name) + '</span><span class="pg">' + pg + '</span></div>'; }
  q.innerHTML = html; $('qcount').textContent = done + '/' + QUESTS.length;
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
  $('musBtn').textContent = SFX.muted ? '🔇' : '🔊';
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
    const col = { [T.GRASS]: '#3f7032', [T.FLOWER]: '#5a8a3c', [T.PATH]: '#a89e8a', [T.WALL]: '#efe3c8', [T.TWALL]: '#e7c9b8', [T.FLOOR]: '#8a8070', [T.CARPET]: '#9d2428', [T.MARBLE]: '#c8c0b0', [T.STEP]: '#c8c0b0', [T.ASPHALT]: '#45464c', [T.WOOD]: '#8a6040', [T.FENCE]: '#2b2b33', [T.DOOR]: '#5b4030', [T.ROCK]: '#6d6f78', [T.DIRT]: '#7a5c3e' };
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
  S.dayIdx = idx; S.plan = dayPlan(idx); S.date = S.plan.date; S.lit = S.plan.lit;
  if (!P.daily || P.daily.day !== idx) {
    P.daily = newDaily(idx); P.phoneSilent = false; P.energy = Math.min(100, P.energy + 60); P.money += 20000;
    if (S.started) toast('☀ Ngày mới: ' + fmtDate(S.date) + ' — mẹ cho 20.000₫ tiền đi lễ.');
  }
  for (const n of npcs.slice()) if (n.role === 'parish') removeNPC(n);
  seats.forEach(s => { if (s.taken !== 'me' && s.taken !== 'lector') s.taken = null; }); spawnPlan = []; S._planned = '';
  hudDirty = true;
}
function showSummary() {
  if (P.daily.summary) return; P.daily.summary = true;
  const done = QUESTS.filter(q => qDone(q.id)), gained = P.faith + P.charity - P.daily.xp0;
  const html = '<p><b>' + esc(fmtDate(S.date)) + '</b> — ' + esc(S.lit.feastName || S.lit.label) + '</p><p>Hoàn thành <b>' + done.length + '/' + QUESTS.length + '</b> việc · Ân phúc <b>+' + gained + '</b></p><ul>' + done.map(q => '<li>✔ ' + esc(q.name) + '</li>').join('') + '</ul><p>Danh hiệu: <b>' + esc(rankOf(P.faith + P.charity)) + '</b></p>';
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
  if (!isFinite(S.elapsed) || S.elapsed < 0) S.elapsed = 0;
  const ta = timeAt(S.elapsed);
  if (ta.idx !== S.dayIdx) startDay(ta.idx);
  S.minute = ta.minute; S.clock = S.dayIdx * 1440 + S.minute;
  if (ta.night) { if (!P.daily.summary) showSummary(); }
  const m = S.minute; S.night = m < 400 ? (400 - m) / 40 * .5 : m > 1050 ? Math.min(.72, (m - 1050) / 100 * .72) : 0;
  if (!S.paused || Net.mode !== 'solo') updateSchedule(dt);
  updatePlayer(dt);
  updateNPCs(dt);
  Net.tick(dt);
  target = (modal.open || MG.active) ? null : findTarget();
  if (MG.tick) MG.tick(dt);
  // chỉ số
  const resting = player.bench || player.seat;
  P.energy = clamp(P.energy + dt * (resting ? 1.2 : player.moving ? -.05 : .1), 0, 100);
  if (S.bellSwing > 0) S.bellSwing -= dt;
  if (S.seatMark && S.seatMark.t > 0) { S.seatMark.t -= dt; if (player.seat) S.seatMark.t = 0; }
  SFX.organTick(dt); SFX.ambient(dt, areaAt(player.x, player.y).id === 'yard' || areaAt(player.x, player.y).id === 'grotto', S.night > .3);
  // mạng
  netT -= dt; if (netT <= 0 && Net.mode !== 'solo') { netT = .1; Net.state({ x: Math.round(player.x), y: Math.round(player.y), dir: player.dir, pose: player.pose, mv: player.moving ? 1 : 0, area: areaAt(player.x, player.y).id }); }
  saveT -= dt; if (saveT <= 0) { saveT = 5; save(); }
  updateHUD(dt);
  miniT -= dt; if (miniT <= 0 && !$('mini').classList.contains('hide')) { miniT = .25; drawMini(); }
}

/* ------------------------------------------------------------------ màn hình bắt đầu (tạo nhân vật) */
function setupStart() {
  const look = P.look || { kind: 'normal', skin: SKINS[1], hair: HAIRS[0], hairStyle: 0, top: TOPS[1], bottom: BOTTOMS[0] };
  $('nameIn').value = P.name || ''; $('roomIn').value = P.room || 'GIAOXU';
  let mode = P.mode || 'solo';
  const pv = $('preview'), pg = pv.getContext('2d'); pv.width = SPRITE_W * 4; pv.height = SPRITE_H + 4; pg.imageSmoothingEnabled = false;
  let spin = 0;
  const draw = () => { pg.clearRect(0, 0, pv.width, pv.height); ['down', 'left', 'up', 'right'].forEach((d, i) => pg.drawImage(getSprite(look, d, 0, 'stand'), i * SPRITE_W, 2)); };
  const swatches = (id, arr, key) => {
    const box = $(id); box.innerHTML = '';
    arr.forEach(c => { const b = document.createElement('button'); b.className = 'sw' + (look[key] === c ? ' on' : ''); b.style.background = c; b.onclick = () => { look[key] = c; swatches(id, arr, key); draw(); }; box.appendChild(b); });
  };
  const opts = (id, arr, key) => {
    const box = $(id); box.innerHTML = '';
    arr.forEach(([v, label]) => { const b = document.createElement('button'); b.className = 'opt' + (look[key] === v ? ' on' : ''); b.textContent = label; b.onclick = () => { look[key] = v; opts(id, arr, key); draw(); }; box.appendChild(b); });
  };
  opts('kindOpts', [['normal', 'Thường phục'], ['aodai', 'Áo dài'], ['old', 'Người lớn tuổi'], ['kid', 'Thiếu nhi']], 'kind');
  opts('hairOpts', [[0, 'Tóc ngắn'], [1, 'Tóc dài'], [2, 'Búi tóc'], [3, 'Húi cua']], 'hairStyle');
  swatches('skinSw', SKINS, 'skin'); swatches('hairSw', HAIRS, 'hair'); swatches('topSw', TOPS, 'top'); swatches('botSw', BOTTOMS, 'bottom');
  const modeBtns = () => { document.querySelectorAll('#modeOpts .opt').forEach(b => b.classList.toggle('on', b.dataset.m === mode)); $('roomRow').style.display = mode === 'solo' ? 'none' : 'flex'; };
  document.querySelectorAll('#modeOpts .opt').forEach(b => b.onclick = () => { mode = b.dataset.m; modeBtns(); });
  modeBtns(); draw();
  if (P.name) $('startBtn').textContent = 'Tiếp tục đi lễ ✝';
  $('resetBtn').style.display = P.name ? 'inline-block' : 'none';
  $('resetBtn').onclick = () => modal.show('Chơi lại từ đầu?', '<p>Xóa toàn bộ tiến trình đã lưu trên trình duyệt này và tạo nhân vật mới.</p>', [{ label: 'Xóa và chơi lại', fn: () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } P = DEF(); $('nameIn').value = ''; setupStart(); } }, { label: 'Thôi' }]);
  $('startBtn').onclick = () => {
    const name = $('nameIn').value.trim().slice(0, 16);
    if (!name) { $('nameIn').focus(); $('nameIn').classList.add('err'); return; }
    P.name = name; P.look = look; P.mode = mode; P.room = $('roomIn').value.trim().toUpperCase() || 'GIAOXU';
    begin();
  };
  $('nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('startBtn').click(); e.stopPropagation(); });
  $('roomIn').addEventListener('keydown', e => e.stopPropagation());
}
function begin() {
  if (S.started) return;
  SFX.ctx(); SFX.setMuted(!!P.muted);
  $('start').classList.add('hidden'); $('hud').classList.remove('hidden');
  if (P.mode === 'solo') { S.elapsed = P.elapsed || 0; }
  else {
    // phòng nhiều tab: đồng hồ chung bắt đầu từ lúc phòng mở
    Net.connect(P.mode === 'online' ? 'online' : 'local', P.room, { name: P.name, look: P.look }, Date.now() - elapsedAtDayStart(0) - 30000);
  }
  if (Net.mode === 'solo' || P.mode === 'solo') Net.connect('solo');
  const ta = timeAt(Net.mode === 'solo' ? S.elapsed : (Net.t0 ? Net.serverNow() - Net.t0 : 0));
  startDay(ta.idx); S.started = true; fitText(); save();
  toast('Chào ' + P.name + '! Hôm nay là ' + fmtDate(S.date) + '.');
  toast('✝ ' + (S.lit.feastName || S.lit.label) + ' — áo lễ màu ' + S.lit.colorName + '.');
  if (!localStorage.getItem('church.help')) { localStorage.setItem('church.help', '1'); setTimeout(showHelp, 600); }
}
function toggleMute() { SFX.setMuted(!SFX.muted); P.muted = SFX.muted; hudDirty = true; }
$('musBtn').onclick = () => toggleMute();
function showHelp() {
  modal.show('Cách chơi', '<div class="help"><p><b>Mục tiêu:</b> sống một ngày ở giáo xứ — đi lễ đúng giờ, theo đúng nghi thức, cầu nguyện và làm việc bác ái.</p>' +
    '<p><span class="key">←↑↓→</span>/<span class="key">WASD</span> đi · <span class="key">Shift</span> chạy · <span class="key">E</span> tương tác / vào–ra ghế</p>' +
    '<p><span class="key">F</span> đứng/ngồi · <span class="key">K</span> quỳ · <span class="key">R</span> thưa lời đáp · <span class="key">B</span> chúc bình an</p>' +
    '<p><span class="key">P</span> tắt chuông điện thoại · <span class="key">Y</span> lần chuỗi · <span class="key">I</span> túi đồ · <span class="key">T</span> trò chuyện · <span class="key">1-4</span> biểu cảm</p>' +
    '<p><span class="key">Q</span> ẩn nhiệm vụ · <span class="key">N</span> bản đồ · <span class="key">M</span> âm thanh · <span class="key">H</span> trợ giúp</p>' +
    '<p class="dim">Lễ lúc 7:00 và 17:30. Trong lễ hãy làm theo khung hướng dẫn phía trên (Đứng / Ngồi / Quỳ). Ngồi ghế đá hoặc ngồi trong nhà thờ khi chưa có lễ để thời gian trôi nhanh hơn.</p></div>', [{ label: 'Bắt đầu thôi!' }]);
}

/* ------------------------------------------------------------------ cảm ứng */
const touch = { x: 0, y: 0, run: false };
function setupTouch() {
  if (!('ontouchstart' in window) && !navigator.maxTouchPoints) return;
  document.body.classList.add('touch');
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
  $('ov').addEventListener('touchstart', e => { if (MG.active === 'rosary') { MG.key({ key: ' ' }); e.preventDefault(); } else if (MG.active === 'rhythm') { const r = $('ovCv').getBoundingClientRect(); const t = e.changedTouches[0]; const x = (t.clientX - r.left) / r.width; const lanes = MG._lanes || 4; MG.key({ key: lanes === 1 ? ' ' : ['d', 'f', 'j', 'k'][Math.min(3, Math.floor(x * 4))] }); e.preventDefault(); } }, { passive: false });
}

/* ------------------------------------------------------------------ khởi động */
buildWorld(); buildSeats(); renderMapCanvas();
const lectorSeatObj = seats.find(s => s.row === 20 && s.tx === 33); if (lectorSeatObj) lectorSeatObj.taken = 'lector';   // ghế dành cho người đọc sách
S.plan = dayPlan(0); S.lit = S.plan.lit; S.date = S.plan.date;
setupStart(); setupTouch(); fitText();
addEventListener('beforeunload', () => { save(); Net.leave(); });
window.__church = { S, P, player, npcs, Net, timeAt, dayPlan };   // tiện gỡ lỗi
requestAnimationFrame(frame);
})();
