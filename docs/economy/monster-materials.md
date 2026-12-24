# Vật liệu quái vật V1

Mỗi lần thử độc lập theo [số lượt của hạng](../enemies/enemy-loot-tables.md). Xác suất áp dụng sau khi xác định đúng loài.

| Material | Source | Probability per roll | Quantity |
|---|---|---:|---:|
| Slime Core | Slime | 20% | 1 |
| Goblin Ear | Goblin | 35% | 1–2 |
| Orc Ear | Orc | 35% | 1–2 |

Danh mục có đúng 12 định nghĩa. Slime Core là tên nhóm, không có lõi chung. Gắn mã lớp theo [bảng Slime](../enemies/enemy-class.md) và lưu loài nguồn cùng mã vật liệu.

Mã | Tên | Nguồn
---|---|---
core.SL01 | Green Slime Core | Slime Green
core.SL02 | Blue Slime Core | Slime Blue
core.SL03 | Red Slime Core | Slime Red
core.SL04 | Yellow Slime Core | Slime Yellow
core.SL05 | Purple Slime Core | Slime Purple
core.SL06 | Cyan Slime Core | Slime Cyan
core.SL07 | Pink Slime Core | Slime Pink
core.SL08 | Black Slime Core | Slime Black
core.SL09 | White Slime Core | Slime White
core.SL10 | Orange Slime Core | Slime Orange
ear.goblin | Goblin Ear | Goblin
ear.orc | Orc Ear | Orc

Chọn đúng màu cá thể chết, không quay lại màu. Giả định mô phỏng hai lượng tai có xác suất ngang nhau. Nhiều lượt thành công cộng số lượng cùng mã theo [quy tắc kho](../inventory/material-stash.md). Giữ mã ổn định cho bán NPC và nhiệm vụ sau này. Chưa có nguyên liệu Dragon, kim loại thô, phẩm cấp, nguyên tố mới, công thức chế tạo, khai thác, tinh luyện hay giả kim.
