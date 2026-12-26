# Heavy Weapon V4

## Co kích thước

Renderer V3 đặt scale ngang theo pose rồi tách texture thành cán và đầu, tiếp tục nén đoạn phía trước tay để ép nó vào giới hạn sàn. Ở các pose chạm đất, hệ số này có thể xuống 0,23. Đây là nguyên nhân co kích thước quan sát được. Preview gọi cùng renderer nên cũng có thể hiển thị hiện tượng này. Kích thước AnimatedSprite của thân nhân vật, pivot của nhân vật và phép chiếu cố định của preview không gây ra việc co theo frame.

V4 giữ Great Hammer và Great Axe trên một texture nguyên khối với scale cục bộ 1 × 1. Compiler tính điểm thấp nhất của silhouette đã xoay, sau đó đặt lại grip và vẽ hai tay theo vị trí đó. Điều chỉnh nằm trong metadata/pose đã xuất, renderer không cắt hay ép vừa vũ khí từng frame. Pose va chạm đã duyệt của Hammer vẫn có socket logic riêng. Ground contact của pose thu không tạo hit.

Cả sáu vật liệu dùng ô texture 92 × 48 px. Silhouette Hammer đo được 87 × 33 px và Axe 88 × 41 px ở cả sáu vật liệu. Great Sword dùng làm mốc so sánh 89 × 29 px, giữ tài sản và clip hiện có. Catalog hiện không có Set weapon dựa trên Great Axe hoặc Great Hammer. Set heavy weapon là Great Sword của Dragon's Wrath; nó tiếp tục dùng artwork Dragon cũ. Đã chạy với giáp Set gắn trên nhân vật cầm Hammer và Axe.

## Chỉnh sửa đòn

- Great Axe. Đầu rìu có socket bao cán và lưỡi mọc lệch một bên. Held sprite, icon và sprite rơi dùng cùng hình. Hai đòn đầu chuyển sang chém chéo xuống khoảng 43–45°. Đòn hai rút rìu qua hông rồi lấy đà từ vị trí thấp hơn. Bước 3 giữ bổ thẳng, nhịp 1.150 ms và không nhảy. Clip thu nhấc rìu nguyên kích thước khỏi sàn trước khi hạ về carry.
- Great Hammer. Giữ Rising Swing và điểm hit đã duyệt. Ground Smash giữ nhịp 1.150 ms, cửa sổ hit và 250 ms hồi bắt buộc. Các frame chạm đất và kéo búa về đặt lại grip cho hình nguyên kích thước. Cyclone giữ chuỗi 15 frame/1.350 ms, dùng chuyển chân trụ, hông, vai và thứ tự lớp để thân xoay cùng búa. Bản pixel art là pose nguyên gốc, tham khảo cách dồn lực và chuyển chân từ [video người dùng gửi](https://www.youtube.com/shorts/IEz8VSFC9Sk).

## Tệp

- Pixel_art_agent. `scripts/{heavy-combo,heavy-weapons,heavy-compare}.cjs`, master `assets/equipment/melee-combo/melee-combo.aseprite`, các master tại `assets/equipment/heavy-weapons/`.
- project-pixiJS. `src/pixi/{character,characterSize,combat,equipmentView}.ts`, atlas `src/assets/manual-combo/`, Great Axe trong `src/assets/standard/` và icon Great Axe trong `src/assets/inventory/`. Kiểm thử hồi quy tại `tests/heavyComboV{3,4}.test.mjs`.

Bản so sánh Aseprite xếp Great Sword, Great Hammer và Great Axe từ trái sang phải. Sáu tag tương ứng preview túi đồ, Idle, lấy đà, impact, chạm đất và thu vũ khí. Mỗi ảnh gameplay giữ tỉ lệ gốc PixiJS; hàng inventory giữ phép chiếu của giao diện túi đồ.


## Xác minh

- Preview Great Hammer từng cắt đầu búa ở mép trái của canvas 100 × 100 dù sprite còn nguyên. Đã dịch điểm đặt ngang cho riêng búa, giữ nguyên hệ số hiển thị 0,8 và chiều cao nhân vật. Ảnh lấy lại từ Inventory trong PixiJS xác nhận mép trái không còn cắt đầu búa.
- Chrome đã chạy cả ba bước của mỗi vũ khí, dừng sau một hay hai đòn, buffer và thu vũ khí, đánh trái/phải, đổi trang bị và thử Dodge. Đã dùng Iron, Mithril, Orichalcum, giáp vật liệu và giáp Set đại diện. Các mẫu renderer của Hammer và Axe giữ texture nguyên ô 92 × 48 và scale 1 × 1 ở các pose được lấy mẫu. Không ghi nhận lỗi AnimatedSprite `-1` trong các lượt này.
- 311 bài kiểm thử đạt. TypeScript và production build đạt.
- Đã mở các master cập nhật và bảng so sánh trong Aseprite. Bảng có sáu tag và ba lớp nhân vật riêng. Kết quả cần người dùng duyệt cảm giác Cyclone và độ đọc hình của hai nhát rìu khi chơi liên tục.

