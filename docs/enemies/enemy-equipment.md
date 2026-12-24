# Trang bị địch V1

Chỉ Goblin và Orc mang đồ. Slime và Dragon dùng hồ sơ tự nhiên. Mỗi món là một instance riêng trong danh mục hiện có của src/pixi/inventory.ts, equipmentData.ts và legend.ts. Dùng cùng định nghĩa, Grade, vật liệu, affix, chỉ số, hình ảnh và neo tương thích với loài. Không tạo bản sao dành riêng cho địch. Đồ đang mặc thay đổi cả hình ảnh và [chỉ số](enemy-scaling.md). Không suy diễn hình ảnh hay kỹ năng từ tên vật phẩm.

## Bộ chính theo lớp

| Class | Main Hand | Off-hand |
|---|---|---|
| Warrior | Sword, Axe, Mace, Hammer | Shield |
| Defender | Sword, Mace, Hammer | Shield, Big Shield |
| Berserker | Great Sword, Great Axe, Great Hammer | None |
| Knight | Sword, Great Sword | Compatible Shield |
| Spearman | Spear, Polearm | According to weapon compatibility |
| Rogue | Dagger, Shuriken | Compatible equipment |
| Assassin | Dagger, Dual Dagger | Compatible equipment |
| Brawler | Fist, Cestus | None |
| Archer | Bow | Quiver |
| Marksman | Crossbow | Bolt Quiver |
| Mage | Wand, Staff 1H, Staff 2H | Orb, Spellbook |
| Shaman | Wand, Staff 1H, Staff 2H | Orb, Spellbook |

- Dùng baseKey kể cả cho Set. Sword = melee_1h, Great Sword = melee_2h, Staff 2H = staff. Fist là trạng thái không vật phẩm. Main Hand 100% chọn hồ sơ hợp lệ, ưu tiên Cestus cho Brawler khi có. Không tạo ID hay loot cho tay không.
- Lọc compatibleOff trước khi xét xác suất. Hai tay hoặc vũ khí đôi khóa tay phụ thông thường. Chỉ Bow dùng Arrow Quiver và Crossbow dùng Bolt Quiver. Khi có suất tay phụ thì chỉ chọn bao tên đúng loại. Chưa có yêu cầu bảo đảm suất này. Defender bắt buộc có Shield hoặc Big Shield. Knight cầm Sword có thể dùng Shield. Với lớp ghi tương thích chung, xét nhóm guard hợp lệ theo danh mục, hành động còn tùy lớp và AI.
- [Bảng chuyển vũ khí](enemy-class.md#enemy-weapon-switching) giữ nguyên các ngoại lệ cho bộ dự phòng như Axe của Berserker hoặc Wand + Shield của Shaman. Không mở rộng tập chính vì ngoại lệ. Không cấp thêm vật phẩm khi chuyển. Chỉ bộ hiện tại đóng góp hiệu ứng, bộ dự phòng thuộc sở hữu vẫn có trọng lượng. Xem [xác suất dự phòng và cách tính tải](enemy-equipment-generation.md). Khi chuyển thành công, đổi vai trò hai bộ, tính lại chỉ số, trọng lượng, hành động, Trait và Set. Món dự phòng không hoạt động chỉ có cơ hội rơi cơ bản.
- Ràng buộc lớp bắt buộc thắng xác suất tùy chọn. Nếu không có ứng viên hợp lệ cho ô bắt buộc, báo cấu hình không hợp lệ trước khi tạo địch. Tay không chỉ áp dụng khi có hành động tự nhiên tương thích. Không thay khiên bắt buộc bằng tay trống.

## Vòng đời

[Sinh đồ](enemy-equipment-generation.md) → [hao mòn và phá hủy](enemy-equipment-durability.md) → [xét rơi](enemy-equipment-loot.md). Chỉ số tự nhiên nhận hệ số hạng. Mỗi instance giữ nguyên thuộc tính nội tại khi đổi chủ. Hạng, modifier địch và hiệu ứng tạm không bao giờ được ghi vào đồ.
