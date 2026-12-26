# Heavy Weapon Combo V2

V1 dùng chung đường chuyển động cho cả ba vũ khí. Mỗi bước bắt đầu và kết thúc bằng pose cầm chung, nên chuỗi phải đi qua tư thế tương tự Idle ngay cả khi đã buffer bước kế. Recovery kéo dài frame cuối. Dấu chém ngang ngắn và hướng lưỡi gần như chỉ đổi góc trong mặt phẳng màn hình. V2 tạo pose riêng theo từng vũ khí, kéo dài chuyển động qua các frame trung gian, dùng độ ngắn theo hướng nhìn, đổi lớp trước/sau theo cung và chuyển trọng tâm bằng cách dịch các hàng pixel của torso, giảm dần đến chân trụ.

| Vũ khí | Bước 1 | Bước 2 | Bước 3 |
|---|---|---|---|
| Great Sword | Bổ và giữ kiếm chạm đất · 950 ms | Nhấc từ đất và đâm tới · 800 ms | Hạ mũi từ pose đâm, nhảy và bổ · 1.200 ms |
| Great Hammer | Kéo từ sau lên thành cú đánh hất · 950 ms | Bổ đầu búa xuống đất · 1.150 ms | Xoay và quét từ trước ra sau, hạ về tư thế kéo · 1.350 ms |
| Great Axe | Chém ngang · 850 ms | Chém ngang ngược chiều · 900 ms | Bổ thẳng từ trên cao · 1.150 ms |

Các mốc là giá trị cơ sở trong `balance.ts`. Các khoảng hồi bắt buộc đã tính trong bảng. Great Sword giữ 240/420 ms ở bước 1/3. Great Hammer giữ 250 ms ở bước 2. Great Axe giữ 350 ms ở bước 3. Hit chạm đất có thể chờ nhân vật đáp xuống nếu người chơi bắt đầu đòn giữa một cú nhảy thường.

## Chuyển đòn và thu vũ khí

Mỗi cặp attack kế tiếp dùng cùng tọa độ hai tay, góc và độ thu ngắn tại điểm nối. Cuối bước, runtime kiểm tra lệnh đã buffer và Stamina trước khi chọn bước kế. Nếu người chơi dừng, runtime vào clip thu vũ khí từ đúng pose vừa kết thúc. Clip thu không mở hit. Trong 120 ms cuối của clip thu, người chơi có thể buffer một đòn mở chuỗi mới. Sau bước 3, clip thu bắt buộc chạy nếu vũ khí chưa về carry. Great Hammer đã thực hiện phần hạ về drag ngay trong bước spin.

Great Hammer cầm một tay khi Idle, đi, chạy hoặc đổi hướng, giữ đầu búa sát mặt đất phía sau. Hiệu ứng bụi chỉ xuất hiện ở các frame locomotion tương ứng. Pose trên không nâng búa khỏi đường kéo đất. Trang bị vẫn khóa off-hand. Great Sword giữ shoulder carry cũ. Great Axe vẫn dùng Idle cũ trong game.

## Hitbox và cân bằng

Một hit window cho mỗi bước. Hitbox dùng đoạn từ tay chính đến đầu vũ khí trên pose hiện tại, kèm sweep qua frame trước. Great Hammer spin đi qua phía trước lẫn phía sau với cùng sổ hit để mỗi mục tiêu chỉ nhận một hit trong bước. Ground impact chỉ kích hoạt khi pose đánh chạm đất thực sự. Kéo búa, chạm đất ở pose thu và động tác hạ mũi kiếm không mở hit.

Great Sword khởi động cú nhảy bằng frame riêng sau đoạn hạ mũi. Cấu hình V1 vẫn đặt đỉnh bằng 1/3 cú nhảy thường và dịch chuyển mục tiêu 40 px logic. Great Axe chờ chạm đất nếu đang ở trên không và không tự nhảy. Hệ số damage, Stamina, lực đẩy và cơ chế sát thương Stamina giữ theo V1. Thời lượng tăng nên DPS theo thời gian có thể giảm dù tổng damage của mỗi chuỗi giữ nguyên.

## Nguồn và phạm vi

- Pixel_art_agent. `scripts/heavy-combo.cjs`, `scripts/melee-combo.cjs`, `scripts/limbs.cjs` và `assets/equipment/melee-combo/`. Master `melee-combo.aseprite` có 34 tag và 245 frame, gồm chín clip đánh Heavy, bảy clip thu và hai clip kéo/cầm búa trên không, cùng các tag vũ khí khác tái sử dụng.
- project-pixiJS. `src/assets/manual-combo/`, `src/pixi/{balance,combat,character,equipmentView}.ts`, `tests/{heavyComboV2,manualComboRig}.test.mjs`. Giáp vật liệu và Set vẫn dùng lớp giáp hiện có.


## Kết quả kiểm tra

- Aseprite mở trực tiếp master. Trình xuất của Aseprite đọc được 34 tag và 245 frame. Các lớp tay, grip, pose chạm đất và trail được kiểm tra theo frame. Nhịp tính bằng mili giây ở bảng trên là nhịp gameplay.
- Chrome chạy bản game PixiJS thật ở 1280 với zoom game 2. Mỗi vũ khí đã chạy ba lượt dừng sau 1/2/3 lần nhấn, có nhấn dồn và buffer. Đã thử hai hướng, chạy và đánh, Dodge, click phải với off-hand bị khóa, thiếu Stamina, đổi equip khi ra đòn, đánh hai Enemy và đánh sát mép đấu trường. Các lượt dùng nhân vật không giáp, giáp vật liệu, Crimson và giáp Set đại diện. Dữ liệu save thường được giữ nguyên trong phép thử. Great Sword đủ chuỗi ở lượt đo điển hình mất khoảng 953/800/1.200 ms. Great Hammer spin trúng một mục tiêu ở trước 28 px và một mục tiêu ở sau 26 px, mỗi bên một lần.
- Khi buffer sang hướng đối diện, nhân vật thu vũ khí rồi mở lại bước 1 theo hướng mới, để tránh lật tức thời một đòn đang kéo dài.
- 304 bài kiểm thử đạt. TypeScript và production build đạt.
- Bộ spin dùng sprite nhìn ngang và đổi lớp trước/sau. Chưa duyệt mọi biến thể vật liệu và giáp ở mọi độ phân giải hoặc mọi góc rơi từ cú nhảy thường.
