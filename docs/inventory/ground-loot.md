# Phần thưởng trên đất V1

Mỗi mục gắn ID riêng, Point và lần vào cảnh, nguồn, tọa độ thế giới, thời điểm sinh, ID instance hoặc mã và lượng, cùng hạn tuyệt đối hoặc cờ giữ đến khi rời điểm. Nguồn được xét trước độ hiếm.

| Origin / Item type | Lifetime |
|---|---|
| Enemy Currency | 300 seconds |
| Monster Material | 300 seconds |
| Common Equipment | 300 seconds |
| Uncommon Equipment | 300 seconds |
| Rare Equipment | 300 seconds |
| Legendary Equipment | Until leaving the current map |
| Set Equipment | Until leaving the current map |
| Player manually dropped items | 10 seconds |
| Runes Equipment | Out of scope |

Ví dụ kiếm Legendary do địch rơi tồn tại tới khi rời điểm. Khi đã nhặt rồi bỏ lại, cùng ID vật phẩm có mục đất mới và 10 giây như mọi vật do người chơi bỏ. Lõi Slime hoặc giáp Rare của địch dùng 300 giây. Không tạo Runes.

## Vòng đời

Di chuyển xa, quay lại, mở Inventory, Character Status, Settings hay M, chọn lại cùng điểm không chuyển cảnh và dọn xác địch đều giữ danh sách và hạn cũ. Không đặt lại hạn khi nhặt lỗi hoặc chỉ nhận một phần. Khi chuyển thành công sang Point khác mới xóa toàn bộ phần còn lại ở cảnh cũ. Hủy hoặc tải thất bại giữ nguyên, các hạn hữu hạn vẫn theo đồng hồ đã chọn. Không tự đưa đồ chưa nhặt vào kho. Tạm dừng, người chơi chết, lưu/nạp và tải lại ứng dụng còn chờ quyết định riêng. Không thiết lập lưu đất lâu dài hay ngoại tuyến.

## Hiển thị

Giữ src/pixi/character.ts, groundStyle.fraction = 0,32 chiều cao đứng, làm tròn theo tỉ lệ hiện hành. Khi xem, tên theo màu độ hiếm phía trên đầu người chơi với lề 10 px logic, xếp lệch hàng nếu trùng, giữ nét pixel. Với đồ địch hữu hạn, dùng số giây còn lại làm tròn lên cho hiển thị, xóa tại hạn thật.

| Remaining lifetime | Visual behavior |
|---|---|
| 300–31 seconds | Normal |
| 30–11 seconds | Subtle label blinking |
| 10–1 seconds | Faster blinking |
| 0 seconds | Remove item |

Không nhấp nháy hoặc đếm ngược cho Legendary và Set của địch. Giữ nhấp nháy hai giây cuối của đồ người chơi. src/pixi/ground.ts hiện chỉ hết hạn đồ thủ công và chặn tuổi nguồn khác ở 320 ms phục vụ hiệu ứng rơi. Khi tích hợp cần tách đồng hồ hạn khỏi tuổi hiệu ứng.

## Nhặt và xem

| Input | Action |
|---|---|
| Approach Currency | Automatic collection |
| E | Collect nearest eligible item |
| Hold E | Continuously collect eligible nearby items |
| Hover ground item | Display Item Detail |
| Hold Alt while hovering | Compare with equipped item |

E đã nhặt một lần trong character.ts, Alt trái/phải đang so sánh trong Inventory.tsx. Dùng lại các phím theo ngữ cảnh, không ghi đè tương tác nhập liệu. Khi giữ E đề xuất nhặt ngay rồi mỗi 150 ms, bỏ lặp hệ điều hành, dừng khi nhả, mất tiêu điểm hoặc đổi cảnh. Tái dùng powers.pickup, cơ sở 50 px logic, giữ bonus CT07 và Set 11. Áp cùng bán kính cho tiền tự nhặt. Không phát hiện phím xung đột khác trong các bộ xử lý liên quan.

Lọc mục còn hạn, cùng cảnh, trong bán kính và nhận được ít nhất một đơn vị. Ưu tiên khoảng cách ngắn nhất, rồi thời điểm sinh sớm nhất, rồi ID tăng dần. Tiền vào ví độc lập. Khóa mục khi nhận, kiểm tra lại hạn và sức chứa, chuyển quyền đúng một lần và bỏ mục đã nhận hết trong cùng giao dịch. Nếu kho đồ đầy giữ nguyên trang bị, nếu kho vật liệu kín vẫn thử [ghép chồng](material-stash.md). Chỉ báo lỗi một lần mỗi lần giữ phím hoặc khi nguyên nhân thay đổi. Rê chuột mở chi tiết, giữ Alt so sánh nếu có ô tương ứng.

## Cảnh báo trước khi rời

Chỉ khi chủ động yêu cầu chuyển sang Point khác, lọc **nguồn địch** còn trên đất thuộc Legendary hoặc Set. Không hiện cho tiền, vật liệu, đồ thường, đồ người chơi bỏ, mở bản đồ hoặc chọn cùng điểm. Nếu có, hiển thị một hộp thoại theo phong cách pixel hiện hành:

- **UNCLAIMED LOOT**
- You have valuable items remaining in this area.
- Danh sách tên, độ hiếm và số lượng theo từng nhóm, giữ ID riêng.
- Leaving this area will permanently remove all unclaimed loot.
- **Stay** hủy và giữ nguyên. **Leave Area** xác nhận chuyển, chưa xóa đồ.

Một yêu cầu chỉ có một hộp thoại. So lại tập ID trước khi xác nhận và trước khi hoàn tất. Nếu có thay đổi, cập nhật cùng hộp, xin lại xác nhận khi còn đồ khác chưa duyệt hoặc bỏ qua cảnh báo khi đã hết. Chỉ dọn sau khi chuyển thành công.
