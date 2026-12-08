'use strict';
/* =====================================================================
   DỮ LIỆU: kinh nguyện, lịch phụng vụ, lời thoại, câu hỏi giáo lý
   ===================================================================== */

const PRAYERS = {
  sign: 'Nhân danh Cha, và Con, và Thánh Thần. Amen.',
  ourFather: 'Lạy Cha chúng con ở trên trời, chúng con nguyện danh Cha cả sáng, nước Cha trị đến, ý Cha thể hiện dưới đất cũng như trên trời. Xin Cha cho chúng con hôm nay lương thực hằng ngày, và tha nợ chúng con như chúng con cũng tha kẻ có nợ chúng con. Xin chớ để chúng con sa chước cám dỗ, nhưng cứu chúng con cho khỏi sự dữ. Amen.',
  hailMary: 'Kính mừng Maria đầy ơn phúc, Đức Chúa Trời ở cùng Bà, Bà có phúc lạ hơn mọi người nữ, và Giêsu con lòng Bà gồm phúc lạ. Thánh Maria Đức Mẹ Chúa Trời, cầu cho chúng con là kẻ có tội, khi nay và trong giờ lâm tử. Amen.',
  glory: 'Sáng danh Đức Chúa Cha, và Đức Chúa Con, và Đức Chúa Thánh Thần. Như đã có trước vô cùng, và bây giờ, và hằng có, và đời đời chẳng cùng. Amen.',
  contrition: 'Lạy Chúa con, Chúa là Đấng trọn tốt trọn lành vô cùng, Chúa đã dựng nên con, và cho Con Chúa ra đời chịu nạn chịu chết vì con, mà con đã cả lòng phản nghịch lỗi nghĩa cùng Chúa, thì con lo buồn đau đớn cùng chê ghét mọi tội con trên hết mọi sự; con dốc lòng chừa cải, và nhờ ơn Chúa thì con sẽ lánh xa dịp tội cùng làm việc đền tội cho xứng. Amen.',
  creedStart: 'Tôi tin kính Đức Chúa Trời là Cha phép tắc vô cùng dựng nên trời đất…',
  angelus: 'Thiên Thần Đức Chúa Trời truyền tin cho Rất Thánh Đức Bà Maria. — Và Đức Bà đã chịu thai bởi phép Đức Chúa Thánh Thần.',
};

/* Các mầu nhiệm Mân Côi, theo ngày trong tuần (0 = Chúa Nhật) */
const MYSTERIES = {
  vui:   { name: 'Năm Sự Vui', list: ['Thiên Thần truyền tin cho Đức Bà', 'Đức Bà đi viếng Bà Thánh Isave', 'Đức Bà sinh Đức Chúa Giêsu nơi hang đá', 'Đức Bà dâng Đức Chúa Giêsu trong đền thánh', 'Đức Bà tìm được Đức Chúa Giêsu trong đền thánh'] },
  sang:  { name: 'Năm Sự Sáng', list: ['Đức Chúa Giêsu chịu phép rửa tại sông Giođan', 'Đức Chúa Giêsu dự tiệc cưới Cana', 'Đức Chúa Giêsu rao giảng Nước Trời và kêu gọi sám hối', 'Đức Chúa Giêsu biến hình trên núi', 'Đức Chúa Giêsu lập Bí tích Thánh Thể'] },
  thuong:{ name: 'Năm Sự Thương', list: ['Đức Chúa Giêsu lo buồn đổ mồ hôi máu', 'Đức Chúa Giêsu chịu đánh đòn', 'Đức Chúa Giêsu chịu đội mão gai', 'Đức Chúa Giêsu vác cây Thánh Giá', 'Đức Chúa Giêsu chịu chết trên cây Thánh Giá'] },
  mung:  { name: 'Năm Sự Mừng', list: ['Đức Chúa Giêsu sống lại', 'Đức Chúa Giêsu lên trời', 'Đức Chúa Thánh Thần hiện xuống', 'Đức Chúa Trời cho Đức Bà lên trời', 'Đức Chúa Trời thưởng Đức Bà trên trời'] },
};
const MYSTERY_BY_DOW = ['mung', 'vui', 'thuong', 'mung', 'sang', 'thuong', 'vui'];

const STATIONS = [
  'Đức Chúa Giêsu bị kết án tử',
  'Đức Chúa Giêsu vác cây Thánh Giá',
  'Đức Chúa Giêsu ngã xuống đất lần thứ nhất',
  'Đức Chúa Giêsu gặp Đức Mẹ',
  'Ông Simon giúp Chúa vác Thánh Giá',
  'Bà Vêrônica trao khăn cho Chúa lau mặt',
  'Đức Chúa Giêsu ngã xuống đất lần thứ hai',
  'Đức Chúa Giêsu gặp các phụ nữ thành Giêrusalem',
  'Đức Chúa Giêsu ngã xuống đất lần thứ ba',
  'Quân dữ lột áo Đức Chúa Giêsu',
  'Quân dữ đóng đinh Đức Chúa Giêsu vào Thánh Giá',
  'Đức Chúa Giêsu chết trên Thánh Giá',
  'Tháo xác Đức Chúa Giêsu xuống khỏi Thánh Giá',
  'Táng xác Đức Chúa Giêsu trong mồ',
];

/* Một vài câu Lời Chúa quen thuộc (trích ngắn). Không phải bài đọc chính thức của ngày. */
const VERSES = {
  advent: [
    ['Hãy dọn đường cho Đức Chúa, sửa lối cho thẳng để Người đi.', 'Mc 1,3'],
    ['Này đây Trinh Nữ sẽ thụ thai và sinh hạ một con trai, người ta sẽ gọi tên con trẻ là Emmanuel.', 'Mt 1,23'],
    ['Anh em hãy tỉnh thức, vì anh em không biết ngày nào Chúa của anh em đến.', 'Mt 24,42'],
  ],
  christmas: [
    ['Ngôi Lời đã trở nên người phàm và cư ngụ giữa chúng ta.', 'Ga 1,14'],
    ['Vinh danh Thiên Chúa trên các tầng trời, bình an dưới thế cho loài người Chúa thương.', 'Lc 2,14'],
  ],
  lent: [
    ['Hãy sám hối và tin vào Tin Mừng.', 'Mc 1,15'],
    ['Người ta sống không chỉ nhờ cơm bánh.', 'Mt 4,4'],
  ],
  easter: [
    ['Người không còn đây nữa, vì Người đã trỗi dậy như Người đã nói.', 'Mt 28,6'],
    ['Bình an cho anh em!', 'Ga 20,19'],
  ],
  ordinary: [
    ['Thiên Chúa yêu thế gian đến nỗi đã ban Con Một.', 'Ga 3,16'],
    ['Phúc cho ai có tâm hồn nghèo khó, vì Nước Trời là của họ.', 'Mt 5,3'],
    ['Anh em hãy yêu thương nhau như Thầy đã yêu thương anh em.', 'Ga 15,12'],
    ['Chúa là mục tử chăn dắt tôi, tôi chẳng thiếu thốn gì.', 'Tv 23,1'],
    ['Thầy là đường, là sự thật và là sự sống.', 'Ga 14,6'],
  ],
};

/* Bài giảng (ý ngắn, do trò chơi viết) */
const HOMILY = {
  advent: ['Mùa Vọng là mùa chờ đợi trong hy vọng.', 'Chúng ta dọn lòng như dọn một máng cỏ nhỏ.', 'Mỗi việc tốt nhỏ hôm nay là một ngọn nến thắp lên.', 'Hãy tỉnh thức: Chúa đến trong những người quanh ta.'],
  christmas: ['Thiên Chúa đến với ta trong dáng hình một Hài Nhi.', 'Niềm vui Giáng Sinh là niềm vui để chia sẻ.', 'Hãy mang bình an về cho gia đình mình.'],
  lent: ['Mùa Chay là mùa trở về.', 'Ăn chay, cầu nguyện và làm việc bác ái.', 'Hãy làm hòa với người mình còn giận.'],
  easter: ['Chúa đã sống lại, Alleluia!', 'Niềm vui Phục Sinh mạnh hơn mọi nỗi buồn.', 'Hãy là chứng nhân của niềm hy vọng.'],
  ordinary: ['Đức tin lớn lên trong những ngày bình thường.', 'Hãy trung thành trong việc nhỏ.', 'Yêu thương bắt đầu từ chính gia đình mình.', 'Cầu nguyện là trò chuyện với Chúa như với một người bạn.'],
};

/* Câu hỏi giáo lý: [câu hỏi, [đáp án...], chỉ số đáp án đúng] */
const QUIZ = [
  ['Hội Thánh Công giáo có mấy Bí tích?', ['5', '7', '10'], 1],
  ['Đàng Thánh Giá có bao nhiêu chặng?', ['12', '14', '15'], 1],
  ['Mỗi chục chuỗi Mân Côi có mấy kinh Kính Mừng?', ['7', '10', '12'], 1],
  ['Mùa Vọng có mấy Chúa Nhật?', ['3', '4', '6'], 1],
  ['Áo lễ Mùa Vọng màu gì?', ['Xanh lá', 'Tím', 'Đỏ'], 1],
  ['Bí tích đầu tiên người Kitô hữu lãnh nhận là gì?', ['Rửa Tội', 'Thêm Sức', 'Hôn Phối'], 0],
  ['Tông đồ nào đã chối Chúa ba lần?', ['Gioan', 'Phêrô', 'Anrê'], 1],
  ['Lễ Giáng Sinh mừng vào ngày nào?', ['24/12', '25/12', '1/1'], 1],
  ['Chúa Giêsu sống lại vào ngày thứ mấy?', ['Thứ hai', 'Thứ ba', 'Thứ bảy'], 1],
  ['Lễ Các Thánh Tử Đạo Việt Nam vào ngày nào?', ['24/11', '8/12', '15/8'], 0],
  ['Kinh Chúa Giêsu dạy các môn đệ là kinh nào?', ['Kinh Lạy Cha', 'Kinh Sáng Danh', 'Kinh Tin Kính'], 0],
  ['Mùa Chay bắt đầu bằng ngày lễ nào?', ['Lễ Lá', 'Thứ Tư Lễ Tro', 'Thứ Năm Tuần Thánh'], 1],
  ['Thánh Giuse là ai trong Thánh Gia?', ['Cha nuôi Chúa Giêsu', 'Ông ngoại Chúa Giêsu', 'Một tông đồ'], 0],
  ['Phải giữ chay bao lâu trước khi rước lễ?', ['15 phút', '1 giờ', '3 giờ'], 1],
  ['Đèn chầu cạnh Nhà Tạm có màu gì?', ['Xanh', 'Đỏ', 'Vàng'], 1],
];

/* Tội để xét mình khi xưng tội (chung chung) */
const EXAMEN = ['Lười cầu nguyện, bỏ lễ', 'Nóng giận, nói lời khó nghe', 'Nói dối', 'Ghen tị, ích kỷ', 'Thiếu bác ái với người nghèo', 'Bất kính cha mẹ'];

/* Lời thoại NPC */
const NPC_LINES = {
  parish: ['Bình an của Chúa!', 'Lễ sáng nay đông quá.', 'Con nhớ tắt chuông điện thoại nha.', 'Ca đoàn tập lúc 3 giờ chiều đó.', 'Hôm nay cha giảng hay ghê.', 'Đi lễ sớm có chỗ ngồi đẹp.', 'Nhớ làm dấu nước thánh khi vào nhà thờ nhé.'],
  old: ['Cụ đi chậm, con đưa cụ vào nhà thờ được không?', 'Ngày xưa cụ đi lễ bằng xe đạp đó con.'],
  kid: ['Hôm nay con được học giáo lý!', 'Con thuộc kinh Lạy Cha rồi!'],
  vendor: ['Nến, chuỗi, sách kinh đây con ơi!'],
  beggar: ['Xin bà con thương giúp…'],
  sister: ['Giờ giáo lý bắt đầu lúc 9 giờ. Con vào lớp nhé!', 'Sơ chúc con một ngày bình an.'],
  sec: ['Văn phòng giáo xứ xin kính chào. Con cần xin lễ hay hỏi việc gì?'],
  priest: ['Chúa chúc lành cho con.', 'Con có khỏe không?', 'Nhớ cầu nguyện cho giáo xứ nhé.'],
  sacristan: ['Ông lo nến, lo chuông cho nhà thờ hơn hai chục năm rồi.', 'Sân có lá thì con phụ ông quét nha.', 'Trước lễ ông phải thắp nến bàn thờ cho kịp.', 'Con mèo ở văn phòng là mèo của ông đó.'],
  gardener: ['Hoa trước tượng Đức Mẹ phải tưới mỗi sáng.', 'Mùa này nắng gắt, cây khát nước lắm.', 'Bồn hoa này mấy bà trong hội Mân Côi trồng đó con.'],
  visitor: ['Nhà thờ ở đây yên tĩnh quá.', 'Lần đầu tôi ghé giáo xứ này.', 'Mấy giờ thì có lễ chiều vậy bạn?', 'Chào bạn!'],
  playkid: ['Đuổi bắt nè!', 'Bạn chạy chậm quá!', 'Học giáo lý xong rồi, chơi thôi!', 'Ê, chờ tui với!'],
  pilgrim: ['Tôi đến xin Đức Mẹ cầu bầu cho mẹ tôi.', 'Xin bình an cho gia đình.', 'Ở đây cầu nguyện thấy lòng nhẹ nhàng.'],
  rosaryGroup: ['Hội Mân Côi lần chuỗi lúc bốn giờ chiều, con lần chung với các bà nha.', 'Mỗi ngày một chuỗi, con ạ.'],
};
const CHANT = ['Kính mừng Maria đầy ơn phúc…', 'Thánh Maria, Đức Mẹ Chúa Trời…', 'Sáng danh Đức Chúa Cha…', 'Lạy Cha chúng con ở trên trời…'];

const NOTICES = [
  'Giờ lễ hằng ngày: 7:00 và 17:30.',
  'Giải tội: 6:20–6:55 và 16:45–17:25 tại tòa giải tội cuối nhà thờ.',
  'Giáo lý: 9:00–10:30 tại nhà giáo lý. Phụ huynh đưa đón đúng giờ.',
  'Ca đoàn Cêcilia tập hát: 15:00–16:30.',
  'Kinh Truyền Tin: chuông đổ lúc 6:00, 12:00 và 18:00.',
  'Giữ thinh lặng và tắt chuông điện thoại trong nhà thờ.',
  'Quỹ bác ái giáo xứ nhận đóng góp tại văn phòng.',
];

const RANKS = [
  [0, 'Người mới đến'], [60, 'Giáo dân'], [180, 'Giáo dân chăm chỉ'], [400, 'Giáo dân sốt sắng'],
  [800, 'Hội viên gương mẫu'], [1500, 'Trụ cột giáo xứ'],
];

const SHOP = [
  { id: 'candle', name: 'Nến khấn', price: 5000, icon: '🕯' },
  { id: 'bread', name: 'Bánh mì', price: 15000, icon: '🥖' },
  { id: 'water', name: 'Nước suối', price: 7000, icon: '💧' },
  { id: 'book', name: 'Sách kinh', price: 30000, icon: '📖' },
];

/* ------------------------------------------------------------------ Lịch phụng vụ */
function easterDate(y) { // thuật toán Meeus/Jones/Butcher
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
    f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
const DAY_MS = 86400000;
function ymd(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function addDays(d, n) { const r = ymd(d); r.setDate(r.getDate() + n); return r; }
function daysBetween(a, b) { return Math.round((ymd(b) - ymd(a)) / DAY_MS); }
function adventStart(y) { // Chúa Nhật thứ 4 trước Giáng Sinh
  const xmas = new Date(y, 11, 25); const dow = xmas.getDay();
  return addDays(xmas, -(dow === 0 ? 7 : dow) - 21);
}
function baptismOfLord(y) { // Chúa Nhật sau 6/1 (gần đúng)
  const j6 = new Date(y, 0, 6); const dow = j6.getDay();
  return addDays(j6, dow === 0 ? 7 : 7 - dow);
}

const COLORS = { tim: '#7b3fa8', trang: '#f4efe6', xanh: '#3f9a4a', do: '#c8352e', hong: '#e88fb4' };
const COLOR_NAME = { tim: 'Tím', trang: 'Trắng', xanh: 'Xanh', do: 'Đỏ', hong: 'Hồng' };
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const DOW_VN = ['Chúa Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

/* Lễ trọng/lễ kính cố định có tác động lên màu áo lễ và Kinh Vinh Danh */
const FIXED_FEASTS = {
  '1-1': ['Lễ Đức Maria Mẹ Thiên Chúa', 'trang'], '2-2': ['Lễ Dâng Chúa Giêsu vào Đền Thánh', 'trang'],
  '3-19': ['Lễ Thánh Giuse', 'trang'], '3-25': ['Lễ Truyền Tin', 'trang'],
  '6-29': ['Lễ Thánh Phêrô và Phaolô', 'do'], '8-15': ['Lễ Đức Mẹ Hồn Xác Lên Trời', 'trang'],
  '11-1': ['Lễ Các Thánh', 'trang'], '11-2': ['Lễ Cầu Hồn', 'tim'],
  '11-24': ['Lễ Các Thánh Tử Đạo Việt Nam', 'do'], '12-8': ['Lễ Đức Mẹ Vô Nhiễm Nguyên Tội', 'trang'],
  '12-25': ['Lễ Chúa Giáng Sinh', 'trang'],
};

function liturgy(date) {
  const d = ymd(date), y = d.getFullYear(), dow = d.getDay();
  const easter = easterDate(y), ash = addDays(easter, -46), pente = addDays(easter, 49);
  const adv = adventStart(y), bapt = baptismOfLord(y);
  let season, color, label, gloria = dow === 0, alleluia = true;
  if (d >= adv && d < new Date(y, 11, 25)) {
    season = 'advent'; color = 'tim';
    const wk = Math.floor(daysBetween(adv, d) / 7) + 1;
    if (wk === 3 && dow === 0) color = 'hong';
    label = 'Tuần ' + ROMAN[wk] + ' Mùa Vọng'; gloria = false;
  } else if (d >= new Date(y, 11, 25) || d <= bapt) {
    season = 'christmas'; color = 'trang'; label = 'Mùa Giáng Sinh'; gloria = true;
  } else if (d >= ash && d < addDays(easter, -3)) {
    season = 'lent'; color = 'tim'; alleluia = false; gloria = false;
    const wk = Math.floor((daysBetween(ash, d) - 4) / 7) + 1;   // Chúa Nhật I Mùa Chay = Lễ Tro + 4 ngày
    if (d < addDays(ash, 4)) label = 'Sau Lễ Tro';
    else if (d >= addDays(easter, -7)) { label = 'Tuần Thánh'; if (dow === 0) color = 'do'; }
    else label = 'Tuần ' + ROMAN[wk] + ' Mùa Chay';
    if (wk === 4 && dow === 0) color = 'hong';
  } else if (d >= addDays(easter, -3) && d < easter) {
    season = 'lent'; color = dow === 5 ? 'do' : 'trang'; alleluia = false; gloria = dow === 4;
    label = ['', '', '', '', 'Thứ Năm Tuần Thánh', 'Thứ Sáu Tuần Thánh', 'Thứ Bảy Tuần Thánh'][dow] || 'Tam Nhật Thánh';
  } else if (d >= easter && d <= pente) {
    season = 'easter'; color = 'trang'; gloria = gloria || d < addDays(easter, 8);
    const wk = Math.floor(daysBetween(easter, d) / 7) + 1;
    label = +d === +pente ? 'Lễ Chúa Thánh Thần Hiện Xuống' : 'Tuần ' + ROMAN[Math.min(wk, 7)] + ' Mùa Phục Sinh';
    if (+d === +pente) color = 'do';
  } else {
    season = 'ordinary'; color = 'xanh'; label = 'Mùa Thường Niên';
  }
  const feast = FIXED_FEASTS[(d.getMonth() + 1) + '-' + d.getDate()];
  let feastName = null;
  if (feast && !(season === 'lent' && label.indexOf('Tuần Thánh') >= 0)) {
    feastName = feast[0]; color = feast[1]; gloria = feast[1] !== 'tim';
  }
  if (+d === +easter) { feastName = 'Đại Lễ Phục Sinh'; color = 'trang'; gloria = true; }
  return { season, color, label, feastName, gloria, alleluia, dow, sunday: dow === 0 || !!feastName,
    hex: COLORS[color], colorName: COLOR_NAME[color] };
}

function fmtMoney(n) { return n.toLocaleString('vi-VN') + '₫'; }
function fmtDate(d) { return DOW_VN[d.getDay()] + ', ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
