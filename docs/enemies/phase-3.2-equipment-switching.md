# Phase 3.2 — Enemy Equipment Rendering và Tactical Weapon Switching

Xem [báo cáo modular rendering](phase-3.2-modular-rendering.md) cho lượt hoàn thiện hình ảnh sau báo cáo này.

Phần sinh trang bị dự phòng, đổi vũ khí và một phần hiển thị tay phụ đã tích hợp. Hiển thị từng instance theo vật liệu và Set trong toàn bộ animation vẫn còn mở, nên Phase 3.2 chưa đạt điều kiện chốt hình ảnh.

## Trang bị dự phòng và chiến thuật

Bộ chính tiếp tục dùng generator và xác suất Phase 3.1. Bộ dự phòng dùng lượt RNG riêng theo seed để giữ nguyên kết quả roll bộ chính. Xác suất Tier 1–5 lần lượt là 0%, 0%, 30%, 60% và 90%. Bộ dự phòng dùng các cặp đã duyệt theo lớp. Brawler có thể chuyển sang tay không bằng clip hiện có, không sinh item Fist. Slime và Dragon giữ trang bị tự nhiên.

Hai bộ dùng chung giáp và phụ kiện. Bộ dự phòng có ID và độ bền riêng. Trần Legendary xét cả hai bộ. Set được xét với các mảnh có thể cùng mặc. Tổng trọng lượng gồm cả hai bộ, còn chỉ số chiến đấu chỉ dùng tay chính và tay phụ đang hoạt động.

| Tier | Hành vi |
| --- | --- |
| 1, 2 | Đánh với bộ chính. |
| 3 | Xét cự ly Player đã quan sát để chuyển giữa cận chiến và tầm xa. |
| 4 | Xét thêm Mana, Stamina, tầm vũ khí và cơ hội che chắn. |
| 5 | Có thể ưu tiên vũ khí nhanh hơn sau gồng đỡ hoặc né lặp lại đã quan sát và đòn đánh hụt gần đây. |

Dùng **500 ms** cho trạng thái chuyển, **250 ms** cho thời điểm đổi bộ và **5.000 ms** cooldown sau commit. Dùng mặc định V1 **58 px / 98 px** cho ngưỡng gần và xa và **450 ms** để xác nhận cùng một lợi thế. Trong khoảng **125–375 ms**, renderer dùng pose holster từ rig theo loài. Lượt đổi chỉ bắt đầu ở nhịp quyết định hiện có và bị chặn trong đòn đã commit, cast, hồi hit hoặc khi bị khống chế. Stagger và chết ngắt lượt đang đổi. Chỉ số cập nhật nguyên tử, giữ HP/Mana/Stamina trong trần mới, giữ cooldown Skill, reload, ID và độ bền.

## Hiển thị và giới hạn

- Xuất 20 atlas cho Goblin và Orc bằng rig Aseprite hiện có. Bao gồm clip holster của hai loài và các tổ hợp ưu tiên như Hammer + Big Shield, Mace + Shield, Wand + Shield, Staff 1H + Spellbook và Bow/Crossbow với ô tay phụ trống. Hai phía dùng chung mốc chân và lật theo hướng Enemy.
- Renderer nạp trước bộ chính, dự phòng và holster. Basic attack đọc frame, grip và projectile origin từ atlas của bộ đang hoạt động. Timeline cũ của lớp và combat core vẫn quyết định thời điểm đòn đánh. Các PNG Staff 1H + Spellbook của Goblin và Hammer + Big Shield của Orc đã được mở trong Aseprite.
- Kiểm kê nguồn runtime có sáu vật liệu, 23 dòng vũ khí/tay phụ chuẩn và 93 entry neo Set. Inspector hiển thị icon, vật liệu, Grade, Set và độ bền từng instance. Asset nguyên bản của Player giữ nguyên.
- Các atlas cơ thể và Class Skill hiện là ảnh gộp. Nhiều animation vẫn chứa giáp da hoặc màu vũ khí của kit mẫu. Màu/vật liệu chính xác trên model, hình dáng các mảnh Set, hiển thị đầy đủ năm ô giáp và lộ đúng da khi ô trống vẫn cần lớp cắt rời theo từng pose. Off-hand ngoài các biến thể đã xuất vẫn dùng atlas cũ. Chưa xác nhận pose mọi vũ khí nặng, mọi Skill và mọi hướng với trang bị thực.

## Developer Enemy Library và kiểm tra

Equipment Generation có bật/tắt reserve, bật/tắt tactical switching, manual switch, preset, hai bộ tay, trạng thái hoạt động, cooldown, lý do và tải. Preset Berserker dùng hai vũ khí nặng hợp lệ để kiểm tra thủ công. Đổi tự động vẫn dùng cặp Great Axe/Axe theo đặc tả.

Trong PixiJS, Goblin Archer đổi Bow → Dagger → Bow bằng giao diện, sau khi hết cooldown. Goblin Mage đổi Staff 1H → Staff rồi phóng đạn phép Electric bằng bộ mới.

Mỗi lượt stress lấy mẫu khoảng 5 giây bằng requestAnimationFrame trong Chrome headless ở 1920×1080. Enemy vẫn chạy AI và animation, với sát thương lên Player được tắt để giữ encounter. Đây là số đo của scene kiểm thử, chưa đo bộ nhớ dài hạn.

| Enemy | Đổi bộ | Frame ngoài phạm vi | Trung vị (ms) | P95 (ms) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 0 | 7,0 | 13,8 |
| 5 | 2 | 0 | 7,0 | 13,9 |
| 10 | 4 | 0 | 6,9 | 13,8 |
| 20 | 8 | 0 | 7,0 | 13,9 |

Các lượt 5, 10 và 20 Enemy vẫn ghi nhận Ranged, Firing lane, Magic backline, Support và Protector. Browser kiểm tra save Player giữ nguyên. Kết quả hồi quy gồm xác suất dự phòng, ngân sách Legendary, ID độc lập, tính đúng stat sau commit, giữ tài nguyên/cooldown, ngắt do stagger/chết, hysteresis và bộ tay không.

## Tệp thay đổi

- `src/pixi/enemyEquipment.ts`, `src/pixi/enemyStats.ts` và `src/pixi/enemies.ts` tích hợp sinh bộ thứ hai, tính chỉ số và trạng thái đổi.
- `src/pixi/enemySkillCore.ts` và `src/pixi/enemyHumanoidSkills.ts` giữ cooldown chung và dựng lại danh sách Skill theo tay active.
- `src/pixi/enemyView.ts`, `src/assets/enemies/equipmentKits.json` và các atlas PNG mới hiển thị các tổ hợp bổ sung và pose holster. `tools/export-enemy-equipment-kits.mjs` tái xuất bằng rig trong Pixel_art_agent.
- `src/components/EnemyLibrary.tsx` thêm điều khiển và inspector. `tests/enemyWeaponSwitch.test.mjs` thêm năm bài hồi quy.

Toàn bộ **330 test đạt**, TypeScript và production build thành công. Chrome mở scene production mà không tải Developer Enemy Library hoặc Developer Item Library.

Phase 3.3 chưa bắt đầu. Còn thiếu lớp hiển thị chính xác theo từng món trước khi nghiệm thu Phase 3.2.
