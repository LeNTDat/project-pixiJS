# Báo cáo Player Melee Combo V1

| Vũ khí | Bước 1 | Bước 2 | Bước 3 | Hệ số chuỗi cũ và mới | Stamina từng bước |
|---|---|---|---|---:|---:|
| Sword | Chém xuống | Chém ngang | Đâm thẳng | 2,30 | 3/3/4 |
| Dagger | Chém xuống gọn | Chém ngang nhanh | Đâm ngắn | 1,75 | 2/1/2 |
| Hammer | Bổ xuống | Vung ngang | Vung ngang lần hai | 1,90 | 3/3/4 |
| Mace | Bổ xuống | Vung ngang | Bổ mạnh | 1,80 | 3/3/4 |
| Axe | Chặt xuống | Chém ngang | Chặt mạnh | 2,30 | 3/3/4 |
| Spear | Đâm | Quét ngang | Lấy đà 200 ms rồi đâm sâu | 1,75 | 4/5/5 |
| Polearm | Đâm | Hất lên | Hai cú đâm liên tiếp | 1,85 | 4/5/5 |
| Great Sword | Bổ chạm đất | Quét ngang | Nhảy bổ | 1,75 | 6/7/7 |
| Great Hammer | Bổ chạm đất | Quét ngang | Nhảy nện | 1,90 | 6/7/7 |
| Great Axe | Chặt chạm đất | Quét ngang | Nhảy chặt | 1,90 | 6/7/7 |
| Fist | Đấm trái | Đấm phải | Bốn cú luân phiên | 2,20 | 2/1/2 |
| Cestus | Đấm trái | Đấm phải | Bốn cú luân phiên | 2,00 | 2/1/2 |
| Dual Dagger | Chém tay trái | Chém tay phải | Chém xuống đồng thời hai tay | 2,00 | 2/1/2 |

Hệ số trên áp dụng trước phòng thủ, chí mạng và làm tròn theo từng hit. Phân bổ damage bước theo tỉ lệ 1 : 1,1 : 1,3 trên tổng chuỗi cũ của mỗi vũ khí. Hai cú đâm Polearm hoặc hai lưỡi Dual Dagger nhận 50% damage bước 3 mỗi hit. Bốn cú đấm nhận 25% mỗi hit. Ngân sách sát thương nguyên tố cộng thêm, tích hiệu ứng và lực đẩy cũng chia theo số hit trong bước. Chi phí Stamina dùng tổng cũ và làm tròn tích lũy theo các phần 30%/33%/37%. Đây là phân bổ tạm để duyệt cảm giác chơi.

Một lần nhấn bắt đầu một bước. Buffer có một ô, mở giữa cửa sổ hit cuối của bước, dùng khi action kết thúc. Cửa sổ nối bước là 600 ms sau khi action kết thúc. Bước bị từ chối vì thiếu Stamina giữ nguyên tiến độ nếu cửa sổ nối vẫn còn. Heavy có thêm 240 ms recovery ở bước 1 và 420 ms ở bước 3. Cú nhảy heavy có đỉnh lý thuyết 22,7 px logic, bằng 1/3 cú nhảy chuẩn 68 px, với dịch chuyển mục tiêu 40 px trước khi áp giới hạn đấu trường. Bước 3 chỉ mở hit khi chạm đất.

## Artwork

Nguồn chỉnh sửa trong Pixel_art_agent tại `assets/equipment/melee-combo/melee-combo.aseprite`, gồm 25 tag, 175 frame, các lớp tay trước, tay sau và hiệu ứng. Runtime dùng hai atlas PNG và `rig.json`. Bộ clip mới gồm Sword thrust, hai nhát Dagger, Dual Dagger chém đồng thời, hai tay đấm trái/phải, Polearm hất lên, ba nhịp riêng cho từng Hammer/Mace/Axe và ba nhịp cho từng dòng Heavy. Tái sử dụng Sword cut/return, Dagger stab/off-hand, Spear thrust/pole sweep/lunge, Polearm drive, thân và các hàng trang bị tiêu chuẩn.

## Sinh Enemy

Khóa promise tải atlas thân dùng chung theo skin để các class cùng skin dùng cùng một bộ texture frame. Chờ tất cả nhánh tải hoàn thành trước khi dọn atlas lỗi, kiểm tra timeline/kích thước và giữ trạng thái lỗi có thể thử lại. Callback tải không đánh dấu sẵn sàng cho Enemy đã bị xóa. Tìm điểm spawn có giới hạn số ứng viên, vẫn cho phép giữ số Enemy hiện có. Crash báo cáo ban đầu chưa được tái hiện có kiểm soát, nên các thay đổi xử lý các đường lỗi tìm thấy trong quá trình đọc runtime.

## Tệp thay đổi

- project-pixiJS — `src/pixi/{balance,combat,character,encounter,enemyView,enemies,equipmentView,gearTextures,itemDetails,powers,rules}.ts`, `src/components/EnemyLibrary.tsx`, `src/assets/manual-combo/`, `tests/{arsenal,combo,enemies,manualComboRig,revision,standard}.test.mjs` và báo cáo này.
- Pixel_art_agent — `scripts/{melee-combo,pixels,limbs}.cjs` và `assets/equipment/melee-combo/`.


## So sánh nhịp đánh

DPS dưới đây là tỉ lệ lý thuyết trên cùng mục tiêu, cùng tổng hệ số damage và với ba cú nhấn sát thời điểm chuyển bước. Chưa tính giáp, chí mạng, hiệu ứng, thời gian người chơi chờ nhấn hoặc chờ chạm đất ngoài timing mặc định.

| Vũ khí | Chuỗi cũ (ms) | Bước 1/2/3 mới (ms) | DPS mới so với cũ |
|---|---:|---:|---:|
| Sword | 1100 | 380/340/400 | 98% |
| Dagger | 815 | 315/290/345 | 86% |
| Hammer | 1200 | 430/390/440 | 95% |
| Mace | 1050 | 410/365/455 | 85% |
| Axe | 1350 | 410/375/460 | 108% |
| Spear | 1100 | 355/390/510 | 88% |
| Polearm | 1550 | 400/420/620 | 108% |
| Great Sword | 1300 | 690/440/920 | 63% |
| Great Hammer | 1950 | 690/440/920 | 95% |
| Great Axe | 1800 | 690/440/920 | 88% |
| Fist | 850 | 310/310/560 | 72% |
| Cestus | 900 | 310/310/560 | 76% |
| Dual Dagger | 940 | 320/305/375 | 94% |

Lực đẩy mới dùng hệ số 0,30/0,33/0,37 theo bước, thay cho lực đẩy dồn chủ yếu vào đòn cuối của profile cũ. Chí mạng dùng thông số hiện có của trang bị và được giải theo từng hit có tiếp xúc. Player melee dùng đường xử lý damage và Guard hiện có. Đòn Enemy giữ trường sát thương Stamina của Skill. Trait đếm số đòn vẫn thấy các hit hợp lệ. Phần cộng damage theo HP mục tiêu và lực đẩy cộng thêm của đòn kết liễu được chia theo phần hit để tránh nhân toàn bộ giá trị ở bước multi-hit.

## Xác minh

- Tự động. 300 bài kiểm thử đạt so với mốc 285 của Phase 2B.5. TypeScript và bản build production đạt.
- Chrome. 13 profile đều chạy qua bốn cú nhấn với thứ tự 1/2/3/1 và chi đúng Stamina. Đã thử giữ chuột, timeout, buffer một lệnh, thiếu Stamina, đòn vừa đi vừa đánh sang trái và Dodge. Great Sword tiến 40 px logic, lên cao khoảng 23 px. Hai bước Heavy chạm đất phát đúng hai event. Kiểm tra hiển thị trang bị với nhân vật không giáp, giáp vật liệu, Crimson, một set khác, Shield và Spellbook.
- Chrome Enemy Lab. Các nhóm lặp 5/10/20 gồm Slime, Goblin, Orc và Fire Dragon đều tải xong. Ba lần bấm nhanh preset 20 tải được 60 Enemy. Đã spawn khi Fire Breath đang active và thử reset/clear. Đếm cuối lượt bằng 0 với Enemy, projectile, pool và impact. Chưa tái hiện lần treo ban đầu và chưa có số liệu GPU hay listener qua phiên chơi dài.
- Aseprite. Tệp nguồn mở được, Aseprite xuất 175 frame và nhận đủ 25 tag. Đã xem các frame tiếp xúc đại diện từ bản xuất. Duyệt trọn playback của mọi bộ giáp và mọi tổ hợp di chuyển, Guard, Stagger, Death vẫn còn.

Dừng để duyệt cảm giác gameplay của Combo V1 trước Phase 2C.
