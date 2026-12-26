# Phase 3.5 — Enemy System Integration, Performance và Final QA

## Phạm vi

Roadmap hiện tại gồm Phase 1, Phase 2A–2C và Phase 3.1–3.5. Báo cáo này tập trung vào tích hợp và xác minh Phase 3.5. Các thông số combat, xác suất sinh đồ, timing và artwork đã duyệt tiếp tục dùng từ catalog và runtime hiện có.

- Mười biến thể Slime có kỹ năng loài. Goblin và Orc có 12 lớp Warrior, Defender, Archer, Berserker, Knight, Spearman, Rogue, Assassin, Brawler, Marksman, Mage và Shaman. Fire Dragon có sáu đòn đã triển khai.
- Ma trận tạo **9.450 runtime actor**, từ 35 hồ sơ loài/lớp × 6 rank × 5 tier × 9 cấp. Các cấp là 1, 5, 10, 15, 20, 25, 30, 35 và 40. Test kiểm tra resource khởi tạo, kháng, slot, yêu cầu cấp và trọng lượng.
- Tier 1 làm theo luật nhận biết và tấn công cơ bản. Tier 2 thêm quyết định vị trí và phòng thủ theo hồ sơ. Tier 3 xét defense, counter, quản lý tài nguyên và bắt đầu cân nhắc đổi bộ. Tier 4 mở rộng phối hợp, bảo vệ đồng đội, flank và đánh giá tải trọng. Tier 5 thêm phản ứng dựa trên quan sát lặp lại. Xem [AI spec](enemy-ai.md) và [Group Coordination](phase-2c-group-coordination.md) cho từng điều kiện và cấu hình đã duyệt.

## Kiến trúc và tích hợp

| Mảng | Runtime và bằng chứng |
| --- | --- |
| Tạo Enemy và stats | `enemyStats.ts` tính thuộc tính loài/lớp/cấp và phần Rank tự nhiên. `enemyEquipment.ts` xử lý seed, vật liệu, grade, rarity, yêu cầu và tương thích. Phần đồ, Set và 18 Modifier theo thứ tự hiện có. Xem [sinh trang bị](phase-3.1-enemy-equipment.md). |
| Combat, AI và nhóm | `EnemyManager`/ `Encounter` quản lý hành động, hit, guard, trạng thái, projectile, leash và cleanup. `enemyAI.ts` và `enemyGroups.ts` dùng trạng thái quan sát được để chọn phản ứng và chia vai trò. Test bao gồm bộ luật block/perfect block, dodge, kiệt sức, stagger, guard break, resource, status, hỗ trợ và hai phía tiếp cận. |
| Thay bộ và hiển thị | Hai loadout riêng, giữ identity của món. Bộ đang mặc quyết định stat và skill. Timeline chuyển 500 ms, commit tại 250 ms, cooldown 5 giây. Renderer dùng chung body, grip, texture và neo trang bị. Xem [đổi bộ](phase-3.2-equipment-switching.md) và [compositor](phase-3.2-modular-rendering.md). |
| Traits, Set, Resonance | Adapter `enemyPowers.ts` giữ cooldown theo owner qua đổi đồ, dùng mốc combat hợp lệ. Ma trận [79 Trait](phase-3.3-equipment-effects.md#ma-trận-trait) ghi tương thích và hoãn. CT06 hoạt động từ Phase 3.4. Test bao gồm ACTIVE, SEALED, AWAKENED, 15 Set và 5 Resonance, gồm mất eligibility và hồi sinh. |
| Wear và trọng lượng | Đòn xác nhận, Armor và Shield dùng các sự kiện wear tương ứng. Đồ hỏng rời slot và stat/Set cập nhật theo trạng thái mới. AI được phép chọn bộ dự phòng tương thích hoặc hành động fallback theo Tier. Tự sửa Set giữ ID và dùng thời gian đã duyệt. Xem [độ bền và tải trọng](phase-3.4-durability-weight.md). |

## Lỗi tích hợp đã sửa

1. Một số bộ sinh hợp lệ có khiên nhưng atlas vũ khí thiếu clip guard. AI có thể vào guard và đọc frame từ clip không tồn tại. Runtime giờ dùng pose chắn sẵn có của đúng loài, pre-load cho bộ active/reserve và vẽ vũ khí, khiên đang mặc bằng compositor. Living Fortress chặn lựa chọn Dodge khi stance đang ép chắn.
2. Khi gỡ một Enemy trong lúc Enemy khác còn chiến đấu, impact VFX của actor có thể tồn tại đến hết TTL và đồng đội có thể giữ tham chiếu tới actor đã rời trận. Luồng remove giờ dọn VFX theo owner, hủy chuyển bộ và timer sửa đồ, gỡ trạng thái trang bị tạm thời, mục tiêu hỗ trợ và bảo vệ. Test giúp phát hiện việc vô tình dọn luôn hiệu ứng của actor khác.
3. Skill của humanoid dùng loadout cố định mặc định được coi là trả được Mana khi thiếu PowerState. Ở 0 Mana, lúc đó Mage vẫn có thể cast Elemental Bolt. Đã sửa điều kiện để dùng Mana hiện có và giữ đường thanh toán riêng cho Trait hợp lệ. Regression xác minh 0 Mana bị từ chối, đủ 8 Mana thì cast được và chi phí được trừ đúng.
4. Kiểm tra hồi quy bổ sung cho việc gỡ Enemy trong khi tải asset rồi lập tức spawn encounter mới. Promise cũ hoàn tất sau đó không đưa actor đã gỡ trở lại scene.

## Kiểm tra nhìn và gameplay

- Frame validator bao phủ 418 clip cơ bản, 72 cặp Skill × loài và bốn clip Dodge. Có 56 clip modular Skill riêng và 16 cặp dùng clip cơ bản đúng hồ sơ. Bài chạy PixiJS thực hiện 70 lượt cast với 35 Skill trên cả hai loài và xác minh hai trường hợp Taunt bị từ chối. Đã xem ba mốc đại diện của Great Sword Heavy Cleave, Great Hammer Earth Splitter, Great Axe Whirlwind, Rapid Punch, Elemental Bolt và Piercing Arrow ở hai hướng. Bài cast song song cũng kiểm tra gỡ cast và VFX sau ngắt.
- Kiểm tra thật trong Chrome từ route game. Đã thấy đủ 10 Slime ở hai phía và Fire Dragon dùng Bite, Claw, Tail, Stomp, Fire Breath và Fireball. AI Dragon tự chọn Breath và Projectile.
- Một số vũ khí Set đời cũ dùng hình học chuẩn và palette riêng. Off-hand có icon riêng thì dùng asset sẵn với tỷ lệ tương ứng. Necklace, Rings và Seal không có layer worn theo quy ước hiện hành. Bộ hình cho loài tự nhiên giữ atlas riêng. Không phát sinh sửa nguồn Aseprite trong Phase 3.5.

## Hiệu năng và cleanup

Chrome headless qua Playwright, Windows, Intel Core i5‑12400, 1920×1080, SwiftShader. Các round ngắn dùng cùng roster theo seed, theo dõi callback `requestAnimationFrame` trong 5 giây sau khi nạp assets. Khoảng trên 16,67 ms là chỉ báo frame chậm, browser fixture không cung cấp số frame thực bị compositor bỏ. So sánh các count trong bảng với nhau. Workload các phase cũ dùng cấu hình sát thương, đổi đồ hoặc fixture khác.

| Enemy | Mẫu frame | Median (ms) | P95 (ms) | P99 (ms) | Khoảng >16,67 ms |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 692 | 6,9 | 7,1 | 14,0 | 1 |
| 5 | 703 | 6,9 | 7,1 | 13,9 | 0 |
| 10 | 704 | 6,9 | 7,1 | 13,9 | 2 |
| 20 | 692 | 6,9 | 7,1 | 13,9 | 0 |

- **15 phút 00,014 giây** trong cùng encounter. Roster mục tiêu 20, trừ khoảng animation chết/gỡ trước khi bổ sung. Có Slime, humanoid có đồ, các AI tier, Modifier quay vòng, kiểm thử đồ gần hỏng và bộ dự phòng. Player có HP fixture cao để giữ combat. Hạ Enemy có kiểm soát định kỳ, để death clip hoàn tất và cho runtime gỡ actor. Xác nhận **112 lần chết**, 21 món bị phá và 16 actor kết thúc ở reserve. Giới hạn quan sát 11 projectile, 4 VFX và 8 cast đồng thời. Quan sát hai phía. Kết thúc còn 0 Enemy, projectile của Enemy, impact và poison pool. Sentinel save giữ nguyên.
- P50 từng phút 6,9 ms, P95 7,1–7,2 ms, P99 7,1–14,0 ms. Có 70 khoảng trên 16,67 ms, trong đó có thời gian chạy các browser probe khác. Main-thread task time khoảng 470,3 giây trên 900 giây, xấp xỉ 52,3% một luồng đo qua CDP. Đây là số liệu tiến trình trang, không phải CPU toàn máy. Heap JS dùng dao động 46,2–71,7 MB ở các mốc theo phút. CDP listener count ở các snapshot trước GC thay đổi theo lượng object đang chờ thu gom.
- **100 chu kỳ lặp riêng** với cùng seed, pose tấn công đang chạy, đòn chí tử fixture, death clip đến hết và gỡ đối tượng. Mỗi batch 20 giữ 24 sprite và 9 texture source còn gắn scene sau clear. Sau GC, heap dùng 30,39–31,05 MB. Batch đầu và cuối lần lượt 30,47 và 30,48 MB, listener 523 → 437 và DOM node giữ 2.287. Ticker tiếp tục tăng ở cả 5 batch. Không thấy xu hướng tăng heap trong fixture lặp. Cache chia sẻ dùng khóa từ asset, vật liệu, catalog hoặc họ pose. Số texture trên scene không đo toàn bộ cache.
- Đã kiểm tra ảnh tải thất bại mô phỏng, thiết lập exception có chủ ý, actor bị gỡ và ticker tiếp tục. Đã chạy phòng thử Resonance riêng với fixture full Set cho R1–R5, xác nhận mất Set 9 tại commit và kết hợp phối hợp nhóm với R3–R5. Lượt riêng về độ bền xác minh shield hỏng, CT06 10 → 9,6, tự sửa Set và dùng đúng ID của vũ khí dự phòng sau phá hủy.
- Số liệu soak thu trước sửa gate Mana ở loadout cố định. Humanoid trong soak đều được tạo với seed và PowerState, còn Slime dùng pipeline skill loài. Bản sửa Mana và việc tách cache tải guard theo pose được xác minh bằng unit test và browser sau soak. Browser thử Goblin và Orc cầm dagger/khiên đồng thời với actor dagger không khiên. Chỉ số soak trên mô tả workload đã đo.

## Kết quả kiểm tra cân bằng

Dùng Player khởi đầu 100 HP, thao tác chuột/phím trong scene thật theo script cố định. Hàng đầu đo đến lúc Slime chết. Các chênh HP của Enemy ở bảng là mức hụt tại cuối mẫu, có thể tính cả hồi HP, và không đồng nhất với tổng damage phát ra. Cột nhận là tổng trị số feedback, bao gồm phần vượt ngưỡng KO. Các lượt khác kết thúc theo cửa sổ quan sát khoảng 6,7–6,9 giây và không có Enemy bị hạ.

| Encounter | HP Enemy hụt cuối mẫu | Feedback damage vào Player | Kết quả / quan sát |
| --- | ---: | ---: | --- |
| Normal Green Slime cấp 1 | 70 | 14 | Hạ trong 2,93 s. Elastic Attack. |
| Mixed Veteran cấp 10 | 36,7 | 107 | Player KO. Slash, Throwing Blade và Protective Stance. |
| Archer + Mage Veteran cấp 15 | 0 | 118 | Player KO. Basic magic, bow và Piercing Arrow. |
| Elite Berserker cấp 20 | 19 | 175 | Player KO. Heavy, Whirlwind và Rage. |
| Champion Defender cấp 25 | 20 | 208 | Player KO. Slash và Shield Wall. |
| Mini Boss Knight cấp 30 | 0 | 306 | Player KO. Heavy Cleave. |
| Boss Warrior cấp 40 | 0 | 322 | Player KO. Slash. |
| Fire Dragon Boss cấp 40 | 0 | 275 | Player KO. Bite. Sáu đòn được xác minh ở preset riêng. |

Lượt bổ sung dùng Sword + Shield ở Normal và các rank cao, Great Sword ở nhóm Veteran, Bow + Quiver ở nhóm ranged và Fire Dragon, với giáp Steel/Platinum ở cấp tương ứng. Lượt Normal hạ Slime sau 1,64 s và nhận 7 theo feedback. Champion, Mini Boss và Boss vẫn KO Player theo script, lần lượt 165, 243 và 256 theo feedback. Chưa thấy tổ hợp Bow gây hụt HP trong tình huống đặt mục tiêu và góc ngắm cố định của phép thử. Đây là các mẫu smoke ngắn với vị trí định trước. Có wear trong mẫu combat. Không thấy đủ Dodge, Exhausted, phá hủy và hồi sinh tự nhiên để tính tỷ lệ ở bảng này. Các ca đó được kiểm tra riêng bằng fixture và automated regression. Chưa có kết luận cân bằng trên phạm vi nhiều lối đánh và nhiều người chơi. Không đề xuất đổi thông số từ mẫu này.

## Hồi quy và chạy lại

Kết quả cuối gồm **355 test**, TypeScript và production build. Hai thư viện đã qua smoke test trình duyệt. Item Library kiểm tra 101 catalog item, đủ năm tab và sentinel save Player. Vite vẫn cảnh báo kích thước một số chunk. Từ project PixiJS chạy `node --test tests/*.test.mjs` và `npm.cmd run build`. Build chạy TypeScript trước Vite. Chạy project dev qua cổng trống với `npm.cmd run dev -- --port 4396 --strictPort`.

- `/dashboard?enemy-lab` mở Developer Enemy Library. Trong Equipment Generation, thử **Goblin Warrior switch**, mở **Modular equipment preview** để đổi slot, material, Set, facing hoặc bước frame. Dùng **Durability and carried weight** để chọn **Nearly broken Orc Defender shield**, **Destroy active weapon with reserve**, **Set self-repair**, và đối chiếu **Overweight Tier 1** với **Overweight Tier 5**.
- Dùng các fixture ở Trait, Set và Resonance cho full Set. Đây là đồ thử nghiệm. Dùng chức năng clear/reset trước preset tiếp theo và kiểm tra actor, đạn, hiệu ứng đều về rỗng.
- `/dashboard?equipment-lab#library` mở Developer Item Library. Kiểm tra đủ Item Library, Item Generator, Trait Lab, Set Library và Character Preview trong profile trình duyệt riêng, kèm sentinel save Player. Production được kiểm tra bằng cách mở URL với cả hai query flag và xác nhận cả hai thư viện vắng mặt.
- Bộ test Player bao gồm inventory, stat, trait, Set/Resonance, độ bền, tỷ lệ và Heavy Weapon combo. Smoke test gameplay quan sát input từ bàn phím và chuột trong scene thật. Browser cũng xác minh Great Sword hop, Great Axe ba click giữ mặt đất và highlight ở click 2/3, Great Hammer timeout, tiếp combo, chặn do thiếu Stamina, stagger và đổi đồ. Probe Hammer dùng click nối sau 700 ms. Không dùng kết quả smoke test ngắn làm thống kê cân bằng cho mọi build.

Các script Playwright và log được đính kèm cùng báo cáo. Để chạy lại, đặt script ở thư mục cục bộ có `playwright-core` và cho phép Node resolve `vite` từ project PixiJS, rồi chạy Node với working directory là project. Script tự mở và đóng Vite trên cổng riêng.

## Phân loại và ngoài phạm vi

- Các bài đã chạy không còn phát hiện lỗi chặn tích hợp. Phiên bản này đang chờ duyệt.
- Artwork fallback được nêu ở trên. Chất lượng theo mọi biến thể vật liệu và mọi frame không được đánh giá thủ công từng ô. Soak có thể đo thời gian frame và tài nguyên browser. GPU và VRAM không được đo.
- Taunt thiếu mục tiêu AI địch hợp lệ, Wing Gust, Dragon Roar và các Trait cần combo, nhiều mục tiêu hoặc loot vẫn hoãn. Enemy Loot/Drop, tiền tệ, Material Stash, đồ Slime nuốt, World Map runtime, Player progression và World Boss vẫn ngoài phạm vi.
