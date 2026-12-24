# Trang bị Slime đã nuốt V1

Một lần xác định sở hữu cho mỗi cá thể, độc lập với trang bị đang mặc. Khi thành công, giả định chọn đều số nguyên trong khoảng đóng.

| Rank | Ownership probability | Item count if successful |
|---|---:|---:|
| Normal | 10% | 1 |
| Veteran | 20% | 1 |
| Elite | 35% | 1–2 |
| Champion | 50% | 1–3 |
| Mini Boss | 75% | 2–4 |
| Boss | 100% | 3–5 |

- Chọn vũ khí, tay phụ kể cả bao tên, giáp hoặc phụ kiện hợp lệ theo [quy tắc ứng viên cơ bản](enemy-loot-tables.md), không sinh Runes. Mỗi món có ID riêng trước khi xét rơi. Chọn đều độ bền nguyên 10–60% tối đa bằng quy tắc làm tròn vào trong của [độ bền](enemy-equipment-durability.md). Không dùng khoảng theo hạng cho món nuốt.
- Không mặc, không tính tải, di chuyển, chỉ số, Trait, ngưỡng Set hoặc cộng thưởng trang bị. Không tự sửa. Chỉ dự trù bóng mờ món đồ trong thân Slime cho tương lai.
- Danh sách này **thay toàn bộ** lượt Base Equipment thường, kể cả khi không sở hữu món nào. Với từng ID, thử cột Base đúng một lần, giữ nguyên độ bền và mọi thuộc tính nếu trúng. Không sinh lại bản sao. [Tiền](../economy/currency.md) và [lõi](../economy/monster-materials.md) vẫn độc lập.
- Kỳ vọng số món rơi tại cấp cố định bằng xác suất sở hữu × số món trung bình khi có × xác suất cơ bản hiệu dụng. Với n món, xác suất trắng là (1−p)ⁿ, sau đó lấy trung bình trên số lượng và tính cả trường hợp không sở hữu. Xem [kết quả](enemy-loot.md).
