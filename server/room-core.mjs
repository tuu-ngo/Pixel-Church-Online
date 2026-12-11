/* =====================================================================
   Logic dùng chung cho phòng chơi "Christmas Day":
   Cloudflare Worker (worker/index.js, import trực tiếp) và máy chủ Node (server/dev-server.js, nạp bằng import()).
   Kiểm tra dữ liệu người chơi gửi lên, lọc chat, chống spam, bảng xếp hạng khu trò chơi.
   ===================================================================== */
export const MAX_PLAYERS = 80;
export const WORLD_W = 300 * 16, WORLD_H = 64 * 16;
// các loại tin được chuyển tiếp cho người khác sau khi kiểm tra
export const RELAY = new Set(['st', 'emo', 'chat', 'peace', 'candle', 'bell', 'bye', 'look', 'snow', 'snowhit', 'gift', 'score']);
// điểm tối đa hợp lý của mỗi trò (cao hơn mức chơi giỏi thật một chút) để chặn điểm giả
export const SCORE_CAP = { catch: 200, whack: 140, memory: 140, snowball: 140, runner: 700, stack: 150, simon: 60, fish: 80, sled: 150, chimney: 36 };

/* ---------- lọc từ ngữ ----------
   So khớp nguyên từ (giữ dấu tiếng Việt để tránh bắt nhầm "lớn", "đi"…); vài từ tiếng Anh bắt cả khi nằm trong từ khác. */
const BAD_WORDS = new Set(['đm', 'dm', 'đmm', 'dmm', 'đcm', 'dcm', 'đkm', 'dkm', 'vcl', 'vkl', 'vl', 'clm', 'cc', 'cặc', 'lồn', 'địt', 'đụ', 'đéo', 'buồi', 'đĩ', 'cứt', 'fuck', 'fck', 'shit', 'bitch', 'dick', 'pussy', 'cunt', 'bastard', 'asshole', 'nigger', 'nigga', 'slut', 'whore']);
const BAD_INSIDE = ['fuck', 'shit', 'bitch', 'cunt', 'nigg'];
export function filterText(text) {
  let bad = false;
  const out = String(text).replace(/[\p{L}\p{N}]+/gu, w => {
    const lw = w.toLowerCase();
    if (BAD_WORDS.has(lw) || BAD_INSIDE.some(b => lw.includes(b))) { bad = true; return '*'.repeat(Math.min(6, w.length)); }
    return w;
  });
  // cụm hai từ ("óc chó")
  const out2 = out.replace(/óc\s+chó/giu, () => { bad = true; return '***'; });
  return { text: out2, bad };
}
export function cleanName(name) {
  const n = String(name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
  if (!n || filterText(n).bad) return 'Khách';
  return n;
}
/* chat: chặn gửi quá nhanh, lặp lại cùng câu, hoặc dồn dập (quá 5 câu trong 10 giây thì bị khoá 20 giây) */
export function cleanChat(raw, a, now = Date.now()) {
  const text = String(raw || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 120);
  if (!text) return null;
  if (a.muteUntil && now < a.muteUntil) return null;
  if (now - (a.chatT || 0) < 700) return null;
  if (text === a.lastChat && now - (a.chatT || 0) < 15000) return null;
  a.burst = (a.burst || []).filter(t => now - t < 10000); a.burst.push(now);
  if (a.burst.length > 5) { a.muteUntil = now + 20000; a.burst = []; return null; }
  a.chatT = now; a.lastChat = text;
  return filterText(text).text;
}

/* ---------- trạng thái người chơi ---------- */
const DIRS = new Set(['up', 'down', 'left', 'right']), POSES = new Set(['stand', 'sit', 'kneel']);
const num = (v, lo, hi) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo; };
export function cleanState(m) {
  const s = { t: 'st', x: num(m.x, 0, WORLD_W), y: num(m.y, 0, WORLD_H), dir: DIRS.has(m.dir) ? m.dir : 'down', pose: POSES.has(m.pose) ? m.pose : 'stand', mv: num(m.mv, 0, 2) };
  if (typeof m.area === 'string') s.area = m.area.slice(0, 16);
  if (typeof m.h === 'string' && /^[a-z0-9:#]{1,24}$/i.test(m.h)) s.h = m.h;          // đồ đang cầm (bóng bay, đèn…)
  if (typeof m.rd === 'string' && /^[a-z]{1,8}[0-9]{1,2}$/.test(m.rd)) s.rd = m.rd;   // đang cưỡi: c/w (ngựa gỗ, đu quay) hoặc mã trò công viên + số ghế
  if (typeof m.g === 'string' && SCORE_CAP[m.g] !== undefined) s.g = m.g;            // đang chơi trò nào ở khu trò chơi
  return s;
}
/* giới hạn số tin trạng thái: tối đa ~20 tin/giây mỗi người (client gửi 10 tin/giây) */
export function allowState(a, now = Date.now()) {
  if (now - (a.stWin || 0) > 1000) { a.stWin = now; a.stN = 0; }
  return ++a.stN <= 20;
}
export function cleanOther(m, a = {}) {
  switch (m.t) {
    case 'snow': return { t: 'snow', x: num(m.x, 0, WORLD_W), y: num(m.y, 0, WORLD_H), dx: Math.max(-1, Math.min(1, +m.dx || 0)), dy: Math.max(-1, Math.min(1, +m.dy || 0)) };
    case 'snowhit': return typeof m.to === 'string' ? { t: 'snowhit', to: m.to.slice(0, 12) } : null;
    case 'gift': {
      if (typeof m.to !== 'string') return null;
      const g = { t: 'gift', to: m.to.slice(0, 12) };
      if (typeof m.item === 'string' && /^[a-z]{1,16}$/.test(m.item)) g.item = m.item;
      // đồng vàng tặng: tối đa 10 mỗi lần, 100 mỗi lần kết nối (khớp giới hạn trong game)
      g.coins = Math.min(num(m.coins, 0, 10), Math.max(0, 100 - (a.gifted || 0))); a.gifted = (a.gifted || 0) + g.coins;
      return g.item || g.coins ? g : null;
    }
    default: return m;
  }
}

/* ---------- bảng xếp hạng khu trò chơi ----------
   boards = { <trò>: [{ n: tên, s: điểm }] }, mỗi tên giữ điểm cao nhất, top 10. Trả về true nếu bảng đổi. */
export function submitScore(boards, g, name, s) {
  const cap = SCORE_CAP[g]; s = Math.floor(+s);
  if (cap === undefined || !Number.isFinite(s) || s <= 0 || s > cap || name === 'Khách') return false;
  const L = boards[g] = boards[g] || [];
  const cur = L.find(e => e.n === name);
  if (cur) { if (s <= cur.s) return false; cur.s = s; } else L.push({ n: name, s });
  L.sort((a, b) => b.s - a.s);
  if (L.length > 10) { const out = L.splice(10); if (out.some(e => e.n === name && e.s === s)) return false; }
  return true;
}
