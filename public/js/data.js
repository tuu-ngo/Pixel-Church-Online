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
  { id: 'candle', name: 'Nến khấn', price: 5, icon: '🕯' },
  { id: 'bread', name: 'Bánh mì', price: 15, icon: '🥖' },
  { id: 'water', name: 'Nước suối', price: 7, icon: '💧' },
  { id: 'book', name: 'Sách kinh', price: 30, icon: '📖' },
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

/* ------------------------------------------------------------------ Lễ hội Giáng Sinh
   Game luôn ở trong lễ hội Giáng Sinh: phụng vụ Giáng Sinh, chợ mở cả ngày lẫn đêm,
   sân khấu chạy chương trình nối tiếp theo giây thật (dùng chung đồng hồ khi chơi online). */
function festLit(date) {
  const l = liturgy(new Date(ymd(date).getFullYear(), 11, 25));
  return Object.assign({}, l, { label: 'Lễ hội Giáng Sinh' });
}
const SHOW_CYCLE = 540;
const SHOW = [
  { id: 'intro', s: 0, e: 20, name: 'Dẫn chương trình chào khán giả' },
  { id: 'play', s: 20, e: 170, name: 'Diễn nguyện Giáng Sinh của thiếu nhi' },
  { id: 'rest', s: 170, e: 195, name: 'Giải lao' },
  { id: 'carol', s: 195, e: 375, name: 'Ca đoàn Cêcilia hát thánh ca' },
  { id: 'draw', s: 375, e: 425, name: 'Bốc thăm may mắn' },
  { id: 'dance', s: 425, e: 510, name: 'Thiếu nhi múa «Jingle Bells»' },
  { id: 'rest', s: 510, e: 540, name: 'Giải lao' },
];
function showAt(sec) {
  const t = ((sec % SHOW_CYCLE) + SHOW_CYCLE) % SHOW_CYCLE, i = SHOW.findIndex(p => t >= p.s && t < p.e);
  const cur = SHOW[i], nx = SHOW.slice(i + 1).concat(SHOW).find(p => p.id !== 'rest');
  return { t, cur, p: (t - cur.s) / (cur.e - cur.s), left: cur.e - t, next: nx, cycle: Math.floor(sec / SHOW_CYCLE) };
}

/* Món bán ở chợ. food: năng lượng; drink: là đồ uống; peace: bình an; give: tặng được cho các em Mái ấm;
   use: cách dùng trong túi đồ (hold, wear, ring, shake, rosary, card, hang, creche, photo) */
const XITEMS = {
  // ăn
  chestnut: { name: 'Hạt dẻ rang', icon: '🌰', price: 20, food: 25 },
  potato: { name: 'Khoai lang nướng', icon: '🍠', price: 15, food: 20 },
  corn: { name: 'Bắp nướng mỡ hành', icon: '🌽', price: 15, food: 20 },
  sausage: { name: 'Xúc xích nướng', icon: '🌭', price: 20, food: 25 },
  banhtrang: { name: 'Bánh tráng nướng', icon: '🍕', price: 20, food: 25 },
  bao: { name: 'Bánh bao nóng', icon: '🥟', price: 15, food: 30 },
  xoi: { name: 'Xôi gà', icon: '🍙', price: 25, food: 40 },
  soup: { name: 'Súp cua', icon: '🥣', price: 20, food: 25, peace: 1 },
  banhcanh: { name: 'Bánh canh chả cá', icon: '🍜', price: 35, food: 45 },
  crepe: { name: 'Bánh crepe sô-cô-la', icon: '🥞', price: 30, food: 25, peace: 2 },
  waffle: { name: 'Bánh waffle mật ong', icon: '🧇', price: 25, food: 25 },
  cane: { name: 'Kẹo gậy Giáng Sinh', icon: '🍭', price: 10, food: 5, give: true },
  cotton: { name: 'Kẹo bông gòn', icon: '🍥', price: 15, food: 8, peace: 2, give: true },
  popcorn: { name: 'Bỏng ngô bơ', icon: '🍿', price: 20, food: 15 },
  buche: { name: 'Bánh khúc cây Giáng Sinh', icon: '🍰', price: 35, food: 35, peace: 4 },
  gingerman: { name: 'Bánh quy người gừng', icon: '🍪', price: 12, food: 10, give: true },
  garlicbread: { name: 'Bánh mì bơ tỏi', icon: '🥖', price: 15, food: 40 },
  fishball: { name: 'Cá viên chiên', icon: '🍢', price: 15, food: 20 },
  flan: { name: 'Bánh flan', icon: '🍮', price: 12, food: 12, peace: 1 },
  che: { name: 'Chè ba màu', icon: '🍧', price: 15, food: 15 },
  fruit: { name: 'Ly trái cây dầm', icon: '🍓', price: 25, food: 18, peace: 1 },
  icecream: { name: 'Kem que', icon: '🍦', price: 10, food: 8, peace: 1 },
  candy: { name: 'Kẹo Giáng Sinh', icon: '🍬', price: 0, food: 5, give: true },
  // uống
  cocoa: { name: 'Ca cao nóng', icon: '☕', price: 20, food: 20, peace: 3, drink: true },
  ginger: { name: 'Trà gừng', icon: '🍵', price: 15, food: 15, peace: 2, drink: true },
  soy: { name: 'Sữa đậu nành nóng', icon: '🥛', price: 10, food: 15, drink: true },
  milktea: { name: 'Trà sữa trân châu', icon: '🧋', price: 30, food: 20, peace: 2, drink: true },
  peachtea: { name: 'Trà đào cam sả', icon: '🍹', price: 30, food: 15, peace: 2, drink: true },
  sugarcane: { name: 'Nước mía', icon: '🥤', price: 12, food: 15, drink: true },
  orange: { name: 'Nước cam vắt', icon: '🍊', price: 20, food: 15, drink: true },
  // đồ vật
  orn: { name: 'Quả châu', icon: '🔴', price: 10, use: 'hang', desc: 'treo lên cây thông giữa chợ' },
  star: { name: 'Đèn ngôi sao', icon: '⭐', price: 45, use: 'hold', desc: 'cầm đi chơi tối hoặc treo lên cây thông' },
  paperlantern: { name: 'Lồng đèn giấy đỏ', icon: '🏮', price: 35, use: 'hold', desc: 'cầm trên tay, sáng khi trời tối' },
  balloon: { name: 'Bóng bay', icon: '🎈', price: 15, use: 'hold', give: true, desc: 'cầm trên tay hoặc tặng các em' },
  hat: { name: 'Mũ ông già Noel', icon: '🎅', price: 25, use: 'wear', desc: 'đội lên đầu cho có không khí' },
  jbell: { name: 'Chuông leng keng', icon: '🔔', price: 20, use: 'ring', desc: 'lắc nghe vui tai' },
  globe: { name: 'Quả cầu tuyết', icon: '🔮', price: 60, use: 'shake', desc: 'lắc lên xem tuyết rơi quanh hang đá nhỏ' },
  musicbox: { name: 'Hộp nhạc Giáng Sinh', icon: '🎶', price: 90, use: 'music', desc: 'mở nắp nghe «Jingle Bells»' },
  card: { name: 'Thiệp Giáng Sinh', icon: '💌', price: 10, use: 'card', desc: 'viết lời chúc gửi gia đình' },
  scarf: { name: 'Khăn len', icon: '🧣', price: 60, give: true, desc: 'quà ấm áp cho người nghèo' },
  mitten: { name: 'Găng tay len', icon: '🧤', price: 40, give: true, desc: 'các bà hội Mân Côi đan' },
  teddy: { name: 'Gấu bông', icon: '🧸', price: 70, give: true, desc: 'món quà các em nhỏ thích nhất' },
  train: { name: 'Tàu hỏa gỗ', icon: '🚂', price: 80, give: true, desc: 'đồ chơi gỗ thủ công' },
  candle2: { name: 'Nến thơm quế', icon: '🕯', price: 40, desc: 'mùi quế và cam, thơm cả nhà' },
  poinsettia: { name: 'Chậu hoa trạng nguyên', icon: '🌺', price: 50, desc: 'loài hoa của mùa Giáng Sinh' },
  doorwreath: { name: 'Vòng hoa treo cửa', icon: '🎍', price: 55, desc: 'treo cửa nhà đón Giáng Sinh' },
  gift: { name: 'Túi quà bác ái', icon: '🎁', price: 30, charity: 3, give: true, desc: 'tặng các em Mái ấm hoặc ông lão ở cổng' },
  lamb: { name: 'Tượng chiên nhỏ', icon: '🐑', price: 25, use: 'creche', desc: 'đặt vào hang đá Giáng Sinh trước nhà thờ' },
  crecheset: { name: 'Bộ hang đá mini', icon: '🛖', price: 120, desc: 'mang về bày ở nhà' },
  kidsbible: { name: 'Sách Kinh Thánh thiếu nhi', icon: '📕', price: 65, give: true, desc: 'truyện tranh Kinh Thánh cho các em' },
  rosary: { name: 'Tràng hạt gỗ', icon: '📿', price: 30, use: 'rosary', desc: 'lần chuỗi Mân Côi' },
  holycard: { name: 'Ảnh thánh Giáng Sinh', icon: '🖼', price: 5, desc: 'ảnh Đức Mẹ bồng Chúa Hài Đồng' },
  photo: { name: 'Ảnh kỷ niệm lễ hội', icon: '📸', price: 20, use: 'photo', desc: 'tấm ảnh chụp ở góc ảnh Giáng Sinh' },
  // món chợ Giáng Sinh châu Âu
  pretzel: { name: 'Bánh xoắn Pretzel', icon: '🥨', price: 20, food: 25 },
  raclette: { name: 'Phô mai nướng Raclette', icon: '🧀', price: 45, food: 40, peace: 1 },
  flammkuchen: { name: 'Bánh nướng Flammkuchen', icon: '🍕', price: 40, food: 40 },
  reibekuchen: { name: 'Bánh khoai chiên sốt táo', icon: '🥔', price: 25, food: 30 },
  langos: { name: 'Bánh chiên Lángos', icon: '🫓', price: 30, food: 35 },
  mushroom: { name: 'Nấm xào bơ tỏi', icon: '🍄', price: 30, food: 25 },
  spaetzle: { name: 'Mì Spätzle phô mai', icon: '🍝', price: 40, food: 45 },
  almonds: { name: 'Hạnh nhân rang đường', icon: '🥜', price: 25, food: 15, give: true },
  trdelnik: { name: 'Bánh ống quế Trdelník', icon: '🥐', price: 35, food: 25, peace: 1 },
  lebkuchen: { name: 'Bánh tim gừng Lebkuchen', icon: '🍪', price: 20, food: 10, give: true, peace: 1 },
  stollen: { name: 'Bánh Stollen', icon: '🍞', price: 50, food: 30, peace: 2 },
  marzipan: { name: 'Kẹo hạnh nhân Marzipan', icon: '🐷', price: 20, food: 8, give: true },
  chocofruit: { name: 'Dâu nhúng sô-cô-la', icon: '🍓', price: 25, food: 12, peace: 1 },
  poffertjes: { name: 'Bánh Poffertjes', icon: '🥞', price: 30, food: 20 },
  churros: { name: 'Churros', icon: '🥖', price: 25, food: 18 },
  macaron: { name: 'Bánh macaron', icon: '🍬', price: 30, food: 10, give: true },
  berliner: { name: 'Bánh Berliner nhân mứt', icon: '🍩', price: 20, food: 18 },
  strudel: { name: 'Bánh táo Strudel', icon: '🥧', price: 35, food: 25, peace: 1 },
  cookies: { name: 'Bánh quy bơ Giáng Sinh', icon: '🍪', price: 30, food: 12, give: true },
  punch: { name: 'Punch trái cây nóng', icon: '🍷', price: 30, food: 15, peace: 3, drink: true },
  applecider: { name: 'Nước táo quế nóng', icon: '🍎', price: 25, food: 15, peace: 2, drink: true },
  whitechoc: { name: 'Sô-cô-la trắng nóng', icon: '☕', price: 30, food: 20, peace: 2, drink: true },
  coffee: { name: 'Cà phê sữa nóng', icon: '☕', price: 25, food: 10, peace: 1, drink: true },
  herbtea: { name: 'Trà thảo mộc mật ong', icon: '🫖', price: 25, food: 10, peace: 3, drink: true },
  honey: { name: 'Hũ mật ong rừng', icon: '🍯', price: 70, give: true, desc: 'mật ong của các bác nuôi ong trong giáo xứ' },
  jam: { name: 'Hũ mứt dâu', icon: '🍓', price: 45, give: true, desc: 'mứt nhà làm, quà biếu ông bà' },
  glassbird: { name: 'Chim thủy tinh treo cây', icon: '🐦', price: 35, use: 'hang', desc: 'kẹp lên cành cây thông giữa chợ' },
  strawstar: { name: 'Ngôi sao rơm', icon: '✴', price: 15, use: 'hang', desc: 'sao rơm buộc chỉ đỏ, treo cây thông' },
  beanie: { name: 'Mũ len chóp bông', icon: '🧶', price: 55, give: true, desc: 'mũ len đan tay cho mùa đông' },
  slippers: { name: 'Dép len đi trong nhà', icon: '🥿', price: 65, give: true, desc: 'ấm chân đêm Giáng Sinh' },
  nutcracker: { name: 'Lính kẹp hạt dẻ', icon: '💂', price: 95, give: true, desc: 'tượng gỗ sơn tay, gác cửa nhà đón Giáng Sinh' },
  smoker: { name: 'Tượng ông khói', icon: '🧔', price: 85, desc: 'tượng gỗ đốt nhang thơm, khói bay ra từ tẩu' },
  minipyramid: { name: 'Tháp quay Giáng Sinh mini', icon: '🎠', price: 150, desc: 'thắp nến lên là cánh quạt quay, tượng hang đá chạy vòng' },
  candlearch: { name: 'Đèn vòm nến', icon: '🕯', price: 120, desc: 'vòm gỗ đặt bên cửa sổ, sáng như ánh nến' },
  cuckoo: { name: 'Đồng hồ chim cúc cu', icon: '🕰', price: 180, desc: 'mỗi giờ chú chim nhỏ lại ló ra chào' },
  doll: { name: 'Búp bê vải', icon: '🪆', price: 60, give: true, desc: 'búp bê khâu tay, váy hoa' },
  puppet: { name: 'Con rối gỗ', icon: '🎎', price: 70, give: true, desc: 'kéo dây là con rối nhảy múa' },
  rockhorse: { name: 'Ngựa gỗ bập bênh mini', icon: '🐴', price: 90, give: true, desc: 'đồ chơi gỗ cho các bé' },
  spintop: { name: 'Con quay gỗ', icon: '🌀', price: 15, give: true, desc: 'quay tít trên mặt bàn' },
  stocking: { name: 'Bít tất đựng quà', icon: '🧦', price: 30, give: true, desc: 'treo đầu giường chờ quà Giáng Sinh' },
  angel: { name: 'Thiên thần gỗ', icon: '👼', price: 55, desc: 'thiên thần cầm nến, đặt cạnh hang đá ở nhà' },
  adventcal: { name: 'Lịch Mùa Vọng', icon: '📅', price: 45, desc: 'mỗi ngày mở một ô cửa, đếm ngày chờ Chúa đến' },
  adventwreath: { name: 'Vòng hoa Mùa Vọng', icon: '🕯', price: 85, desc: 'bốn cây nến cho bốn tuần Mùa Vọng' },
  holly: { name: 'Cành nhựa ruồi', icon: '🌿', price: 20, desc: 'lá xanh quả đỏ, cắm bình trang trí' },
  minitree: { name: 'Cây thông mini trong chậu', icon: '🌲', price: 80, desc: 'cây thông nhỏ để bàn' },
  beeswax: { name: 'Nến sáp ong', icon: '🕯', price: 40, desc: 'cháy lâu, thơm mùi mật' },
  soap: { name: 'Xà phòng thủ công', icon: '🧼', price: 30, give: true, desc: 'mùi oải hương và quế' },
  mug: { name: 'Cốc gốm Giáng Sinh', icon: '☕', price: 50, give: true, desc: 'cốc gốm vẽ cây thông' },
  cookiecutter: { name: 'Khuôn cắt bánh quy', icon: '⭐', price: 25, desc: 'bộ khuôn ngôi sao, cây thông' },
  bratapfel: { name: 'Táo nướng quế', icon: '🍎', price: 30, food: 20, peace: 2 },
  kaiserschmarrn: { name: 'Bánh Kaiserschmarrn mứt mận', icon: '🥞', price: 40, food: 35 },
  oliebollen: { name: 'Bánh rán Oliebollen', icon: '🍩', price: 25, food: 20 },
  panettone: { name: 'Bánh Panettone', icon: '🍞', price: 60, food: 30, give: true },
  nougat: { name: 'Kẹo nougat hạnh nhân', icon: '🍬', price: 25, food: 8, give: true },
  fondue: { name: 'Fondue sô-cô-la trái cây', icon: '🍫', price: 45, food: 20, peace: 2 },
  eggnog: { name: 'Sữa trứng nóng', icon: '🥛', price: 30, food: 18, peace: 2, drink: true },
  ironlantern: { name: 'Đèn lồng sắt', icon: '🏮', price: 75, desc: 'đèn lồng sắt rèn, đặt nến bên trong' },
  snowmanplush: { name: 'Người tuyết nhồi bông', icon: '⛄', price: 50, give: true, desc: 'người tuyết mềm mại cho các bé' },
  reindeer: { name: 'Tuần lộc nhồi bông', icon: '🦌', price: 60, give: true, desc: 'tuần lộc mũi đỏ' },
  earmuffs: { name: 'Bịt tai lông', icon: '🎧', price: 45, give: true, desc: 'giữ ấm tai những đêm gió lạnh' },
  pinecone: { name: 'Quả thông trang trí', icon: '🌰', price: 10, use: 'hang', desc: 'phủ nhũ trắng, treo cây thông' },
  puzzle: { name: 'Tranh ghép gỗ', icon: '🧩', price: 40, give: true, desc: 'tranh ghép hang đá Bêlem' },
  pierogi: { name: 'Bánh Pierogi nhân khoai', icon: '🥟', price: 35, food: 35 },
  candyapple: { name: 'Táo bọc đường đỏ', icon: '🍎', price: 20, food: 10, give: true },
  ginghouse: { name: 'Nhà bánh gừng mini', icon: '🏠', price: 80, give: true, desc: 'ngôi nhà bánh gừng phủ kem, quà cho cả nhà' },
  storybook: { name: 'Sách truyện Giáng Sinh', icon: '📗', price: 55, give: true, desc: 'truyện kể đêm Chúa sinh ra ở Bêlem' },
};
/* Mỗi gian hàng bán đúng một món, không trùng nhau. [món, màu, có khói bếp]
   Thứ tự khớp vị trí trong world.js (KIOSKS): 4 dãy phía bắc (mỗi dãy 20 gian), dãy y30, dãy y50 tây/đông, dãy y57.
   Hai gian không bán hàng: ném vòng (ring) và ban tổ chức (info). */
const STALLS = [
  // dãy 1 — món nóng
  ['chestnut', '#c8352e', 1], ['corn', '#e8a030', 1], ['sausage', '#a8392e', 1], ['banhtrang', '#d88a3a', 1], ['bao', '#5c8fd6', 1],
  ['xoi', '#3f9a4a', 1], ['soup', '#2f6aa8', 1], ['fishball', '#c8652a', 1], ['garlicbread', '#8a5a32', 0], ['banhcanh', '#2f8a9a', 1], ['potato', '#7b3fa8', 1], ['pretzel', '#a8733f', 0], ['raclette', '#e8b83a', 1],
  ['flammkuchen', '#c8352e', 1], ['reibekuchen', '#3f7a3a', 1], ['langos', '#d88a3a', 1], ['mushroom', '#8a5a32', 1], ['spaetzle', '#2f5aa8', 1], ['almonds', '#a8262c', 1], ['trdelnik', '#c8652a', 1],
  // dãy 2 — bánh kẹo
  ['crepe', '#e88fb4', 0], ['waffle', '#e8a030', 0], ['cane', '#c8352e', 0], ['cotton', '#d870a8', 0], ['popcorn', '#e8c45a', 0],
  ['buche', '#6e4a2c', 0], ['gingerman', '#a8733f', 0], ['lebkuchen', '#a8262c', 0], ['stollen', '#3f7a3a', 0], ['marzipan', '#e88fb4', 0], ['chocofruit', '#6e3a28', 0], ['poffertjes', '#2f6aa8', 0], ['churros', '#c8652a', 0],
  ['macaron', '#b06ad8', 0], ['berliner', '#c8352e', 0], ['strudel', '#8a5a32', 0], ['cookies', '#3f9a4a', 0], ['flan', '#e8b83a', 0], ['che', '#3f9a8a', 0], ['icecream', '#5cb8d6', 0],
  // dãy 3 — đồ uống và đồ trang trí
  ['cocoa', '#3f7a3a', 1], ['ginger', '#a8733f', 1], ['milktea', '#9a6ad8', 0], ['peachtea', '#e8803a', 0], ['sugarcane', '#4aa84a', 0],
  ['soy', '#5c8fd6', 1], ['orange', '#e8803a', 0], ['punch', '#a8262c', 1], ['applecider', '#c8652a', 1], ['whitechoc', '#8a5a32', 1], ['coffee', '#5a3a24', 1], ['herbtea', '#3f9a4a', 1], ['fruit', '#e86a3a', 0],
  ['honey', '#e8a030', 0], ['jam', '#c8352e', 0], ['orn', '#a8262c', 0], ['glassbird', '#2f6aa8', 0], ['star', '#c8a020', 0], ['strawstar', '#c8a040', 0], ['paperlantern', '#c8352e', 0],
  // dãy 4 — quà thủ công
  ['hat', '#a8262c', 0], ['beanie', '#2f5aa8', 0], ['scarf', '#7b3fa8', 0], ['mitten', '#c8352e', 0], ['slippers', '#a8262c', 0],
  ['jbell', '#3f7a3a', 0], ['globe', '#2f5aa8', 0], ['musicbox', '#6e3a98', 0], ['nutcracker', '#a8262c', 0], ['smoker', '#3f7a3a', 0], ['minipyramid', '#c8a020', 0], ['candlearch', '#8a5a32', 0], ['cuckoo', '#6e4a2c', 0],
  ['teddy', '#8a5a32', 0], ['doll', '#e88fb4', 0], ['puppet', '#2f6aa8', 0], ['train', '#a8262c', 0], ['rockhorse', '#c8652a', 0], ['spintop', '#e8a030', 0], ['stocking', '#c8352e', 0],
  // dãy y30 — thiệp, hang đá, góc ảnh, ném vòng, ban tổ chức
  ['card', '#5c8fd6', 0], ['info', '#2f6aa8', 0], ['photo', '#e88a2a', 0], ['ring', '#c8a020', 0], ['lamb', '#6e5a8a', 0], ['crecheset', '#8a5a32', 0], ['rosary', '#8a3a2a', 0], ['holycard', '#2f5aa8', 0],
  // dãy y50 phía tây
  ['gift', '#d86a9a', 0], ['kidsbible', '#a8262c', 0], ['angel', '#c8a020', 0], ['adventcal', '#3f7a3a', 0],
  // dãy y50 phía đông
  ['adventwreath', '#6e3a98', 0], ['doorwreath', '#3f7a3a', 0], ['poinsettia', '#3f9a4a', 0], ['holly', '#2f6a3a', 0], ['minitree', '#3f7a3a', 0],
  // dãy y57 phía đông
  ['candle2', '#c8652a', 0], ['beeswax', '#e8a030', 0], ['soap', '#9a6ad8', 0], ['mug', '#c8352e', 0], ['cookiecutter', '#8a8e98', 0], ['balloon', '#3a8ad8', 0],
  // dãy y30 phía tây
  ['bratapfel', '#a8262c', 1], ['kaiserschmarrn', '#8a5a32', 1], ['oliebollen', '#e8a030', 1], ['panettone', '#2f5aa8', 0], ['nougat', '#9a6ad8', 0],
  // dãy y57 phía tây
  ['fondue', '#6e3a28', 1], ['eggnog', '#e8b83a', 1], ['ironlantern', '#4a4e58', 0],
  // dãy y57 hai bên tháp quay
  ['snowmanplush', '#5cb8d6', 0], ['reindeer', '#8a5a32', 0], ['earmuffs', '#d870a8', 0], ['pinecone', '#6e4426', 0], ['puzzle', '#3f9a4a', 0],
  // hai gian mỗi bên tháp quay
  ['pierogi', '#c8652a', 1], ['candyapple', '#c8352e', 0], ['ginghouse', '#a8733f', 0], ['storybook', '#3f7a3a', 0],
];
const XSHOPS = {};
for (const [id, c, smoke] of STALLS) {
  if (id === 'info') XSHOPS[id] = { title: 'Ban tổ chức lễ hội', info: true, emb: 'info', c };
  else if (id === 'ring') XSHOPS[id] = { title: 'Ném vòng trúng thưởng', game: true, emb: 'ring', c, price: 10 };
  else XSHOPS[id] = { title: XITEMS[id].name, items: [id], emb: id, c, smoke: !!smoke, donate: id === 'gift', price: XITEMS[id].price };
}
const XVENDOR_NAMES = ['Cô Hạnh', 'Chú Tám', 'Chị Ngọc', 'Bà Ba', 'Cô Tư', 'Anh Phúc', 'Chị Mơ', 'Bác Hòa', 'Anh Bin', 'Cô Thu', 'Chị Út', 'Anh Khoa', 'Chị Vy', 'Chú Hùng', 'Bà Năm', 'Cô Duyên',
  'Chị Lan', 'Ông Sáu', 'Bà Kim', 'Chú Lực', 'Anh Tí', 'Chị Thảo', 'Cô Liên', 'Anh Quân', 'Bác Sáu', 'Ông Bảy', 'Chị Hiền', 'Cô Mai', 'Anh Duy', 'Chú Bảo', 'Chị Hằng', 'Cô Nga', 'Anh Tuấn', 'Chị Trâm', 'Bà Tám',
  'Chú Long', 'Cô Yến', 'Anh Sơn', 'Chị Nhung', 'Bác Ninh', 'Cô Hoa', 'Anh Lâm', 'Chị Thu', 'Chú Vinh', 'Cô Diệp', 'Anh Hải', 'Chị My', 'Bà Sáu',
  'Cô Loan', 'Chú Thành', 'Chị Xuân', 'Anh Đức', 'Bà Chín', 'Cô Phượng', 'Chú Định', 'Chị Ánh', 'Anh Hưng', 'Bác Tư', 'Cô Hương', 'Anh Kiên', 'Chị Bích', 'Ông Hai', 'Cô Trinh', 'Chú Tâm',
  'Chị Oanh', 'Anh Lộc', 'Bà Mười', 'Cô Thanh', 'Chú Phát', 'Chị Ngân', 'Anh Toản', 'Cô Kiều', 'Bác Lành', 'Chị Huyền', 'Anh Khải', 'Cô Thắm', 'Chú Nhân', 'Chị Quế', 'Anh Thịnh', 'Bà Hai',
  'Cô Lụa', 'Chú Sang', 'Chị Mến', 'Anh Vũ', 'Cô Gấm', 'Chú Lợi', 'Chị Tuyết', 'Anh Phong', 'Bà Út', 'Cô Thoa', 'Chú Khánh', 'Chị Dung', 'Anh Trí', 'Cô Ngà', 'Ông Tư', 'Chị Hoài', 'Anh Bảo', 'Cô Sương', 'Chú Đạt',
  'Cô Nhàn', 'Chú Hiếu', 'Chị Yên', 'Anh Thông', 'Bà Lý', 'Cô Ly', 'Chú Mạnh', 'Chị Tâm', 'Anh Nghĩa', 'Bác Hạnh', 'Cô Vân', 'Anh Cường', 'Chị Thủy', 'Ông Năm', 'Cô Hồng', 'Chú Toàn', 'Chị Na'];
const XM_LINES = {
  food: ['Nóng hổi đây, ăn thử đi con!', 'Mới ra lò, thơm lắm!', 'Lễ hội mà, ăn cho vui!', 'Mua hai tặng thêm nụ cười nha!'],
  drink: ['Ly ca cao nóng cho ấm bụng nè!', 'Mát lạnh đây, uống không con?', 'Uống một ly rồi đi xem văn nghệ nha.'],
  goods: ['Quà Giáng Sinh đẹp lắm, xem thử đi con!', 'Đồ làm tay hết đó.', 'Mua về tặng người thân là hết ý.', 'Lựa thoải mái nha!'],
  charity: ['Tiền bán hàng ở đây gửi tặng các gia đình khó khăn dịp Giáng Sinh.', 'Một túi quà nhỏ, một niềm vui lớn.'],
  info: ['Sân khấu có chương trình suốt ngày, xem lịch ở đây nha.', 'Chúc con một mùa Giáng Sinh an lành!'],
  game: ['Ném trúng ba vòng là có gấu bông!', 'Thử vận may không con?'],
  photo: ['Đứng vào khung ảnh, cười lên nào!', 'Chụp một tấm kỷ niệm lễ hội nha!'],
  shopper: ['Chợ năm nay vui quá!', 'Mua cho con bé cái đèn ngôi sao.', 'Cây thông to ghê!', 'Ly ca cao này ngon thật.', 'Đông vui ghê!', 'Đi xem văn nghệ không?', 'Bánh tráng nướng ngon dữ!', 'Để mua cái mũ Noel đã.', 'Mừng Chúa Giáng Sinh!', 'Ủa, hết kẹo bông rồi hả?'],
  santa: ['Ho ho ho! Chúc con Giáng Sinh an lành!', 'Con có ngoan không nào?', 'Nhớ đi lễ Giáng Sinh nha con!'],
  homekid: ['Con chào cô chú ạ!', 'Cây thông đẹp quá!', 'Tụi con ở Mái ấm Hoa Hồng.'],
  anna: ['Sơ dẫn các em Mái ấm ra chợ chơi Giáng Sinh.', 'Các em vui lắm khi được quan tâm.'],
  mc: ['Mọi người ơi, lại gần sân khấu nào!', 'Chúc cả giáo xứ một mùa Giáng Sinh thánh thiện!'],
  carol: ['♪', '♪ ♫', 'Gloria!'],
  teacher: ['Gấp năm cánh sao cho đều tay nha.', 'Dán giấy kiếng thật khéo, đèn mới sáng đẹp.'],
  busker: ['♪ Jingle bells, jingle bells… ♪', '♪ ♫', 'Cảm ơn cả nhà!'],
  balloonman: ['Bóng bay đây! Bóng bay đây!', 'Mua bóng cho bé đi anh chị ơi!'],
};
function shopLines(kind) { const d = XITEMS[kind]; return kind === 'ring' ? XM_LINES.game : XM_LINES[kind] || (!d ? XM_LINES.goods : d.drink ? XM_LINES.drink : d.food ? XM_LINES.food : XM_LINES.goods); }

/* KHU TRÒ CHƠI (phía đông chợ): chơi miễn phí, thưởng đồng vàng theo điểm (tối đa max mỗi lượt).
   Thứ tự = vị trí gian trong world.js (3 cột × 4 hàng, đọc từ trái sang phải, trên xuống dưới). */
const ARCADE = [
  { id: 'catch', name: 'Bắt quà Giáng Sinh', short: 'BẮT QUÀ', icon: 'gift', c: '#c8352e', max: 15,
    desc: 'Hứng quà rơi từ xe tuần lộc, tránh cục than đen. Ngôi sao vàng được 3 điểm.', hint: '<span class="key">←</span><span class="key">→</span> / A D / kéo chuột' },
  { id: 'whack', name: 'Gõ người tuyết', short: 'GÕ TUYẾT', icon: 'snowmanplush', c: '#2f7ab0', max: 15,
    desc: 'Người tuyết nhô lên khỏi đống tuyết: gõ thật nhanh. Đừng gõ nhầm ông già Noel!', hint: 'Q W E / A S D / Z X C, phím số 1–9 hoặc bấm chuột' },
  { id: 'memory', name: 'Lật thẻ trí nhớ', short: 'LẬT THẺ', icon: 'card', c: '#7a4fc0', max: 15,
    desc: 'Lật hai thẻ giống nhau thành một cặp. Xong càng nhanh, thưởng càng nhiều.', hint: '<span class="key">←↑↓→</span> chọn, <span class="key">Space</span> lật / bấm chuột' },
  { id: 'snowball', name: 'Ném tuyết trúng đích', short: 'NÉM TUYẾT', icon: 'gingerman', c: '#3f9a4a', max: 15,
    desc: 'Người bánh gừng nhô lên sau hàng rào: ngắm và ném. Chim cổ đỏ bay ngang được 3 điểm.', hint: '<span class="key">←↑↓→</span> ngắm, <span class="key">Space</span> ném / bấm chuột' },
  { id: 'runner', name: 'Tuần lộc vượt rào', short: 'TUẦN LỘC', icon: 'reindeer', c: '#a8703e', max: 15,
    desc: 'Tuần lộc chạy mỗi lúc một nhanh: nhảy qua người tuyết và hàng rào, ăn đồng vàng trên không.', hint: '<span class="key">Space</span> / <span class="key">↑</span> / bấm để nhảy (giữ lâu nhảy cao)' },
  { id: 'stack', name: 'Xếp tháp hộp quà', short: 'XẾP QUÀ', icon: 'puzzle', c: '#e08a2a', max: 15,
    desc: 'Thả hộp quà cho chồng khít lên nhau. Phần thừa bị cắt bỏ, thả trúng khít được thưởng thêm.', hint: '<span class="key">Space</span> / bấm để thả' },
  { id: 'simon', name: 'Chuông nhớ nhạc', short: 'CHUÔNG', icon: 'jbell', c: '#b8902a', max: 15,
    desc: 'Nghe bốn quả chuông rung theo thứ tự rồi rung lại y như thế. Mỗi lượt dài thêm một nốt.', hint: 'D F J K / <span class="key">←↑↓→</span> / bấm vào chuông' },
  { id: 'fish', name: 'Câu cá trên băng', short: 'CÂU CÁ', icon: 'fishgame', c: '#2a6a8a', max: 15,
    desc: 'Chờ phao chìm thì giật cần, rồi giữ để kéo: giữ dây căng trong vùng xanh, đừng để đứt.', hint: '<span class="key">Space</span> giật cần, giữ <span class="key">Space</span> / chuột để kéo' },
  { id: 'sled', name: 'Xe trượt né cây', short: 'XE TRƯỢT', icon: 'minitree', c: '#2c6a3a', max: 15,
    desc: 'Lao xuống dốc tuyết: né cây thông và tảng đá, nhặt đồng vàng và hộp quà.', hint: '<span class="key">←</span><span class="key">→</span> / A D / kéo chuột' },
  { id: 'chimney', name: 'Thả quà ống khói', short: 'ỐNG KHÓI', icon: 'stocking', c: '#8a2a3a', max: 15,
    desc: 'Xe tuần lộc bay qua mái nhà: canh thả quà rơi đúng vào ống khói. Có 12 hộp quà.', hint: '<span class="key">Space</span> / bấm để thả quà' },
];
const ARCADE_CAP = 150;   // mỗi ngày: thưởng đủ tới mức này, quá mức chỉ còn 1/3

function fmtMoney(n) { return n.toLocaleString('vi-VN') + ' đồng vàng'; }   // tiền trong game là đồng vàng, không dùng tiền thật
function fmtDate(d) { return DOW_VN[d.getDay()] + ', ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
