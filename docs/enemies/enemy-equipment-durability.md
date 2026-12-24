# Độ bền và phá hủy trang bị địch V1

## Khởi tạo độc lập

| Rank | Minimum Durability | Maximum Durability |
|---|---:|---:|
| Normal | 20% | 65% |
| Veteran | 30% | 75% |
| Elite | 40% | 80% |
| Champion | 50% | 85% |
| Mini Boss | 60% | 90% |
| Boss | 70% | 95% |

Giữ M = maxDurability từ createInstance trong src/pixi/equipmentData.ts. Chọn đều một số nguyên từ max(1, ceil(M × min%)) đến min(M−1, floor(M × max%)), gồm hai đầu. Nếu khoảng rỗng, loại ứng viên và báo lỗi dữ liệu. Legendary có M gấp năm Rare cùng vật liệu và hao ×0,5. Set có M gấp đôi chuẩn, tự sửa khi còn tồn tại và đang mặc, có thể đạt 100% sau khi sinh. Runes không hỏng và không sinh ngẫu nhiên.

## Trong trận

Dùng sự kiện hao hiện có trong src/pixi/inventory.ts (consume, applyWear, repair), hệ số wear và CT06 nếu có. Không tự tạo sự kiện hao cho loại đồ chưa có luật. Không làm tròn mất hao lẻ, không đặt lại khi vào hoặc rời trận, đổi bộ hay chết. Set đang mặc còn nguyên instance sửa 1 điểm mỗi 30 giây, giữ phần thời gian dư.

Khi một đòn đã tính xong, xử lý hao rồi hủy ngay mọi instance chạm 0 trước tự sửa, quyết định kế tiếp và [xét rơi](enemy-equipment-loot.md), kể cả đòn kết liễu. Quy tắc hủy dành riêng cho địch. Gỡ ID khỏi sở hữu, bộ dự phòng, ô mặc, hình ảnh, hàng đợi sửa và danh sách rơi. Đánh dấu đã xử lý để sự kiện lặp không hủy hai lần.

| Destroyed Item | Required consequence |
|---|---|
| Main Weapon | Switch to compatible reserve weapon or natural unarmed fallback |
| Shield | Disable Shield Block |
| Big Shield | Disable Big Shield Block |
| Spellbook | Disable Spellbook Guard |
| Orb | Remove Orb bonuses |
| Armor | Remove defense and associated properties |
| Accessory | Remove associated bonuses |
| Set Item | Recalculate Set membership and resonance |
| Legendary Item | Disable associated Trait |
| Ammunition equipment | Reevaluate compatible ranged actions |

Sau khi gỡ toàn bộ món vỡ, dựng lại chỉ số từ đồ còn lại. Tắt Trait liên quan, đếm mảnh khác nhau, xét lại ngưỡng Set và Hidden Resonance. Tính lại sức mang, tải trọng, Armor, [kháng](enemy-resistance.md), giới hạn HP/MP/Stamina và các hiệu ứng. Mỗi tài nguyên hiện tại lấy min(giá trị cũ, trần mới), không hồi thêm. Báo AI loại hành động không còn hợp lệ. Mất khiên giữa trận không cấp khiên mới cho Defender.

Vũ khí dự phòng phải có sẵn và thỏa [quy tắc đổi bộ](enemy-class.md#enemy-weapon-switching). Nếu chưa đổi được, chỉ dùng hành động tự nhiên hợp lệ hoặc chờ. Không sinh đồ thay thế giữa trận.

Bộ dự phòng có độ bền riêng, không hao hoặc tự sửa như đồ đang mặc. Khi vỡ món, cập nhật [quá tải](enemy-equipment-generation.md) ngay cả trước khi đổi bộ. Nếu đòn cũng kết liễu, không kích hoạt bộ dự phòng để nhận thêm thưởng. Chụp trạng thái còn lại theo [thứ tự tử vong](enemy-loot.md).
