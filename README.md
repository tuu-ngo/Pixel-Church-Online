# ✝ Đi Lễ — game nhà thờ online đồ họa pixel

Một ngày ở **Giáo Xứ Bình An**: đến nhà thờ đúng giờ, tham dự Thánh Lễ theo đúng nghi thức (đứng, ngồi, quỳ, thưa lời đáp), xưng tội, lần chuỗi, đi Đàng Thánh Giá, học giáo lý, tập hát ca đoàn và làm việc bác ái. Có thể chơi một mình hoặc cùng mọi người trong một "giáo xứ" online.

Đồ họa top-down, độ phân giải trong 400×225 phóng to kiểu pixel, font VT323. Nhân vật 16×27 pixel có 4 khung đi bộ cho mỗi hướng, tư thế đứng, ngồi, quỳ chắp tay và chớp mắt; mọi chất liệu tô theo dải 4 tông với nguồn sáng trên-trái và viền màu. Mọi hình ảnh và âm thanh đều được vẽ và tổng hợp bằng code, không dùng file ảnh hay nhạc bên ngoài.

## Chạy game

| Cách | Lệnh | Ghi chú |
|---|---|---|
| Mở trực tiếp | mở `public/index.html` | chơi một mình, hoặc "nhiều tab trên máy này" |
| Máy chủ trên máy / mạng LAN | `npm install` rồi `npm run dev` → http://localhost:8787 | chế độ online, bạn bè cùng mạng vào `http://<ip-máy>:8787` |
| Cloudflare (production) | `npx wrangler login` rồi `npm run deploy` | Worker + Durable Object, mỗi mã giáo xứ là một phòng |

Nếu trang tĩnh được host ở nơi khác (ví dụ Cloudflare Pages), sửa `public/config.js`:
`window.CHURCH_SERVER = 'wss://di-le.<tai-khoan>.workers.dev';`

## Phím

| Phím | Việc |
|---|---|
| ←↑↓→ / WASD, Shift | đi, chạy (tốn năng lượng, không nên chạy trong nhà thờ) |
| E / Enter | tương tác, vào / ra hàng ghế |
| F | đứng ↔ ngồi (khi ở ghế) |
| K | quỳ |
| R | thưa lời đáp khi linh mục xướng |
| B | chúc bình an (trong phần Chúc bình an) |
| P | tắt chuông điện thoại |
| Y | lần chuỗi Mân Côi |
| I | túi đồ (bánh mì, nước, sách kinh) |
| T | trò chuyện (chế độ online) |
| 1–4 | biểu cảm 🙏 ✝ 😊 👋 |
| Q / N / M / H | ẩn nhiệm vụ / bản đồ nhỏ / âm thanh / trợ giúp |

Trên điện thoại có cần điều khiển ảo và nút bấm.

## Những gì có trong giáo xứ

**Thánh Lễ (7:00 và 17:30 mỗi ngày)** diễn ra theo đúng trình tự: Ca nhập lễ, Chào & Sám hối, Kinh Vinh Danh, Bài đọc, Đáp ca, Tung hô Tin Mừng, Tin Mừng, Bài giảng, Kinh Tin Kính, Lời nguyện giáo dân, Dâng lễ vật (chuyền giỏ dâng tiền), Kinh Tiền Tụng, Thánh Thánh Thánh, Truyền phép (chuông rung), Kinh Lạy Cha, Chúc bình an, Lạy Chiên Thiên Chúa, Rước lễ, Thinh lặng cảm tạ, Thông báo, Phép lành và Ca kết lễ.
- Ngày thường bỏ Bài đọc II và Kinh Tin Kính. Mùa Vọng và Mùa Chay bỏ Kinh Vinh Danh, trừ ngày lễ trọng. Mùa Chay đổi "Alleluia" thành câu tung hô khác.
- Linh mục đi kiệu từ cuối nhà thờ lên bàn thờ, đứng ở ghế chủ tế, giảng đài và bàn thờ theo từng phần. Người đọc sách lên đọc. Lễ sinh rung chuông lúc truyền phép. Ca đoàn đứng hay ngồi theo nghi thức.
- Trước lễ, lễ sinh đi từ cổng vào phòng thánh, ca đoàn và người đọc sách đi hàng một lên lối giữa vào chỗ, ông biện đứng đón ở cửa, ông từ thắp nến bàn thờ. Hết lễ mọi người đi bộ ra về.
- Giáo dân NPC đến lễ (có gia đình dắt con nhỏ ngồi cạnh), vào ghế, quỳ cầu nguyện, đổi tư thế, thưa, chúc bình an, rồi từng hàng lên rước lễ. Nếu ghế quanh bạn đã kín, nhấn E để được chỉ chỗ trống còn lại.
- Lời đáp trong lễ (R): "Và ở cùng cha", "Tạ ơn Chúa", "Lạy Chúa, vinh danh Chúa", "Xin Chúa nhậm lời chúng con", "Chúng con đang hướng về Chúa"…
- Rước lễ: chọn rước lễ (thưa "Amen") hoặc khoanh tay xin phép lành. Game có tính luật giữ chay 1 giờ: nếu vừa ăn bánh mì thì chưa rước lễ được, uống nước thì không sao.
- Tình huống trong lễ: điện thoại reo nếu quên tắt chuông, buồn ngủ trong bài giảng (nhấn Space để tỉnh), đi lễ muộn sau Tin Mừng thì không được tính trọn lễ.
- Nếu đã xin lễ ở văn phòng, ý lễ của bạn được đọc lúc đầu lễ.

**Lịch phụng vụ tính theo ngày thật**: Mùa Vọng, Giáng Sinh, Mùa Chay, Tam Nhật Thánh, Phục Sinh, Thường Niên (Lễ Phục Sinh tính bằng thuật toán Meeus). Màu áo lễ đổi theo mùa (tím, hồng, trắng, đỏ, xanh). Có các lễ trọng cố định, kể cả Lễ Các Thánh Tử Đạo Việt Nam (24/11). Hang đá Giáng Sinh để trống máng cỏ trong Mùa Vọng và có Chúa Hài Đồng từ Giáng Sinh.

**Các nơi và hoạt động khác**
- Nước thánh, hòm tiền, nến khấn (giá nến trong nhà thờ và ở hang đá; nến người khác thắp cũng hiện khi chơi online).
- Tòa giải tội (6:20–6:55 và 16:45–17:25): xét mình, kinh Ăn Năn Tội, lời tha tội, việc đền tội. Nội dung xưng tội không gửi qua mạng.
- Đàng Thánh Giá 14 chặng trên hai tường bên, phải đi đúng thứ tự.
- Viếng Thánh Thể trước Nhà Tạm (đèn chầu đỏ), cầu nguyện trước tượng Đức Mẹ, Thánh Giuse, Thánh Tâm.
- Kinh Mân Côi: mini-game nhịp, mầu nhiệm đổi theo ngày trong tuần (Vui, Thương, Mừng, Sáng).
- Tháp chuông: kéo chuông Truyền Tin lúc 6:00, 12:00, 18:00 theo nhịp 3-3-3-9. Chuông tự đổ 15 phút trước mỗi lễ.
- Nhà giáo lý (9:00–10:30): trả lời câu hỏi với Sơ Maria. Ca đoàn tập hát (15:00–16:30): mini-game nhịp với giai điệu "Đêm Thánh Vô Cùng" (Stille Nacht, phạm vi công cộng).
- Văn phòng giáo xứ: xin lễ, đóng góp quỹ bác ái, xem lịch. Bảng thông báo.
- Bác ái: biếu tiền ông lão ở cổng, dắt cụ Năm vào nhà thờ, quét lá sân, đóng góp.
- Quầy đồ đạo đức của bà Tư, bãi giữ xe, phòng thánh (giải thích màu áo lễ), đàn organ.
- Giáo xứ sống động suốt ngày: ông từ quét sân, chú làm vườn tưới hoa, khách tham quan đọc bảng tin và ngồi ghế đá, khách hành hương quỳ ở hang đá Đức Mẹ, hội Mân Côi lần chuỗi lúc 16:00, thiếu nhi chơi đuổi bắt sau giờ giáo lý. Có chim bồ câu ở quảng trường (bay đi khi lại gần), bướm trên bồn hoa và chú mèo ngủ trước văn phòng.
- Ngày và đêm, đèn đường, ánh nến, kính màu và tia nắng xuyên qua cửa sổ. Tổng kết cuối ngày, danh hiệu theo điểm Đức tin và Bác ái.

**Online**: mỗi mã giáo xứ là một phòng tối đa 40 người. Mọi người trong phòng dùng chung đồng hồ nên cùng dự một Thánh Lễ. Thấy nhau đi lại, ngồi, quỳ, biểu cảm, trò chuyện, chúc bình an cho nhau, thắp nến và kéo chuông cho cả phòng. Nếu không kết nối được máy chủ, game tự chuyển sang chế độ nhiều tab trên cùng máy.

## Cấu trúc

```
public/            trang game (HTML/CSS/JS thuần, không cần build)
  js/data.js       kinh nguyện, lịch phụng vụ, câu hỏi giáo lý, lời thoại
  js/art.js        vẽ pixel: tile, đồ vật, sprite nhân vật
  js/world.js      bản đồ giáo xứ, va chạm, ghế ngồi
  js/audio.js      chuông, organ, giai điệu (WebAudio)
  js/net.js        solo / nhiều tab / WebSocket
  js/main.js       vòng lặp game, Thánh Lễ, NPC, mini-game, HUD
worker/index.js    Cloudflare Worker + Durable Object (production)
server/dev-server.js  máy chủ Node cho máy cá nhân / LAN (cùng giao thức)
```

## Ghi chú nội dung

- Các câu Lời Chúa trong game là những câu ngắn quen thuộc kèm chú thích "trích", **không phải** bài đọc chính thức của ngày. Bài giảng và thông báo là nội dung do game viết.
- Kinh Lạy Cha, Kính Mừng, Sáng Danh, Ăn Năn Tội và tên 14 chặng Đàng Thánh Giá dùng bản tiếng Việt quen thuộc. Nên nhờ một linh mục hoặc giáo lý viên xem lại trước khi phát hành rộng.
- Giáo xứ, linh mục và mọi nhân vật trong game đều là hư cấu.
