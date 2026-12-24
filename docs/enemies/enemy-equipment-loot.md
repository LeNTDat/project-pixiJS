# Giao diện rơi trang bị địch V1

Mỗi dòng là xác suất cho **một ứng viên**, không phải tỉ lệ nhận đồ của cả trận.

| Rarity | Base Drop | Equipped Bonus | Equipped Total |
|---|---:|---:|---:|
| Common | 20% | +5% | 25% |
| Uncommon | 12% | +4% | 16% |
| Rare | 6% | +2% | 8% |
| Legendary | 1% | +0.5% | 1.5% |
| Set | 0.5% | +0.25% | 0.75% |

1. Hoàn tất [phá hủy](enemy-equipment-durability.md) trước khi chụp danh sách ở thời điểm chết. Không sửa đồ. Chỉ instance hợp lệ còn mặc, còn tồn tại và chưa xử lý mới nhận cộng điểm phần trăm.
2. Với mỗi ID duy nhất, dùng đúng một lần thử theo cột tổng. Không thử thêm cột cơ bản cho cùng ID. Không cộng cho đồ dự phòng không mặc hoặc món đã vỡ. Không bảo đảm rơi. Khóa kết quả theo lần chết và ID để xử lý lại không phát bản sao.
3. Nếu trúng, chuyển nguyên instance đúng một lần, gỡ chủ cũ và giữ duy nhất một chủ. Giữ ID, định nghĩa gốc, vật liệu, Grade, cấp yêu cầu, độ hiếm, chỉ số nền, thuộc tính bổ sung, affix, enchantment, Trait, trạng thái và tiến độ thức tỉnh, định danh Set, độ bền hiện tại/tối đa, bộ đếm sửa, người chế tạo và mọi metadata riêng. Không quay lại chỉ số, không mang theo hạng, modifier địch hoặc hiệu ứng chiến đấu tạm.
4. Base Loot là nguồn độc lập, kể cả với địch không có đồ. Có thể sinh món cùng loại bằng ID mới, không phục hồi ID đã hủy. Với danh sách sống sót E, kỳ vọng số món đang mặc rơi là tổng xác suất cột cuối trên E, không phải xác suất có ít nhất một món.

5. Sau các món đang mặc, mỗi ID dự phòng còn nguyên và không hoạt động được xét một lần bằng cột Base Drop, không cộng thưởng. Không tiêu lượt tạo đồ cơ bản, không sao chép ID đó vào nguồn khác. Món đã chuyển sang mặc chỉ xét theo vai trò tại lúc chết. Áp cùng quy tắc bảo toàn cho đồ dự phòng và [đồ Slime nuốt](slime-swallowed-equipment.md).

Xem [quy trình chung](enemy-loot.md) và [vòng đời trên đất](../inventory/ground-loot.md).
