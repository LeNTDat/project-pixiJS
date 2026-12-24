# Điều hướng theo điểm V1

M mở bản đồ. Chỉ biểu tượng của điểm khả dụng nhận nhấp để chuyển thẳng đến cảnh đi ngang tương ứng. Không đi tự do, không bấm địa hình, không khóa theo cấp. Đường và danh sách nối chỉ mô tả địa lý. Nhiều cảnh có thể dùng chung môi trường nhưng mỗi điểm có quần thể riêng.

Khi rê chuột, hiện tên, vùng, loại, cấp khuyến nghị, độ nguy hiểm, loài, hạng đủ điều kiện, biến thể Slime có trọng số dương, dấu an toàn và trạng thái vào. Không hiện AI Tier hoặc suất đặc biệt đã tắt. Không in các thông tin động lên tranh.

- Safe Zone gồm City, Village, Trade Fair, Rest Camp. Không sinh địch, chặn truy đuổi ở biên. Dành chỗ cho NPC, mua bán, chế tạo và hồi phục.
- Hunting Zone gồm Grassland, Forest, Swamp, Valley, Mountain. Fox Hollow là Forest Camp thuộc nhóm săn có địch. Mỗi điểm có nhãn, biểu tượng, nhóm sinh và tuần tra riêng.
- Enemy Territory gồm Enemy Camp (kể cả Hostile Camp tại Mist Camp), Enemy Village, Stronghold, Horde, Dungeon. Áp dụng [quy tắc đồn trú](../enemies/enemy-settlement.md). Chỉ mở trận đặc biệt khi khai báo riêng.

## Dữ liệu thiết kế

[Bản xem trước](../../src/assets/world/v1-preview/world-points.json) chưa kết nối game. Mỗi phần tử points có id ổn định, name, region, type, category, environment, level (hai đầu bao gồm, null khi an toàn), danger, safe, status và connected (ID hai chiều đề xuất). species, classes theo loài, ranks, ai, factions và spawn liên kết [quần thể](../enemies/enemy-spawn.md) và [phe](../enemies/enemy-faction.md). Danh sách ai là hợp các cấp hợp lệ, dùng tiers theo loài và lớp khi chọn.

Tọa độ gốc trên trái, x sang phải, y xuống dưới, đơn vị pixel ảnh 960×544. Đổi vị trí chuột về hệ này sau khi loại lề và tỉ lệ hiển thị. x,y là neo. bounds là vùng bấm [trái,trên,rộng,cao], loại biên phải và dưới. label chỉ vị trí chữ. layer chỉ tên trong nhóm. icon tra atlas trên sheet theo cùng quy ước hình chữ nhật. Tranh đã có biểu tượng, tránh vẽ đè. Chỉ dùng atlas cho biểu diễn riêng. Giữ tên chuẩn Gold Barley dù chữ gốc viết liền.

[Danh mục theo vùng](world-region.md) là phạm vi đã duyệt. Mức nguy hiểm, kết nối và cấu hình chi tiết là đề xuất V1.

Trước khi rời Point, áp dụng [cảnh báo và vòng đời đồ trên đất](../inventory/ground-loot.md). Mở M hoặc chọn cùng điểm không kích hoạt cảnh báo. Chỉ dọn cảnh cũ khi chuyển thành công.
