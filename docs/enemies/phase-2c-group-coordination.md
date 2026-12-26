# Phase 2C — Enemy Group Coordination và Advanced AI

Phase 2B.5 đã hoàn tất theo hồ sơ nghiệm thu, với 285 test tại thời điểm đó và 316 test đạt trên baseline trước Phase 2C. Không còn lỗi chặn Phase 2C. Taunt, Wing Gust và Dragon Roar tiếp tục ở trạng thái hoãn theo quyết định trước đó.

## Runtime

Mỗi Enemy vẫn tự phát hiện Player, duy trì trí nhớ ngắn hạn và quyết định đánh. Khi Enemy có mục tiêu hợp lệ, bộ phối hợp xét đồng minh sống và sẵn sàng trong vòng 280 đơn vị. Nhóm có thể được chỉ định qua Group ID theo loài. Nhóm tự nhiên còn yêu cầu điểm xuất phát cách nhau tối đa 260 đơn vị. Enemy ở ngoài nhóm dùng AI cá thể hiện có.

Bộ phối hợp cung cấp vai trò, vị trí tương đối, đồng minh cần che hoặc đề xuất lùi hồi tài nguyên. Vị trí hợp lệ được giữ tối đa 850 ms mỗi lần để giảm đổi hướng liên tục. Tuyến trước dùng bộ chọn vị trí của encounter để giãn hàng, giữ khả năng đi xuyên qua đồng minh và tấn công từ hai phía. Các đề xuất vẫn qua giới hạn biên, tầm truy đuổi, điều kiện Skill và cấu hình tấn công đồng thời hiện có.

Defender ưu tiên Protective Stance khi che được đồng minh. Shaman ưu tiên Healing rồi Empower khi có mục tiêu hợp lệ. AI tránh hai cast hỗ trợ đang chờ chồng mục tiêu hoặc vùng bảo vệ theo các quy tắc của từng Skill. Taunt vẫn yêu cầu mục tiêu AI thù địch hợp lệ. Encounter hiện tại chưa có loại mục tiêu đó.

## Năm AI Tier

| Tier | Hành vi nhóm |
| --- | --- |
| 1 · Instinct | Đánh độc lập theo bản năng loài. |
| 2 · Basic | Dùng giãn cách mềm và giữ cự ly đánh. |
| 3 · Tactical | Chọn hướng tiếp cận theo vai trò, giữ tuyến sau, che chắn và ưu tiên hỗ trợ hợp lệ. |
| 4 · Advanced | Bọc sườn khi có chỗ, che tuyến sau theo vai trò và lùi hồi tài nguyên khi đồng minh đang gây áp lực. |
| 5 · Adaptive | Đổi hướng dựa trên gồng đỡ hoặc né lặp lại đã quan sát, hoặc khi nhóm đánh hụt nhiều lần trong cửa sổ 2,2 giây. |

Độ trễ phản ứng và xác suất Dodge, Block, Perfect Block giữ theo cấu hình đã duyệt. Phối hợp dùng vị trí đã quan sát và kết quả giao tranh gần nhất cùng trạng thái đồng minh gần. Các điều kiện Mana, Stamina, cooldown và disengage vẫn do runtime hiện có quyết định.

## Kết quả theo lớp và loài

| Lớp | Vai trò và hành vi |
| --- | --- |
| Warrior | Giữ áp lực tuyến trước. |
| Defender | Đứng giữa Player và đồng minh dễ bị áp sát. |
| Berserker | Gây áp lực cận chiến trong các cửa sổ tấn công hợp lệ. |
| Knight | Giữ tuyến trước, có thể che đồng minh từ Tier 4. |
| Spearman | Ưu tiên cự ly phù hợp với tầm giáo. |
| Rogue | Tìm cơ hội bọc sườn từ Tier 4. |
| Assassin | Tìm phía hở từ Tier 3. |
| Brawler | Giữ áp lực ở cự ly gần. |
| Archer | Giữ cự ly bắn phía sau. |
| Marksman | Chọn vị trí bắn có khoảng trống với đồng minh. |
| Mage | Giữ tầm phép và hạn chế áp sát. |
| Shaman | Giữ cự ly hỗ trợ, hồi máu và buff khi hợp lệ, tiếp tục tấn công theo AI sẵn có sau khi xét hỗ trợ. |

Cả 12 vai trò đã xuất hiện trong bài stress thực tế. Goblin sử dụng hướng bọc sườn khi có cơ hội, Orc duy trì áp lực và che chắn theo lớp. Goblin và Orc trung lập theo quy tắc faction, nên preset nhiều nhóm chạy các nhóm độc lập trong cùng arena. Slime dùng giãn cách cơ bản. Pink đã hồi máu Green trong browser. Black Life Absorption và các biến thể nguyên tố dùng runtime hiện có, với các bài hồi quy loài đạt. Fire Dragon tiếp tục hoạt động độc lập.

## Xác minh trong PixiJS

Developer Enemy Library có bật/tắt, Group ID, Count, cấu hình loài/lớp/Tier, preset và reset. Inspector hiện vai trò, vị trí dự kiến, đồng minh được che và lý do quyết định. Bản production đã được mở trên Chrome với cờ của cả hai lab. Scene tải được và cả hai lab đều vắng mặt.

- Chạy các vòng 1, 3, 5, 10 và 20 Enemy. Quan sát tấn công từ hai phía và các lượt đánh cận chiến hoặc cast tầm xa chồng thời gian. Các vòng nhiều Enemy có thể đánh hoặc cast đồng thời theo cấu hình encounter.
- Chạy qua nhiều nhóm bằng input Player thật, đổi hướng liên tiếp, tách nhóm rồi nhập lại. Kiểm tra bỏ truy đuổi tại biên và phát hiện lại khi Player quay về, có bật Training Dummy.
- Thấy Defender che Shaman và Healing có hiệu lực. Kiểm tra mục tiêu được gỡ, đồng minh chết, cast hồi máu trùng và điều kiện thiếu Mana/Stamina qua browser hoặc regression.
- Kiểm tra mỗi vòng spawn/remove trả Enemy, projectile của Enemy, poison pool và skill impact về 0. Không phát hiện frame ngoài phạm vi, tọa độ lỗi hoặc lỗi từ trang. Hồi quy cũ về đi xuyên đồng minh và giãn hàng vẫn đạt.

## Hiệu năng

| Enemy | Phối hợp | Trung vị (ms) | p95 (ms) | p99 (ms) | Đồng thời tối đa |
| ---: | --- | ---: | ---: | ---: | ---: |
| 1 | Bật | 6.9 | 7.3 | 10 | 1 |
| 3 | Bật | 6.9 | 7.2 | 8.4 | 3 |
| 5 | Bật | 6.9 | 7.2 | 9.1 | 4 |
| 10 | Bật | 6.9 | 7.3 | 9.1 | 10 |
| 20 | Bật | 6.9 | 7.3 | 9.2 | 19 |
| 20 | Tắt | 6.9 | 7.2 | 7.8 | 20 |

Đo frame time bằng requestAnimationFrame trong các vòng 4,7 giây trên Chrome headless tại 1920×1080. Cột đồng thời đếm Enemy đang đánh hoặc cast trong cùng mẫu, kể cả chuẩn bị và hồi đòn có trong trạng thái tấn công. Kết quả dùng để đối chiếu trong cùng môi trường. Thời lượng này chỉ xác minh cleanup qua các vòng lặp ngắn. Chưa có số đo bộ nhớ dài hạn hoặc profiling GPU trên máy chơi thực.

## Tệp thay đổi và trạng thái

- `src/pixi/enemyGroups.ts` và `src/pixi/enemyAI.ts` triển khai chiến thuật theo nhóm và lưu thời điểm đánh hụt.
- `src/pixi/enemies.ts` và `src/pixi/enemyStats.ts` tích hợp vào vòng quyết định, điều kiện phối hợp và cấu hình spawn.
- `src/components/EnemyLibrary.tsx` và `src/components/EnemyLibrary.css` mở rộng Developer Enemy Library.
- `tests/enemyGroups.test.mjs` thêm sáu test hồi quy. Toàn bộ 322 test đạt. `npm run build` đã chạy TypeScript và Vite thành công, với cảnh báo kích thước chunk của Vite.
- `docs/enemies/phase-2c-group-coordination.md` ghi kết quả kiểm tra.

Phase 2C sẵn sàng để duyệt gameplay. Phase 3 chờ duyệt.

