# ✝ Christmas Day — game nhà thờ online đồ họa pixel

**Lễ hội Giáng Sinh ở Giáo Xứ Bình An**: dạo chợ Giáng Sinh với hơn 40 quầy ăn uống và quà tặng, xem văn nghệ trên sân khấu, cưỡi ngựa gỗ, gặp ông già Noel, treo đồ lên cây thông, và dự Thánh Lễ Giáng Sinh trong nhà thờ theo đúng nghi thức (đứng, ngồi, quỳ, thưa lời đáp). Lễ hội lúc nào cũng diễn ra, không phải chờ đến mùa. Có thể chơi một mình hoặc online: mọi người vào game đều ở chung một giáo xứ và thấy nhau.

Biển tên hiện khi lại gần các khu (nhà thờ, văn phòng, hang đá, sân khấu…), mũi tên vàng chỉ vật hoặc người đang tương tác được (E). Tuyết mỏng phủ trên cỏ, cây và mái các gian hàng.

Đồ họa top-down, độ phân giải trong 400×225 phóng to kiểu pixel, font VT323. Nhân vật pixel kiểu chibi cỡ 18×28 (đầu to, mắt to có lòng trắng và mi đậm, viền tối). Màn tạo nhân vật chia 6 thẻ, mỗi lựa chọn có ảnh nhỏ, nhân vật xem trước chuyển động được, xoay 4 hướng, có nút "Đi thử" và nút ngẫu nhiên:
- Dáng: thường phục, áo dài, lớn tuổi, thiếu nhi; 8 màu da.
- Tóc: 10 kiểu (bồng rối, dài mái bằng, búi, ngắn rẽ ngôi, dựng đứng, đuôi ngựa, hai bím, xoăn, bob, húi cua), 14 màu cùng ô chọn màu tự do.
- Mặt: 5 kiểu mắt cùng màu mắt, 5 kiểu miệng, má hồng / tàn nhang / nốt ruồi / băng dán, 3 kiểu râu.
- Áo: 11 kiểu (hoodie, áo dạ + khăn, áo len Noel, khoác + áo sọc, áo thun, áo phao, sơ mi + gile, cổ lọ, váy liền, quần yếm, cardigan); màu áo và màu phụ.
- Quần & giày: quần dài, jeans, short + tất, váy ngắn, váy dài; giày thể thao, bốt, giày da, ủng lông; mỗi thứ chọn màu riêng.
- Phụ kiện: 7 loại mũ (mũ len, bịt tai, lưỡi trai, sừng tuần lộc, mũ nồi, nơ, mũ Noel), 3 loại kính, khăn quàng, ba lô.

Vào trong nhà thờ, nhân vật tự bỏ mũ (trừ nơ cài tóc và bịt tai). NPC cũng được phối ngẫu nhiên từ các lựa chọn trên. Animation đi bộ 8 khung (nhún người, tay vung, gối co, tóc và ba lô trễ nhịp), thở khi đứng/ngồi, chớp mắt, quỳ chắp tay; mọi chất liệu tô theo dải 4 tông với nguồn sáng trên-trái và viền màu. Mọi hình ảnh và âm thanh đều được vẽ và tổng hợp bằng code, không dùng file ảnh hay nhạc bên ngoài.

## Chạy game

| Cách | Lệnh | Ghi chú |
|---|---|---|
| Mở trực tiếp | mở `public/index.html` | chơi một mình, hoặc chọn online để tự chuyển sang chế độ nhiều tab trên máy này |
| Máy chủ trên máy / mạng LAN | `npm install` rồi `npm run dev` → http://localhost:8787 | chế độ online, bạn bè cùng mạng vào `http://<ip-máy>:8787` |
| Cloudflare (production) | `npx wrangler login` rồi `npm run deploy` | Worker + Durable Object, một phòng chung cho mọi người |

Nếu trang tĩnh được host ở nơi khác (ví dụ Cloudflare Pages), sửa `public/config.js`:
`window.CHURCH_SERVER = 'wss://di-le.<tai-khoan>.workers.dev';`

## Phím

| Phím | Việc |
|---|---|
| ←↑↓→ / WASD, Shift | đi, chạy (tốn năng lượng, không nên chạy trong nhà thờ) |
| E / Enter | tương tác, vào / ra hàng ghế; đứng cạnh người chơi khác để chào, tặng quà, ẩn tin nhắn |
| G | ném tuyết (ngoài trời) |
| F | đứng ↔ ngồi (khi ở ghế) |
| K | quỳ |
| R | thưa lời đáp khi linh mục xướng |
| B | chúc bình an (trong phần Chúc bình an) |
| P | tắt chuông điện thoại |
| Y | lần chuỗi Mân Côi |
| I | túi đồ (đồ đã mua, sổ sưu tập, mã khôi phục) |
| T | trò chuyện (chế độ online) |
| 1–4 | biểu cảm 🙏 ✝ 😊 👋 |
| Q / N / M / H | ẩn bảng sân khấu / bản đồ nhỏ / âm thanh (bật hết → tắt nhạc nền → tắt hết) / trợ giúp |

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

**Phụng vụ**: ngày nào trong game cũng là lễ hội Giáng Sinh, Thánh Lễ dùng phụng vụ Lễ Chúa Giáng Sinh (áo lễ trắng, có Kinh Vinh Danh), hang đá có Chúa Hài Đồng. Bộ tính lịch phụng vụ theo ngày thật (`liturgy(date)` trong `data.js`) vẫn được giữ trong code.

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
- Ngày và đêm, đèn đường, ánh nến, kính màu và tia nắng xuyên qua cửa sổ. Tổng kết cuối mỗi ngày lễ hội (đã dự lễ chưa, mua bao nhiêu món), danh hiệu theo điểm Đức tin và Bác ái. Game không có danh sách nhiệm vụ: cứ dạo chơi tự do.

**Chợ Giáng Sinh** (khu phía đông, đi lối cạnh văn phòng, đường phía nam hoặc cổng chào "CHỢ GIÁNG SINH" ở phía nam chợ). Chợ mở suốt ngày đêm, lúc nào cũng đông người.
- Chợ rộng gấp đôi theo kiểu chợ Giáng Sinh châu Âu: **120 gian hàng** đứng sát nhau thành dãy, **mỗi gian bán đúng một món, không trùng nhau** (118 món, cộng gian ném vòng và gian ban tổ chức). Bốn dãy phía bắc chia theo chủ đề: món nóng, bánh kẹo, đồ uống và đồ trang trí, quà thủ công.
  - Ba kiểu gian xen kẽ: nhà gỗ đầu hồi tam giác có vòng lá thông ôm hình món hàng và tượng nhỏ trên nóc (ngôi sao, tim gừng, nến, cây thông, chuông, thiên thần); mái vải sọc kiểu chợ Nuremberg với bảng hiệu gỗ trên nóc; nhà gỗ kiểu núi Alps mái ván phủ tuyết dày, diềm gỗ chạm, nhũ băng.
  - Đèn dây ánh vàng ấm dọc mái, dây lá thông có quả thông và nơ đỏ, hàng bày hai đầu quầy, bảng giá viết phấn. Lại gần, tên và giá của gian gần nhất hiện phía trên mái.
  - Món châu Âu: pretzel, raclette, Flammkuchen, bánh khoai chiên sốt táo, Lángos, nấm xào bơ tỏi, Spätzle, hạnh nhân rang đường, Trdelník, bánh tim gừng Lebkuchen, Stollen, Marzipan, dâu nhúng sô-cô-la, Poffertjes, churros, macaron, Berliner, Strudel, bánh quy bơ; punch trái cây nóng, nước táo quế, sô-cô-la trắng, cà phê sữa, trà thảo mộc; lính kẹp hạt dẻ, tượng ông khói, tháp quay mini, đèn vòm nến, đồng hồ cúc cu, ngôi sao rơm, chim thủy tinh, vòng hoa Mùa Vọng, lịch Mùa Vọng, thiên thần gỗ, búp bê vải, con rối, ngựa bập bênh, con quay, bít tất đựng quà, mật ong, mứt, nến sáp ong, xà phòng, cốc gốm, khuôn bánh quy…
  - Vẫn giữ các món quen thuộc: hạt dẻ, bắp nướng, bánh tráng nướng, bánh bao, xôi gà, bánh canh, ca cao, trà sữa, nước mía, quả châu, lồng đèn, mũ Noel, quả cầu tuyết, hộp nhạc, gấu bông, tượng chiên, tràng hạt, túi quà bác ái, ảnh kỷ niệm…
- Sân trượt băng ở góc đông nam, có người trượt vòng quanh. Bước lên băng là trượt theo quán tính: buông phím vẫn trôi.
- Công trình điểm nhấn: đài phun nước đóng băng giữa quảng trường, vòng đu quay (20 đồng vàng một vòng, ngồi cabin ngắm toàn chợ), nhà bánh gừng khổng lồ, hai tượng lính kẹp hạt dẻ gác cổng nam, đường hầm cổng vòm đèn trên hai lối đi dọc.
- Tháp quay Giáng Sinh kiểu vùng Erzgebirge: cánh quạt trên đỉnh quay, các tầng tượng mục đồng, ba vua, thiên thần, Thánh Gia chạy vòng; quanh tháp có bàn đứng uống ca cao.
- Đồ mua về dùng trong túi đồ (I): ăn uống hồi năng lượng; cầm bóng bay, đèn ngôi sao hoặc lồng đèn (sáng khi trời tối); đội mũ Noel; lắc chuông; mở hộp nhạc; viết thiệp. Quả châu và đèn ngôi sao treo được lên cây thông; tượng chiên đặt được vào hang đá trước nhà thờ; quà, bóng bay, gấu bông… tặng được cho các em Mái ấm Hoa Hồng hoặc ông lão ở cổng.
- **Sân khấu** chạy chương trình nối tiếp nhau (mỗi vòng 9 phút thật): dẫn chương trình chào khán giả → diễn nguyện Giáng Sinh của thiếu nhi (Truyền Tin, tìm chỗ trọ, máng cỏ, thiên thần, mục đồng, Ba Vua) → ca đoàn hát thánh ca (lên hát cùng được, mini-game nhịp "Joy to the World") → bốc thăm may mắn (đứng gần sân khấu có cơ hội trúng quà) → thiếu nhi múa "Jingle Bells". Bảng bên trái màn hình (Q) cho biết tiết mục đang diễn và còn bao lâu. Camera tự hướng về sân khấu khi đứng xem. Chơi online thì cả phòng cùng xem một tiết mục.
- Vòng quay ngựa gỗ (cưỡi được), ném vòng (mini-game canh thời điểm), lều thủ công của chị Hoa (mini-game làm đèn ngôi sao), ông già Noel cạnh cây thông (xin kẹo mỗi ngày, chụp ảnh, kể về Thánh Nicôla), nhóm hát rong, chú bán bóng bay đi rong, trẻ con chạy quanh cây thông, tuyết bông rơi, dây đèn giăng khắp chợ.
- Cây thông lớn luôn sáng đèn; đồ trang trí bạn treo được lưu lại. Vòng Hoa Mùa Vọng trong nhà thờ thắp đủ bốn nến và nến trắng Giáng Sinh.

**Khu trò chơi** (phía đông chợ, đi qua hai lối có biển "Khu trò chơi →" ở mép đông chợ). Mười gian trò chơi, chơi miễn phí, được thưởng đồng vàng theo điểm (tối đa 15 đồng vàng mỗi lượt) để tiêu ở chợ:
- Bắt quà Giáng Sinh (hứng quà, tránh than), Gõ người tuyết (đừng gõ nhầm ông già Noel), Lật thẻ trí nhớ, Ném tuyết trúng đích, Tuần lộc vượt rào, Xếp tháp hộp quà, Chuông nhớ nhạc, Câu cá trên băng, Xe trượt né cây, Thả quà ống khói.
- Chơi bằng bàn phím, chuột hoặc chạm. Mỗi ngày nhận thưởng đủ tới 150 đồng vàng, quá mức đó thưởng còn 1/3. Bảng kỷ lục ở góc đông nam ghi điểm cao nhất của bạn ở từng trò.

**Công Viên Giáng Sinh** (đi tiếp qua cổng phía đông của khu trò chơi). Một công viên giải trí lớn quanh tòa lâu đài phủ tuyết:
- 11 trò cưỡi: tàu lượn Bắc Cực (vòng quanh núi tuyết), tháp rơi Ngôi Sao, thuyền lắc Cướp Biển Tuyết, đu dây xoay Bông Tuyết, xe điện đụng (tự lái bằng phím đi hoặc cần điều khiển), tách trà xoay, bạch tuộc Vui Vẻ, tàu hỏa Tuần Lộc quanh cây thông ánh sáng, lâu đài Băng Tuyết (xe đi vào trong, xem cảnh hang pha lê, cực quang, xưởng đồ chơi), đồi trượt phao tuyết, lâu đài hơi nhún nhảy.
- Đứng ở cổng trò chơi nhấn E để mua vé (10–30 đồng vàng) hoặc vé trọn ngày 120 đồng vàng. Mỗi trò chạy theo lượt: đang chạy thì xếp hàng chờ lượt sau; trước khi chạy có thể nhấn E để xuống và được hoàn vé. Đi xong được cộng Bình an; đi đủ 11 trò được thưởng 50 đồng vàng.
- Bản đồ công viên ở cổng vào cho biết trò nào đang chạy và giờ diễu hành. Ba linh vật (tuần lộc, người tuyết, bánh gừng) đi dạo, nhấn E để chụp ảnh cùng. Đoàn diễu hành đi quanh công viên mỗi 6 phút, tối có pháo hoa. Xe bán bỏng ngô, kẹo bông, churros, táo bọc đường, ca cao.
- Khi chơi online, mọi người thấy nhau ngồi trên cùng một lượt trò chơi (đồng hồ trò chơi dùng chung cả phòng).

**Tiền trong game** là đồng vàng (không dùng tiền thật). Nhân vật mới có 100 đồng vàng, mỗi sáng được thêm 20. Save cũ tính bằng ₫ được tự đổi sang (1 đồng vàng = 1.000₫ cũ).

**Online**: không cần mã phòng, ai chọn "Chơi online cùng mọi người" cũng vào chung một giáo xứ (tối đa 80 người cùng lúc). Mọi người trong phòng dùng chung đồng hồ nên cùng dự một Thánh Lễ. Thấy nhau đi lại, ngồi, quỳ, biểu cảm, trò chuyện, chúc bình an cho nhau, thắp nến và kéo chuông cho cả phòng. Nếu không kết nối được máy chủ, game tự chuyển sang chế độ nhiều tab trên cùng máy.
- Thấy cả đồ người khác đang cầm (bóng bay, đèn), mũ Noel, người đang cưỡi ngựa gỗ hay ngồi đu quay, và đang chơi trò gì ở khu trò chơi.
- Ném tuyết vào nhau (G), tặng đồ hoặc đồng vàng cho người chơi khác (tối đa 100 đồng vàng mỗi ngày), chụp ảnh nhóm bên cây thông và tải về.
- Bảng xếp hạng chung của cả giáo xứ cho từng trò ở khu trò chơi (top 10, điểm vượt mức hợp lý bị bỏ).
- Phòng công khai nên máy chủ lọc từ tục trong chat và tên, chặn gửi dồn dập (quá 5 câu trong 10 giây bị khoá 20 giây), kiểm tra toạ độ và giới hạn số tin mỗi giây. Có thể ẩn tin nhắn của một người.

**Sổ sưu tập và lịch Mùa Vọng**: món mua ở chợ lần đầu được ghi vào sổ sưu tập (I → Sổ sưu tập), đủ 10/25/50/80/tất cả món thì được thưởng. Lịch Mùa Vọng cạnh người tuyết ở chợ mở mỗi ngày lễ hội một ô quà, 24 ô.

**Mã khôi phục**: tiến trình lưu trong trình duyệt. Muốn chuyển sang máy khác thì vào I → Mã khôi phục, chép mã rồi dán ở máy kia.

**Nhạc nền** theo khu: hộp nhạc Jingle Bells ở chợ, Đêm Thánh Vô Cùng nhẹ trong nhà thờ (ngoài giờ lễ), Deck the Halls 8-bit ở khu trò chơi. Các giai điệu đều thuộc phạm vi công cộng.

## Cấu trúc

```
public/            trang game (HTML/CSS/JS thuần, không cần build)
  js/data.js       kinh nguyện, lịch phụng vụ, câu hỏi giáo lý, lời thoại
  js/art.js        vẽ pixel: tile, đồ vật, sprite nhân vật
  js/world.js      bản đồ giáo xứ, va chạm, ghế ngồi
  js/park.js       công viên Giáng Sinh: bố cục, 11 trò cưỡi, lâu đài, linh vật, pháo hoa
  js/audio.js      chuông, organ, giai điệu (WebAudio)
  js/net.js        solo / nhiều tab / WebSocket
  js/arcade.js     khu trò chơi: 10 mini-game kiếm đồng vàng (nạp trước main.js)
  js/main.js       vòng lặp game, Thánh Lễ, NPC, mini-game, HUD
worker/index.js    Cloudflare Worker + Durable Object (production)
server/dev-server.js  máy chủ Node cho máy cá nhân / LAN (cùng giao thức)
server/room-core.mjs  phần dùng chung của hai máy chủ: kiểm tra dữ liệu, lọc chat, bảng xếp hạng
```

## Ghi chú nội dung

- Các câu Lời Chúa trong game là những câu ngắn quen thuộc kèm chú thích "trích", **không phải** bài đọc chính thức của ngày. Bài giảng và thông báo là nội dung do game viết.
- Kinh Lạy Cha, Kính Mừng, Sáng Danh, Ăn Năn Tội và tên 14 chặng Đàng Thánh Giá dùng bản tiếng Việt quen thuộc. Nên nhờ một linh mục hoặc giáo lý viên xem lại trước khi phát hành rộng.
- Giai điệu "Joy to the World" (L. Mason, 1839), "Jingle Bells" (J. Pierpont, 1857) và "Đêm Thánh Vô Cùng" thuộc phạm vi công cộng.
- Giáo xứ, linh mục và mọi nhân vật trong game đều là hư cấu.
