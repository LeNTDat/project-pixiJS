# Phase 2B.5 — Xác minh combat Enemy

## Sửa lỗi

- Auto Spawn chỉ chọn Slime, Warrior và một phần tổ hợp Mage/Shaman. Dải spawn Humanoid dùng danh sách class và loadout đã đăng ký. Test duyệt đủ 24 cặp loài và class. Giữ các dải spawn Slime/Humanoid cùng cấp và hạng mặc định của các nhóm.
- Xóa Enemy cuối có thể giữ Poison Pool và hiệu ứng va chạm do Encounter ngừng cập nhật manager khi không còn Enemy. Xóa nguồn và các trạng thái cast ngay tại remove. Xóa hiệu ứng va chạm khi cả nhóm rỗng.
- Tail Sweep từng chấp nhận mục tiêu sau lưng rồi lật cả Dragon ngay khi cast. Frame active của atlas thực tế đưa đuôi về phía trước. Cast thủ công vào phía sau giờ bị từ chối mà không đổi hướng. Hitbox vẫn bám neo đuôi và phản chiếu theo hướng đang giữ. AI có thể đổi hướng khi rảnh rồi chọn đòn phía trước. Quét trúng phía sau mà vẫn giữ nguyên hướng cần clip khác và nằm ngoài phần sửa này.

## Humanoid trong Chrome

Goblin và Orc cấp 20, Elite, Tier 3, loadout mặc định, đặt ở hai bên Player. Mỗi cặp chạy 5,6 giây theo đồng hồ combat với sát thương lên Player bật. Các cột đòn đếm lúc thấy animation bắt đầu. Trúng là sự kiện làm giảm HP Player. Không suy rộng thành kiểm tra từng Skill hay mọi loadout. Dữ liệu bổ sung cho ma trận [Phase 2B.3](phase-2b3-status.md).

| Class | Goblin — basic / Skill / trúng | Orc — basic / Skill / trúng | Skill quan sát được |
| --- | --- | --- | --- |
| Warrior | 4 / 2 / 6 | 4 / 1 / 5 | warrior.power_strike |
| Defender | 5 / 1 / 5 | 4 / 1 / 4 | defender.protective_stance |
| Berserker | 3 / 2 / 6 | 2 / 2 / 5 | berserker.whirlwind, berserker.rage |
| Knight | 5 / 1 / 6 | 4 / 1 / 5 | knight.charge |
| Spearman | 3 / 2 / 5 | 3 / 2 / 5 | spearman.impale, spearman.piercing_thrust |
| Rogue | 3 / 3 / 5 | 3 / 2 / 4 | rogue.quick_stab, rogue.retreat |
| Assassin | 5 / 2 / 6 | 4 / 1 / 4 | assassin.backstab, assassin.stealth |
| Brawler | 3 / 3 / 7 | 3 / 3 / 6 | brawler.crushing_blow, brawler.uppercut, brawler.rapid_punch |
| Archer | 3 / 2 / 5 | 3 / 2 / 5 | archer.piercing_arrow, archer.multi_shot |
| Marksman | 2 / 3 / 2 | 2 / 3 / 2 | marksman.power_shot, marksman.explosive_bolt, marksman.rapid_reload |
| Mage | 4 / 1 / 5 | 3 / 2 / 5 | mage.elemental_bolt |
| Shaman | 4 / 1 / 4 | 4 / 1 / 4 | shaman.healing |

Normal giữ chế độ đánh cơ bản tự động hiện có. Hạng cao hơn xét Skill theo class và loadout. Giới hạn số ô Skill theo Rank vẫn là đề xuất nên chưa được áp dụng. Taunt giữ điều kiện đã duyệt và chờ Phase 2C.

## Slime và Fire Dragon

| Ca | Kết quả browser |
| --- | --- |
| Green, Blue, Red, Yellow | Elastic Strike, Water Splash, Flame Burst và Electric Pulse tự chạy từ hai phía |
| Purple, Orange, Cyan, White | Poison Pool, Earth Prison, Frost Nova và Wind Blast tự chạy từ hai phía |
| Pink | Hai Pink hồi HP trong cảnh thử, đồng thời vẫn gây sát thương bằng basic. Quy tắc chọn mục tiêu riêng đã có regression test |
| Black | Hồi HP sau đòn trúng từ hai phía. Dodge, Perfect Block, Block và giới hạn HP mục tiêu được xác minh ở test tự động |
| Dragon Bite, Claw, Ground Slam | Cast thử trong scene và làm giảm HP Player |
| Dragon Tail Sweep | Cast phía trước gây sát thương. Yêu cầu phía sau bị từ chối và không lật Dragon |
| Dragon Fire Breath, Fire Projectile | Cast thử gây sát thương. AI tự chọn cả hai ở tầm xa |
| Breath và cleanup | Regression test giữ ba nhịp 250 ms, hướng đã cam kết, ngắt và chết. Chưa lặp mọi góc, tình huống nhảy và phòng thủ của Dragon trong browser |

## So sánh AI Tier

Cùng đội gồm Warrior, Berserker, Archer, Mage và Shaman, cùng level, rank, kit, tài nguyên ban đầu và vị trí. Mỗi đội chạy 6,4 giây. Không bắn trả trong thử nghiệm đội này. Các giá trị là mẫu ngắn của runtime, không phải ước lượng dài hạn.

| Tier | Basic | Skill | Sát thương lên Player | Trúng / tiếp xúc | Stamina TB | Mana TB | Retreat % mẫu | Idle % mẫu |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| 1 | 19 | 9 | 2080 | 25 / 27 | 157.2 | 108.2 | 0.0 | 0.5 |
| 2 | 20 | 9 | 2081 | 25 / 27 | 156.1 | 108.1 | 0.0 | 0.5 |
| 3 | 18 | 9 | 2217 | 25 / 27 | 157.6 | 108.2 | 0.0 | 0.6 |
| 4 | 20 | 9 | 2058 | 25 / 27 | 156.2 | 108.1 | 0.0 | 0.5 |
| 5 | 19 | 9 | 1993 | 24 / 26 | 157.8 | 108.2 | 0.0 | 0.6 |

Bài áp lực cung riêng dùng Goblin Warrior cấp 20 Elite và cùng chuỗi RNG của Enemy. Gọi đường phóng cung của combat engine mỗi 650 ms. Sát thương trả về Player tắt trong bài này để Player không chết trước khi hết lịch bắn. Đây là fixture projectile kiểm soát, không phải đánh cung thủ công. Tất cả Enemy sống đến 10,5 giây. Kết quả Dodge là số log phản ứng trong fixture.

| Tier | Mũi tên | HP mất | Bắt đầu thủ/né | Log Dodge | Stamina TB | Mana TB | Retreat % mẫu | Idle % mẫu |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 17 | 172 | 0 | 0 | 107.4 | 66.0 | 0.0 | 0.7 |
| 2 | 17 | 172 | 0 | 0 | 106.9 | 66.0 | 0.0 | 0.7 |
| 3 | 17 | 198 | 0 | 0 | 101.3 | 66.0 | 4.3 | 0.7 |
| 4 | 17 | 220 | 0 | 0 | 98.8 | 66.0 | 4.3 | 0.8 |
| 5 | 17 | 212 | 1 | 3 | 89.8 | 66.0 | 4.4 | 0.8 |

Tier 1 và 2 tương đương khi bắn theo lịch này. Tier 3 và 4 nhận nhiều sát thương hơn dù có thêm các quyết định giữ tài nguyên. Mẫu ngắn này chưa cho thấy sự cải thiện đơn điệu và chưa đủ để thay xác suất phản ứng. Không có trận nào ghi Guard Break hoặc Stagger trong bài áp lực này.

## Phát hiện, truy đuổi và cân bằng

- Detection xét khoảng cách từ Player đến vị trí hiện tại của Enemy. Mặc định 310 px. Leash xét khoảng cách từ Player đến home, mặc định 650 px. Dragon có ngưỡng tối thiểu tương ứng 520 và 900 px. Tái phát hiện cần trong Detection và cách biên leash ít nhất 8 px. Vượt leash xóa target và chuyển về home.
- Rank, level, class và Tier không nhân các ngưỡng Detection hay leash này. Tier có thời gian ghi nhớ quan sát 1–15 giây. Đây là dữ liệu của Brain. Runtime chưa có một pha Search độc lập. Test xác nhận đạn trúng ngoài Detection vẫn gây sát thương và không tự bật target, rồi Enemy tái phát hiện khi Player vào vùng và mất target khi vượt home leash.
- [Mô hình sáu Level × sáu Rank](phase-2b5-level-rank-model.md) tách số liệu lý thuyết khỏi browser. Chưa đo được TTK thực tế cho mọi cặp Level/Rank, mọi thời lượng CC và mọi loại giáp.
- [Thông số tạm Slime và Fire Projectile](phase-2b4-species-skills.md) giữ nguyên. Đề xuất để duyệt riêng cho Fire Projectile là thử Stamina Damage riêng từ 0 lên 3 mỗi hit, tương đương một nhịp Fire Breath. Chrome xác nhận Fire Projectile có HP damage, trong khi hồ sơ áp lực riêng hiện là 0. Thay đổi này tăng áp lực nhẹ khi trúng đơn lẻ, giữ nguyên HP damage và chi phí. Cần đối chiếu Guard Break qua nhiều lần bắn trước khi duyệt. Chưa đề xuất số mới cho Slime vì mẫu hiện tại chưa tách đủ từng kênh buildup và thời gian đứng trong vùng.

## Stress hỗn hợp trong Chrome

Headless Chrome qua Vite của chính game. Player nhận sát thương. Scale ×1. Các lượt thường 5,5 giây, lượt 20 Enemy là 18 giây. Frame-time là khoảng giữa callback requestAnimationFrame, có chi phí môi trường runner và không suy rộng sang GPU thiết bị khác. Cleanup gồm Enemy, đạn thuộc Enemy, Poison Pool và impact. Bài thử dùng Enemy Lab và xác nhận khóa save thường đặt sẵn giữ nguyên.

| Độ phân giải | Enemy | Median / p95 / p99 ms | Cast đồng thời đỉnh | Đạn đỉnh | Pool đỉnh | Cleanup |
| --- | ---: | --- | ---: | ---: | ---: | --- |
| 1920 | 1 | 6.9 / 7.1 / 8.9 | 1 | 0 | 1 | 0 / 0 / 0 / 0 |
| 1920 | 5 | 6.9 / 7.1 / 14.0 | 4 | 2 | 2 | 0 / 0 / 0 / 0 |
| 1920 | 10 | 6.9 / 7.1 / 7.1 | 7 | 3 | 2 | 0 / 0 / 0 / 0 |
| 1920 | 20 | 6.9 / 7.1 / 7.5 | 12 | 9 | 3 | 0 / 0 / 0 / 0 |
| 1280 | 1 | 6.9 / 7.1 / 19.5 | 1 | 0 | 1 | 0 / 0 / 0 / 0 |
| 1280 | 5 | 6.9 / 7.2 / 13.9 | 4 | 2 | 2 | 0 / 0 / 0 / 0 |
| 1280 | 10 | 6.9 / 7.1 / 8.1 | 7 | 6 | 3 | 0 / 0 / 0 / 0 |
| 1280 | 20 | 6.9 / 7.1 / 7.1 | 16 | 15 | 5 | 0 / 0 / 0 / 0 |

## Regression

285/285 test đạt. TypeScript và production build đạt. Dev preset Mixed combat (20) và thống kê step, projectile, pool, impact và kỹ năng đang chạy nằm trong Enemy Inspector. Chưa duyệt trực quan mọi frame, mọi bộ đồ hoặc mọi tình huống phản ứng. Wing Gust, Dragon Roar và Taunt giữ trạng thái hoãn đã thống nhất.

## Chạy lặp 20 Enemy

Ba lượt 45 giây, xóa và sinh lại cùng cấu hình 20 Enemy giữa các lượt tại 1920×1080, scale ×1. Player vẫn nhận sát thương. Fixture phục hồi HP khi thấp để giữ phiên kiểm tra tiếp diễn. Số vật thể Pixi đếm từ cây stage sau hai frame dọn, gồm cả các đối tượng nền và HUD.

| Lượt | Median / p95 / p99 ms | Cast đồng thời đỉnh | Đạn đỉnh | Vật thể Pixi sau dọn | Heap JS sau dọn | Enemy / đạn / pool / impact |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| 1 | 6,9 / 7,1 / 7,5 | 11 | 11 | 34 | 68,9 MB | 0 / 0 / 0 / 0 |
| 2 | 6,9 / 7,1 / 9,1 | 14 | 9 | 34 | 46,4 MB | 0 / 0 / 0 / 0 |
| 3 | 6,9 / 7,1 / 8,3 | 12 | 9 | 34 | 74,3 MB | 0 / 0 / 0 / 0 |

Heap là ảnh chụp tức thời của Chrome. Chưa lấy heap snapshot có GC kiểm soát hoặc đo bộ nhớ GPU. Build production chạy được scene với query của cả hai lab và không hiện Enemy Library hay Equipment Lab.

Tail Sweep được thử thêm trong scene ở cả hai hướng. Yêu cầu phía sau giữ nguyên hướng và bị từ chối, còn đòn vào phía trước trúng Player. [Ảnh hướng trái](phase-2b5-tail-left.png) · [Ảnh hướng phải](phase-2b5-tail-right.png).
