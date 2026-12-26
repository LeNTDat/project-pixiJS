# Bản chỉnh Heavy Weapon

## Chuỗi đòn

| Vũ khí | Bước 1 | Bước 2 | Bước 3 |
|---|---|---|---|
| Great Sword | Overhead cũ · 9 frame / 950 ms | Thrust cũ · 11 frame / 800 ms | Deep Ground Impale · 12 frame / 1.200 ms khi không phải chờ thêm để chạm đất |
| Great Axe | Diagonal Cleave · 9 frame / 850 ms | Follow-up Diagonal Cleave · 10 frame / 900 ms | Leaping Overhead Cleave · 13 frame / 1.150 ms khi không phải chờ thêm để chạm đất |
| Great Hammer | Rising Swing và chuyển búa lên vai · 14 frame / 950 ms | Heavy Ground Smash · 10 frame / 1.150 ms | Đã bỏ khỏi chuỗi Player |

Thời lượng gồm recovery bắt buộc. Thời điểm chạm đất dùng trạng thái vật lý thực. Cú nhún ở bước 3 của kiếm và rìu dùng mốc 25% chiều cao đứng 89 px logic, tương đương đỉnh lý thuyết 22,25 px. Frame khởi động cú nhún không cộng thêm một lần nhảy nếu nhân vật đã ở trên không. Trong hai finisher này, Space không xếp thêm cú nhảy tay.

### Great Sword

Khi chạm đất, kiếm giữ scale 1. Trên sprite gốc Iron, phần lưỡi theo trục chính dài khoảng 64 px và khoảng 30 px nằm bên dưới mặt đất, tương đương khoảng 47%. Renderer giới hạn texel nhìn thấy ở đường sàn, vẫn giữ nguyên pivot. Clip rút kiếm có 8 frame / 618 ms, mở dần phần lưỡi khi nhấc lên. Bụi đất, mảnh đá và sóng nhỏ tỏa hai phía. Vùng vật lý của shockwave dùng cấu hình hiện có 22 px mỗi bên và bán kính va chạm 8 px. Hit ledger hiện có đảm bảo một lần sát thương cho mỗi mục tiêu trong cùng impact. Không thêm rung camera vì cảnh chưa có cơ chế camera-shake chuyên dụng.

### Great Axe

Iron, Platinum và Mithril là rìu một lưỡi. Steel, Orichalcum và Adamantite là rìu hai lưỡi. Sáu cell dùng cán thẳng, socket liền một trục và cùng kích thước 92 × 48. Biên lưỡi thay đổi theo vật liệu, màu và hiệu ứng ánh kim dùng palette của vật liệu cũ. Icon túi đồ, sprite rơi, trang bị hiện trên thân và preview dùng cùng artwork. Compiler tính độ cao chạm đất theo silhouette từng vật liệu. Hai cú chém chéo có pose tay vươn xa hơn và chuyển trọng tâm theo vai/hông; đòn thứ hai tiếp tục từ đòn đầu. Cú nhảy bổ giữ phạt hồi 350 ms, dùng impact thường một hit window và clip thu 5 frame / 372 ms.

### Great Hammer

Frame chốt của Rising Swing đặt búa lên vai và bắt đầu cửa sổ 2.000 ms theo đồng hồ thực. Có thể dùng click đã buffer hoặc nhấn thêm trong thời gian này. Khi hết giờ, clip 12 frame / 809 ms hạ búa đến gần 90°, giữ đầu búa ở đất rồi kéo về sau. Nếu nhân vật đang bay, pose chạm đất đợi tiếp đất. Nhánh này không mở hit window và không thu Stamina. Bước hai đi từ cùng pose vai, giữ phạt hồi 250 ms và clip thu 8 frame / 454 ms. Click dồn trong đòn thứ hai hay trong recovery không tự mở bước mới. Hai đòn giữ nguyên hệ số damage của từng đòn trước đây, với Stamina cơ sở chia 8/12 từ tổng 20. Clip Cyclone 15 frame còn nguyên tag trong master để tái sử dụng.

## Tệp và nguồn

- Pixel_art_agent. Compiler `scripts/heavy-combo.cjs`, `scripts/heavy-weapons.cjs`, master `assets/equipment/melee-combo/melee-combo.aseprite` gồm 37 tag/285 frame, master và atlas `assets/equipment/heavy-weapons/great_axe.*`.
- project-pixiJS. `src/pixi/{balance,character,combat,equipmentView}.ts`, atlas/rig `src/assets/manual-combo/`, atlas `src/assets/standard/great_axe.png`, `src/assets/standard/rig.json`, icon Great Axe và test hồi quy.
- Hai ảnh tham chiếu rìu được nhắc trong yêu cầu không xuất hiện trong tệp đính kèm. Hai silhouette được vẽ từ mô tả và palette hiện có.


## Kiểm tra

- Trong PixiJS, đỉnh nhún đo được khoảng 21,5–22 px logic. Ô texture hiển thị của kiếm tại impact còn 58 px theo trục lưỡi, với pivot và scale gốc giữ nguyên. Slime gần điểm cắm chỉ trúng một lần. Slime ngoài vùng không trúng.
- Great Hammer chờ khoảng 1.94 giây tính từ lúc clip vai bắt đầu hiện trên màn hình, cộng phần frame đặt vai cuối khoảng 60 ms. Click muộn vẫn nối được Ground Smash. Nhấn dồn trong recovery không tạo bước ba. Nhánh timeout chỉ tốn 8 Stamina của đòn mở đầu; đủ hai đòn lần lượt tốn 8 và 12. Đã thử thiếu Stamina, stagger và đổi trang bị.
- Đã mở hai master trong Aseprite. Vì không có ảnh rìu đính kèm, silhouette một lưỡi và hai lưỡi cần bạn duyệt trực quan. Hiệu ứng đất đã được kiểm tra trên nền đấu trường hiện có.


- Chrome đã chạy hướng còn lại của kiếm và rìu, giữ chuột, thử nhấn Space trong finisher, chuột phải với off-hand bị khóa, Dodge và chết khi đang tựa vai. Các lượt cả hai hướng chỉ phát một hop và một impact ở finisher. Cả sáu vật liệu rìu dùng đúng texture 92 × 48 ở scale 1. Không ghi nhận lỗi AnimatedSprite hoặc lỗi JavaScript trong các lượt đã hoàn thành.
- 316/316 bài hồi quy đạt. TypeScript và production build đạt.
