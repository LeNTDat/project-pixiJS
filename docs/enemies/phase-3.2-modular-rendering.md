# Phase 3.2 — Hiển thị trang bị Enemy theo từng slot

Goblin và Orc dùng thân gốc theo pose, sau đó gắn các mảnh đang mặc từ `ItemInstance`. Đổi loadout giữ nguyên các mốc 500 ms, commit 250 ms và cooldown 5.000 ms. Phase 3.3 chưa bắt đầu.

## Pipeline hiển thị

- Aseprite xuất thân, khung pose và grip từ rig Goblin/Orc gốc. Compiler vẫn dùng vũ khí mẫu nội bộ để tính tay, pose và mốc chạm. Các layer mẫu như vũ khí, khiên và bao tên được loại trước khi xuất body. Giáp da mẫu cũng được bỏ khỏi cấu hình xuất. Từ 58 hồ sơ pose hiện có, renderer dùng chung 418 clip cơ bản cho mọi tổ hợp vật liệu và Set. Không sinh atlas riêng theo từng bộ đồ.
- Các sheet được cắt vùng trong suốt và giữ offset về neo chân gốc. Dải pixel grip được trích từ đúng pose để vẽ ngón tay trên cán vũ khí. Thân, lớp sau lưng, giáp từng ô, vũ khí và lớp bàn tay được sắp theo độ sâu. Áo choàng và quiver nằm sau thân. Helm giữ vùng mặt và tai theo cách fit của rig theo loài.
- Runtime dùng lại `artwork`, các cell giáp chuẩn/Set, atlas Royal, dải vũ khí chuẩn và Great Sword của Player. Kích thước và góc vũ khí bám mẫu mount trong rig Enemy. Goblin giữ hình thể nhỏ và tai, Orc giữ vai rộng, hàm và nanh. Không thay đổi chiều cao thân hay neo chân khi đổi trang bị.
- Texture dùng chung được nạp theo rig, theo clip và theo asset. Actor giữ Sprite của các bộ phận để cập nhật lại khi pose hoặc inventory đổi. Xóa Enemy dọn container riêng của actor. Hai bộ tay được nạp trước khi vào trận. Các texture dùng chung có tập khóa hữu hạn theo tài sản catalog và được tái sử dụng.
- Các atlas cũ vẫn nằm trong dự án. Đường hiển thị humanoid đã đăng ký dùng body mới. Sprite cũ vẫn là đường dự phòng cho clip Skill/dodge khi thiếu dữ liệu pose và dành cho hệ loài tự nhiên. Các preset humanoid không có ItemInstance hiển thị thân trống.

## Giáp, vật liệu và Set

- Hiển thị từng ô Head, Chest, Legs, Feet, Hands, Main hand và Off-hand. Vai và đai thắt lưng theo Chest. Glove và bracer theo Hands. Necklace, Rings và Seal giữ quy ước Player là không gắn hình lên thân.
- Thử đủ Iron, Steel, Platinum, Mithril, Orichalcum và Adamantite trên hai loài. Mỗi món chuẩn dùng đúng cell hoặc hàng vật liệu của nó. Bộ trộn Set chỉ vẽ từng món đang mặc. Royal Set 1/2 dùng full artwork sẵn có gồm cape hoặc robe phù hợp. Các Set giáp khác dùng cell tương ứng trong danh mục. Dragon Great Sword dùng blade riêng.
- Một số vũ khí Set đời cũ chỉ có palette đeo và icon, chưa có strip hình học riêng. Chúng dùng hình học vũ khí tương thích với palette Set theo quy tắc Wardrobe hiện tại của Player. Off-hand Set có icon đeo dùng artwork đó và giữ tỷ lệ hình. Đây là fallback nguồn tài sản, không dựng riêng hình học mới cho các món đó.

## Animation, tháo đồ và đổi vũ khí

- Kiểm tra tự động đủ 418 clip cơ bản, 72 cặp Skill-loài và 4 clip dodge. Trong đó 56 clip Skill điều chỉnh dùng sheet thân riêng, 16 lượt dùng lại đúng hồ sơ đòn cơ bản như nguồn Skill hiện có. Kiểm tra đủ pose theo số frame, tọa độ neo, kích thước PNG và grip. Great Axe, Great Sword và Great Hammer giữ một scale trong từng clip cơ bản ở cả hai loài.
- Developer Enemy Library có chọn ô/item/vật liệu/Set, thử bộ pha trộn và thân trống, xem bộ active/reserve, chọn clip hoặc Skill, bước frame, dừng/chạy, đổi hướng và vẽ điểm gắn. Preview giữ inventory riêng. Nút tháo giáp/phụ kiện live dùng chức năng đã có của Enemy test.
- Trong PixiJS, thử tháo giáp trong một frame đòn đánh, giữ nguyên action/frame và các món khác. Archer đổi Bow → Dagger và bộ tay thay tại commit. Pose holster giấu cả hai món tay trong khoảng chuyển đã duyệt.
- Bài duyệt trực quan dùng cả hai hướng, thân trống, sáu vật liệu và bộ trộn trên hai loài. Kiểm tra shot gồm vũ khí cận chiến, khiên, orb, cung/bao tên, nỏ/bolt, Staff 1H/Spellbook và ba heavy. Chưa xem lại thủ công từng frame của cả 72 cặp Skill-loài. Độ chạm đất của từng biến thể hình học vật liệu còn cần visual approval.

## Hiệu năng và hồi quy

| Enemy | Đổi bộ | Frame lỗi | Trung vị cũ → mới (ms) | P95 cũ → mới (ms) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 0 | 7.0 → 7.0 | 13.8 → 13.7 |
| 5 | 2 | 0 | 7.0 → 7.0 | 13.9 → 13.8 |
| 10 | 4 | 0 | 6.9 → 7.0 | 13.8 → 7.3 |
| 20 | 8 | 0 | 7.0 → 6.9 | 13.9 → 11.2 |

Đo frame time 5 giây trong scene PixiJS, Chrome headless, 1920×1080, giữ cùng kịch bản Phase 3.2 với sát thương lên Player tắt. Đây là đo ngắn trong cùng môi trường desktop, chưa phải đo VRAM dài hạn.

**333/333 test đạt**. TypeScript và production build thành công. Production browser không tải hai Developer Lab. Developer Item Library vẫn qua phép thử năm tab. Phiên visual preview giữ nguyên save Player. Các lượt 5, 10 và 20 Enemy vẫn giữ vai trò phối hợp nhóm.

## Tệp và nguồn chỉnh sửa

- `src/pixi/enemyModularView.ts` là compositor. `src/pixi/enemyView.ts` chọn pose và giữ pipeline VFX cũ. `src/components/EnemyLibrary.tsx` thêm Visual Equipment Preview.
- `src/assets/enemy-modular` chứa PNG và metadata dùng chung. `tools/export-enemy-modular.mjs`, `tools/export-enemy-modular-skills.mjs` và `tools/pack-enemy-modular.lua` tái xuất và đóng gói bằng Aseprite.
- Pixel_art_agent Desktop có nguồn chỉnh được tại `assets/enemies/modular/{goblin,orc}-{sword,heavy,smash}.aseprite`. Đã mở nguồn Goblin Sword và Orc Heavy trong Aseprite. Rig nguồn ở `scripts/enemy-redesign.lua`, `scripts/enemy-combat.lua` và `scripts/build-enemy-skills.mjs`. Các master Skill hiện có nằm ở `assets/enemies/skills`.
- `tests/enemyModularAssets.test.mjs` kiểm tra atlas, pose Skill/dodge và scale/grip vũ khí nặng.

Chờ duyệt hình ảnh Phase 3.2. Không thay đổi Player artwork, AI, Skill timing, xác suất sinh trang bị, quy tắc durability hay cân bằng đổi vũ khí.
