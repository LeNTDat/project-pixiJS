# Heavy Weapon Combo V3

## Game treo khi đi hoặc chạy

Công thức cũ dùng `phase -= Math.floor(phase)` rồi tìm frame bằng điều kiện `frameEnd > phase * period`. Với `phase = -Number.EPSILON / 4`, phép cộng số thực ngầm trong công thức làm pha tròn thành đúng 1, và với tám frame 100 ms, không mốc nào lớn hơn 800 ms. Đường cũ chuyển thẳng kết quả `-1` của `findIndex` vào PixiJS. Đã đưa trường hợp này vào test.

Runtime nay giữ phần dư có dấu và duyệt biên theo hướng tiến hoặc lùi. Pha lùi cực nhỏ giữ được dấu và dùng frame cuối hợp lệ. Timing được lấy từ đúng các frame đã nạp. Frame thiếu hoặc hỏng lấy texture hợp lệ trong cùng clip, hoặc dùng texture Idle khi cả clip thiếu. Clip rỗng vẫn có một frame dự phòng. Đổi clip dừng hoặc bắt đầu ở frame 0; đổi hướng khi chạy tiếp tục theo pha hiện tại. Các nhánh cắt combo, stagger và death giữ việc reset combat độc lập với frame locomotion.

## Combo và kích thước

| Vũ khí | Click 1 | Click 2 | Click 3 |
|---|---|---|---|
| Great Sword | Bổ chạm đất · 9 frame · 950 ms | Rút tay về hông, bước lên đâm rồi hạ mũi · 11 frame · 800 ms | Cắm kiếm xuống đất · 10 frame · 1.200 ms |
| Great Hammer | Hất từ dưới lên · 10 frame · 950 ms | Nện đất · 10 frame · 1.150 ms | Xoay người và quét đầu búa, hạ xuống rồi kéo về sau · 15 frame · 1.350 ms |
| Great Axe | Chém ngang · 9 frame · 850 ms | Chém ngang ngược hướng · 9 frame · 900 ms | Bổ thẳng từ trên cao · 12 frame · 1.150 ms |

Mốc là thời lượng cơ sở gồm recovery bắt buộc. Return khi dừng combo có clip riêng. Great Sword không còn tự nhảy, Great Axe vẫn đánh grounded. Great Sword Click 1 và Great Hammer Click 2 giữ nguyên timing, hit frame và recovery; búa chỉ thay hình và phép chiếu phần đầu về điểm chạm đất. Great Hammer Click 1 khi dừng có 10 frame thu, gồm nhịp đầu búa rơi, chạm mặt đất và kéo về sau. Return không gây sát thương.

Silhouette bản mặt bên, đo pixel có alpha ở vật liệu Iron, lần lượt là Great Sword 89 × 29, Great Hammer 87 × 33 và Great Axe 88 × 38 px. Hai vũ khí mới dùng cùng kích thước bản vẽ cho sáu biến thể vật liệu. Icon túi đồ và sprite rơi dùng cùng hình. Range, Damage, trọng lượng và thuộc tính item giữ nguyên. Các sprite cũ của búa và rìu vẫn nằm trong Git ở phiên bản trước sửa.

## Ground Impale

Cấu hình trong `src/pixi/balance.ts` là thời điểm tiếp xúc 550 ms ở tốc độ cơ sở, đoạn mặt đất 22 px mỗi bên quanh mũi kiếm, bán kính bao 8 px ở độ cao 8 px và 100% ngân sách damage vật lý đã có của bước 3 trước giảm trừ. Người chơi đang ở trên không phải chờ chạm đất. Shockwave dùng một cửa sổ damage hiện có, chỉ quét ở thời điểm tiếp xúc và dùng hit ledger của combat. Không có vùng damage còn lại trong nhịp hồi.

## Tệp thay đổi

- project-pixiJS. `src/pixi/{balance,character,combat,equipmentView,locomotionFrames,royalView}.ts`, `src/assets/manual-combo/`, `src/assets/standard/{rig.json,great_hammer.png,great_axe.png}`, icon Great Hammer và Great Axe, cùng các bài hồi quy combo và locomotion.
- Pixel_art_agent. `scripts/{heavy-combo,heavy-weapons}.cjs`, master 35 tag và 260 frame tại `assets/equipment/melee-combo/melee-combo.aseprite`, và hai master vũ khí có lớp cán, đầu vũ khí và chi tiết trong `assets/equipment/heavy-weapons/`.


## Xác minh

- 308/308 bài kiểm thử đạt, bao gồm tái hiện frame -1, clip rỗng, frame ngắn hơn, hai đòn đã duyệt, ground impact, Stamina và độ bền. TypeScript và production build đạt.
- Chrome chạy game thật. Đã thử dừng sau 1/2/3 click, giữ chuột, click dồn và click trễ, đánh hai hướng khi di chuyển, Dodge, đổi trang bị, thiếu Stamina, stagger, chết và reset. Combo đã chạy ở sát mép đấu trường và qua các đợt spawn/clear 10 Enemy trong lúc giao tranh. Không ghi nhận lỗi frame hoặc treo ticker trong các lượt này. Great Sword không tự nhảy. Impale trúng mục tiêu gần đúng một lần, mục tiêu ở xa không mất HP. Các lượt dùng nhân vật không giáp, giáp vật liệu, Crimson và một bộ Set khác. Nguồn lưu thông thường vẫn giữ nguyên trong phiên lab.
- Đã mở cả ba master trong Aseprite và xem các silhouette từ bản xuất cùng frame trong video gameplay. Giới hạn còn lại là duyệt mọi biến thể giáp và vật liệu trong từng pose của Cyclone, nhất là những frame thân xoay qua phía sau.

