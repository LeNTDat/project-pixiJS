# Kho vật liệu V1

Hai thẻ trong Inventory dùng tập dữ liệu và vùng lưu riêng. Ô mặc đồ không thuộc hai lưới. [Tiền](../economy/currency.md) vào ví.

| Feature | Equipment Stash | Material Stash |
|---|---:|---:|
| Slot count | 16 | 16 |
| Grid | 4×4 | 4×4 |
| Stack limit | 1 | 99 |

- Trang bị giữ instance duy nhất ở Equipment Stash. [Vật liệu](../economy/monster-materials.md) lưu theo ID chồng, mã vật liệu, biến thể, nguồn và lượng nguyên dương ở Material Stash.
- Giao dịch nhặt khóa mục đất và phiên bản kho. Đi theo chỉ số ô tăng dần, lấp các chồng cùng mã và biến thể còn chỗ trước, rồi chia vào ô trống. Không gộp hai màu khác nhau. Chỉ trừ trên đất lượng ghi thành công. Ví dụ kho kín có chồng 98, nhặt 4 cùng loại thì nhận 1, còn 3 trên đất với ID và hạn cũ. Kho đầy vẫn nhận tiền và vật liệu còn chỗ ghép.
- Kéo thả sau này cho phép di chuyển, tách và gộp hợp lệ trong từng kho. Khi bỏ thủ công, kiểm tra lượng, tạo mục đất nguồn người chơi và trừ kho trong cùng giao dịch. Hỏng bước nào giữ nguyên cả hai bên. Áp [thời hạn theo nguồn](ground-loot.md).

## Nâng phiên bản lưu trong tương lai

Sao lưu phiên bản cũ, giữ nguyên ID, positions, items, ô đang mặc và dữ liệu tiến trình trang bị. Không dịch chỉ số ô bằng cách nối lưới vật liệu vào mảng cũ. Khởi tạo vùng vật liệu rỗng và ví 0 chỉ khi chưa có. Xác minh số lượng, tính duy nhất và tham chiếu trước khi ghi mốc phiên bản cuối cùng. Chạy lại không xóa kho đã có. Nếu lỗi, quay về bản cũ, không bỏ phần vượt sức chứa. Không di chuyển dữ liệu phòng thử nghiệm. Chưa thực hiện migration.
